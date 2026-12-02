/** Spec 089, CA-1 y CA-2: gasto adaptativo y meta propuesta. */
import {
  estimarGasto,
  metaPropuesta,
  textoDetalleGasto,
  textoFalta,
  textoMotivoPropuesta,
} from '../src/utils/gastoAdaptativo';
import { sumarDias } from '../src/utils/tendenciaPeso';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const HOY = '2026-12-01';
const d = (n) => sumarDias(HOY, -n);

// Pesos cada 5 días de hoy−21 a hoy−1: bajan 0,04 kg/día (−0,8 kg en 20 días).
const PESOS = [21, 16, 11, 6, 1].map((n, i) => ({ fecha: d(n), pesoKg: 80 - 0.2 * i, creadoEn: i }));
// 2000 kcal cada día del tramo [hoy−21, hoy−1).
const comidasTramo = (kcal = 2000, desde = 21, hasta = 2) => {
  const lista = [];
  for (let n = desde; n >= hasta; n -= 1) lista.push({ fecha: d(n), calorias: kcal });
  return lista;
};

describe('estimarGasto', () => {
  it('caso normal: 2000 kcal y −0,8 kg en 20 días → 2310 kcal', () => {
    const r = estimarGasto({ comidas: comidasTramo(), registrosPeso: PESOS, hoy: HOY });
    expect(r).toEqual({ gasto: 2310, mediaKcal: 2000, diasComida: 20, diasTramo: 20, cambioKg: -0.8 });
    expect(textoDetalleGasto(r)).toBe('En 20 días comiste 2000 kcal de media y tu peso de tendencia bajó 0,8 kg.');
  });

  // Spec 135 (D3): el peso de hoy cuenta (antes no); las kcal del día del último pesaje (hoy) siguen fuera.
  it('el peso de hoy cuenta y las comidas de hoy no', () => {
    const conHoy = estimarGasto({
      comidas: [...comidasTramo(2000, 21, 1), { fecha: HOY, calorias: 9000 }],
      registrosPeso: [...PESOS, { fecha: HOY, pesoKg: 79.2, creadoEn: 99 }],
      hoy: HOY,
    });
    expect(conHoy).toEqual({ gasto: 2300, mediaKcal: 2000, diasComida: 21, diasTramo: 21, cambioKg: -0.8 });
  });

  it('comidas fuera del tramo se ignoran', () => {
    const r = estimarGasto({
      comidas: [...comidasTramo(), { fecha: d(25), calorias: 5000 }],
      registrosPeso: PESOS,
      hoy: HOY,
    });
    expect(r.mediaKcal).toBe(2000);
  });

  it('días bajo el mínimo no cuentan (800 o 50 % de la meta)', () => {
    const comidas = comidasTramo().map((c, i) => (i < 3 ? { ...c, calorias: 700 } : c));
    expect(estimarGasto({ comidas, registrosPeso: PESOS, hoy: HOY }).diasComida).toBe(17);
    const conMeta = comidasTramo().map((c, i) => (i < 3 ? { ...c, calorias: 1100 } : c));
    expect(estimarGasto({ comidas: conMeta, registrosPeso: PESOS, hoy: HOY, metaKcal: 2400 }).diasComida).toBe(17);
  });

  it('pocos días de comida: menos de 10 o menos del 70 % del tramo', () => {
    expect(estimarGasto({ comidas: comidasTramo(2000, 21, 13), registrosPeso: PESOS, hoy: HOY })).toMatchObject({
      falta: 'comidas',
    });
    // 13 de 20 días (< 70 %).
    expect(estimarGasto({ comidas: comidasTramo(2000, 21, 9), registrosPeso: PESOS, hoy: HOY })).toMatchObject({
      falta: 'comidas',
    });
    expect(estimarGasto({ comidas: comidasTramo(2000, 21, 8), registrosPeso: PESOS, hoy: HOY }).diasComida).toBe(14);
  });

  it('menos de 4 pesos o tramo menor de 14 días', () => {
    expect(estimarGasto({ comidas: comidasTramo(), registrosPeso: PESOS.slice(0, 3), hoy: HOY })).toMatchObject({
      falta: 'peso',
    });
    const cortos = [13, 9, 5, 1].map((n) => ({ fecha: d(n), pesoKg: 80 }));
    expect(estimarGasto({ comidas: comidasTramo(), registrosPeso: cortos, hoy: HOY })).toMatchObject({ falta: 'peso' });
    // Pesos de hace más de 28 días no cuentan.
    const viejos = [40, 35, 30, 1].map((n) => ({ fecha: d(n), pesoKg: 80 }));
    expect(estimarGasto({ comidas: comidasTramo(), registrosPeso: viejos, hoy: HOY })).toMatchObject({ falta: 'peso' });
  });

  it('gasto fuera de 1000–6000 → sin estimación', () => {
    // 900 kcal y +2 kg en 20 días → 130 kcal.
    const sube = [21, 16, 11, 6, 1].map((n, i) => ({ fecha: d(n), pesoKg: 80 + 0.5 * i }));
    expect(estimarGasto({ comidas: comidasTramo(900), registrosPeso: sube, hoy: HOY }).falta).toBe('datos');
    expect(estimarGasto({ comidas: comidasTramo(7000), registrosPeso: PESOS, hoy: HOY }).falta).toBe('datos');
  });

  it('datos rotos no rompen', () => {
    expect(estimarGasto({ comidas: null, registrosPeso: null, hoy: HOY })).toMatchObject({ falta: 'peso' });
    expect(estimarGasto({ comidas: [], registrosPeso: PESOS, hoy: 'x' })).toMatchObject({ falta: 'peso' });
  });

  it('textos de lo que falta', () => {
    expect(textoFalta('peso')).toMatch(/4 días distintos/);
    expect(textoFalta('comidas')).toMatch(/10/);
    expect(textoFalta('datos')).toMatch(/poco realista/);
  });
});

describe('metaPropuesta', () => {
  const PERFIL = {
    onboardingCompletado: true,
    alturaCm: 180,
    pesoKgActual: 80,
    sexo: 'Hombre',
    fechaNacimiento: '1995-01-01',
    objetivo: 'Mantenimiento',
    preferenciaProteina: 'normal',
  };
  const FECHA = new Date(2026, 11, 1);
  const est = (gasto) => ({ gasto });

  it('mantenimiento: gasto tal cual, con macros', () => {
    const r = metaPropuesta({ estimacion: est(2310), perfil: PERFIL, metaActiva: { calorias: 2200 }, fechaReferencia: FECHA });
    expect(r.calorias).toBe(2310);
    expect(r.proteinas).toBe(128);
    expect(r.grasas).toBe(64);
    expect(r.carbohidratos).toBe(Math.round((2310 - 128 * 4 - 2310 * 0.25) / 4));
  });

  it('ajuste por objetivo (ritmo de definición)', () => {
    const perfil = { ...PERFIL, objetivo: 'Definición', ritmoKgSemana: 0.5 };
    const r = metaPropuesta({ estimacion: est(2800), perfil, metaActiva: { calorias: 2100 }, fechaReferencia: FECHA });
    expect(r.calorias).toBe(2250); // 2800 − 550
  });

  it('tope de ±300 frente a la meta activa', () => {
    const sube = metaPropuesta({ estimacion: est(3000), perfil: PERFIL, metaActiva: { calorias: 2000 }, fechaReferencia: FECHA });
    expect(sube.calorias).toBe(2300);
    const baja = metaPropuesta({ estimacion: est(2000), perfil: PERFIL, metaActiva: { calorias: 2600 }, fechaReferencia: FECHA });
    expect(baja.calorias).toBe(2300);
    // Spec 102: el recorte se marca con `topado`.
    expect(sube.topado).toBe(true);
    expect(baja.topado).toBe(true);
  });

  it('Spec 102: sin recorte, o sin meta activa, `topado` es false', () => {
    const cerca = metaPropuesta({ estimacion: est(2310), perfil: PERFIL, metaActiva: { calorias: 2100 }, fechaReferencia: FECHA });
    expect(cerca.calorias).toBe(2310);
    expect(cerca.topado).toBe(false);
    // Justo 300 de diferencia sin que el tope actúe: no es «topado».
    const justo = metaPropuesta({ estimacion: est(2310), perfil: PERFIL, metaActiva: { calorias: 2010 }, fechaReferencia: FECHA });
    expect(justo.calorias).toBe(2310);
    expect(justo.topado).toBe(false);
    const sinMeta = metaPropuesta({ estimacion: est(2310), perfil: PERFIL, metaActiva: null, fechaReferencia: FECHA });
    expect(sinMeta.topado).toBe(false);
  });

  it('el piso gana al tope', () => {
    const perfil = { ...PERFIL, objetivo: 'Definición', ritmoKgSemana: 0.75 };
    // Meta activa 1200: el tope dejaría 1500, pero el piso (basal 1775) sube a 1780.
    const r = metaPropuesta({ estimacion: est(1900), perfil, metaActiva: { calorias: 1200 }, fechaReferencia: FECHA });
    expect(r.calorias).toBe(1780);
  });

  it('diferencia menor de 100 → null', () => {
    expect(metaPropuesta({ estimacion: est(2350), perfil: PERFIL, metaActiva: { calorias: 2300 }, fechaReferencia: FECHA })).toBeNull();
  });

  it('macros con tope de 1000 g', () => {
    const perfil = { ...PERFIL, pesoKgActual: 400, preferenciaProteina: 'muy_alta' };
    const r = metaPropuesta({ estimacion: est(5500), perfil, metaActiva: { calorias: 5300 }, fechaReferencia: FECHA });
    expect(r.calorias).toBe(5500);
    expect(Math.max(r.proteinas, r.carbohidratos, r.grasas)).toBeLessThanOrEqual(1000);
  });

  it('sin perfil completo, menor de edad o sin estimación → null', () => {
    const base = { estimacion: est(2600), metaActiva: { calorias: 2200 }, fechaReferencia: FECHA };
    expect(metaPropuesta({ ...base, perfil: { ...PERFIL, onboardingCompletado: false } })).toBeNull();
    expect(metaPropuesta({ ...base, perfil: { ...PERFIL, fechaNacimiento: '2012-01-01' } })).toBeNull();
    expect(metaPropuesta({ ...base, estimacion: { falta: 'peso' }, perfil: PERFIL })).toBeNull();
  });
});

/** Spec 102, CA-5 a CA-7: cuánto falta y por qué se propone la cifra. */
describe('Spec 102: lo que falta y el motivo', () => {
  const HOY_102 = '2026-11-29';
  const fechaNov = (dia) => `2026-11-${String(dia).padStart(2, '0')}`;
  const pesosEn = (dias) => dias.map((dia, i) => ({ fecha: fechaNov(dia), pesoKg: 80 - 0.1 * i, creadoEn: i }));
  const comidasEn = (dias, kcal = 2000) => dias.map((dia) => ({ fecha: fechaNov(dia), calorias: kcal }));

  it('CA-5: con 3 pesos dice cuántos lleva', () => {
    const r = estimarGasto({ comidas: [], registrosPeso: pesosEn([20, 24, 28]), hoy: HOY_102 });
    expect(r).toEqual({ falta: 'peso', pesos: 3, diasTramo: 8 });
    expect(estimarGasto({ comidas: [], registrosPeso: [], hoy: HOY_102 })).toEqual({
      falta: 'peso',
      pesos: 0,
      diasTramo: 0,
    });
    expect(estimarGasto({ comidas: [], registrosPeso: [], hoy: 'x' })).toEqual({ falta: 'peso', pesos: 0, diasTramo: 0 });
  });

  it('CA-5: 7 pesos diarios del 22 al 28 → tramo de 6 días', () => {
    const r = estimarGasto({ comidas: [], registrosPeso: pesosEn([22, 23, 24, 25, 26, 27, 28]), hoy: HOY_102 });
    expect(r).toEqual({ falta: 'peso', pesos: 7, diasTramo: 6 });
  });

  it('CA-5: tramo de 14 días y 5 días completos → necesarios 10', () => {
    const r = estimarGasto({
      comidas: comidasEn([14, 15, 16, 17, 18]),
      registrosPeso: pesosEn([14, 17, 21, 24, 28]),
      hoy: HOY_102,
    });
    expect(r).toEqual({ falta: 'comidas', diasComida: 5, necesarios: 10 });
  });

  it('CA-5: tramo de 20 días y 12 días completos → necesarios 14', () => {
    const r = estimarGasto({
      comidas: comidasEn([8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]),
      registrosPeso: pesosEn([8, 13, 18, 23, 28]),
      hoy: HOY_102,
    });
    expect(r).toEqual({ falta: 'comidas', diasComida: 12, necesarios: 14 });
  });

  it('CA-6: frases exactas de lo que falta', () => {
    expect(textoFalta({ falta: 'peso', pesos: 3, diasTramo: 8 })).toBe(
      'Necesito tu peso de al menos 4 días distintos, con 14 días o más entre el primero y el último. Llevas 3 días con peso, con 8 días entre el primero y el último.'
    );
    expect(textoFalta({ falta: 'peso', pesos: 7, diasTramo: 6 })).toBe(
      'Necesito tu peso de al menos 4 días distintos, con 14 días o más entre el primero y el último. Llevas 7 días con peso, con 6 días entre el primero y el último. Te faltan 8 días.'
    );
    expect(textoFalta({ falta: 'comidas', diasComida: 5, necesarios: 10 })).toBe(
      'Llevas 5 de 10 días con todo lo que comiste registrado (al menos 800 kcal el día). Sigue registrando.'
    );
    expect(textoFalta({ falta: 'comidas', diasComida: 12, necesarios: 14 })).toBe(
      'Llevas 12 de 14 días con todo lo que comiste registrado (al menos 800 kcal el día). Sigue registrando.'
    );
  });

  it('CA-6: con el texto antiguo o datos raros sigue dando una frase válida', () => {
    const casos = [
      'peso',
      'comidas',
      'datos',
      undefined,
      { falta: 'peso' },
      { falta: 'comidas' },
      { falta: 'peso', pesos: -2, diasTramo: -5 },
      { falta: 'peso', pesos: 6, diasTramo: 20 },
      { falta: 'comidas', diasComida: NaN, necesarios: 10 },
      { falta: 'comidas', diasComida: -1, necesarios: -3 },
    ];
    casos.forEach((c) => {
      const t = textoFalta(c);
      expect(typeof t).toBe('string');
      expect(t.length).toBeGreaterThan(20);
      expect(t).not.toMatch(/undefined|NaN|-\d/);
    });
    expect(textoFalta({ falta: 'peso', pesos: 6, diasTramo: 20 })).toBe(
      'Necesito tu peso de al menos 4 días distintos, con 14 días o más entre el primero y el último. Llevas 6 días con peso, con 20 días entre el primero y el último.'
    );
  });

  it('CA-7: por qué sube, baja y el tope', () => {
    expect(textoMotivoPropuesta({ propuesta: { calorias: 2060 }, metaActual: 1740 })).toEqual([
      'Tu gasto real es mayor de lo que calculaba la fórmula, así que puedes comer más y seguir con tu objetivo.',
      'El peso sube y baja con el agua; la cifra se afina cada semana.',
    ]);
    const bajar = textoMotivoPropuesta({ propuesta: { calorias: 1900, topado: true }, metaActual: 2200 });
    expect(bajar[0]).toBe(
      'Tu gasto real es menor de lo que calculaba la fórmula; con la meta actual irías más lento de lo que buscas.'
    );
    expect(bajar).toContain('El cambio se limita a 300 kcal por semana.');
    const tope = textoMotivoPropuesta({ propuesta: { calorias: 2060, topado: true }, metaActual: 1760 });
    expect(tope).toHaveLength(3);
    expect(tope[2]).toBe('El cambio se limita a 300 kcal por semana.');
    // La frase del tope depende de `topado`, no de que la diferencia sea 300.
    expect(textoMotivoPropuesta({ propuesta: { calorias: 2060, topado: false }, metaActual: 1760 })).toHaveLength(2);
    expect(textoMotivoPropuesta({ propuesta: { calorias: 2060, topado: true }, metaActual: 1840 })).toContain(
      'El cambio se limita a 300 kcal por semana.'
    );
    expect(textoMotivoPropuesta({ propuesta: { calorias: 2060 }, metaActual: 0 })).toEqual([
      'El peso sube y baja con el agua; la cifra se afina cada semana.',
    ]);
    expect(textoMotivoPropuesta({ propuesta: { calorias: 2060, topado: true } })).toHaveLength(1);
  });

  it('CA-7: el detalle habla del peso de tendencia', () => {
    expect(textoDetalleGasto({ diasTramo: 20, mediaKcal: 2000, cambioKg: -0.8 })).toBe(
      'En 20 días comiste 2000 kcal de media y tu peso de tendencia bajó 0,8 kg.'
    );
    expect(textoDetalleGasto({ diasTramo: 14, mediaKcal: 2400, cambioKg: 0 })).toBe(
      'En 14 días comiste 2400 kcal de media y tu peso de tendencia se mantuvo.'
    );
  });
});

describe('Spec 111, CA-3: lo que falta de peso, con una sola regla', () => {
  const REGLA = 'Necesito tu peso de al menos 4 días distintos, con 14 días o más entre el primero y el último.';
  const casos = [
    [{ falta: 'peso', pesos: 0, diasTramo: 0 }, `${REGLA} Llevas 0 días con peso.`],
    [{ falta: 'peso', pesos: 1, diasTramo: 0 }, `${REGLA} Llevas 1 día con peso.`],
    [{ falta: 'peso', pesos: 3, diasTramo: 10 }, `${REGLA} Llevas 3 días con peso, con 10 días entre el primero y el último.`],
    [{ falta: 'peso', pesos: 3, diasTramo: 14 }, `${REGLA} Llevas 3 días con peso, con 14 días entre el primero y el último.`],
    [{ falta: 'peso', pesos: 4, diasTramo: 10 }, `${REGLA} Llevas 4 días con peso, con 10 días entre el primero y el último. Te faltan 4 días.`],
    [{ falta: 'peso', pesos: 4, diasTramo: 13 }, `${REGLA} Llevas 4 días con peso, con 13 días entre el primero y el último. Te falta 1 día.`],
    [{ falta: 'peso', pesos: 4, diasTramo: 14 }, `${REGLA} Llevas 4 días con peso, con 14 días entre el primero y el último.`],
    [{ falta: 'peso', pesos: 2, diasTramo: 1 }, `${REGLA} Llevas 2 días con peso, con 1 día entre el primero y el último.`],
    [{ falta: 'peso', pesos: null, diasTramo: null }, REGLA],
    [{ falta: 'peso', pesos: 5, diasTramo: null }, `${REGLA} Llevas 5 días con peso.`],
    ['peso', REGLA],
  ];
  it.each(casos)('%j', (entrada, esperado) => {
    const t = textoFalta(entrada);
    expect(t).toBe(esperado);
    expect(t.startsWith(REGLA)).toBe(true);
    expect(t).not.toMatch(/Te faltan 1\b|faltan 0|\(s\)/);
  });
});

