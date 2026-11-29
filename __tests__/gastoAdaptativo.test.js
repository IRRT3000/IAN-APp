/** Spec 089, CA-1 y CA-2: gasto adaptativo y meta propuesta. */
import { estimarGasto, metaPropuesta, textoDetalleGasto, textoFalta } from '../src/utils/gastoAdaptativo';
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
    expect(textoDetalleGasto(r)).toBe('En 20 días comiste 2000 kcal de media y tu peso bajó 0,8 kg.');
  });

  it('pesos y comidas de hoy no cuentan', () => {
    const conHoy = estimarGasto({
      comidas: [...comidasTramo(), { fecha: HOY, calorias: 9000 }, { fecha: d(1), calorias: 9000 }],
      registrosPeso: [...PESOS, { fecha: HOY, pesoKg: 60, creadoEn: 99 }],
      hoy: HOY,
    });
    expect(conHoy.gasto).toBe(2310);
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
    expect(estimarGasto({ comidas: comidasTramo(2000, 21, 13), registrosPeso: PESOS, hoy: HOY })).toEqual({
      falta: 'comidas',
    });
    // 13 de 20 días (< 70 %).
    expect(estimarGasto({ comidas: comidasTramo(2000, 21, 9), registrosPeso: PESOS, hoy: HOY })).toEqual({
      falta: 'comidas',
    });
    expect(estimarGasto({ comidas: comidasTramo(2000, 21, 8), registrosPeso: PESOS, hoy: HOY }).diasComida).toBe(14);
  });

  it('menos de 4 pesos o tramo menor de 14 días', () => {
    expect(estimarGasto({ comidas: comidasTramo(), registrosPeso: PESOS.slice(0, 3), hoy: HOY })).toEqual({
      falta: 'peso',
    });
    const cortos = [13, 9, 5, 1].map((n) => ({ fecha: d(n), pesoKg: 80 }));
    expect(estimarGasto({ comidas: comidasTramo(), registrosPeso: cortos, hoy: HOY })).toEqual({ falta: 'peso' });
    // Pesos de hace más de 28 días no cuentan.
    const viejos = [40, 35, 30, 1].map((n) => ({ fecha: d(n), pesoKg: 80 }));
    expect(estimarGasto({ comidas: comidasTramo(), registrosPeso: viejos, hoy: HOY })).toEqual({ falta: 'peso' });
  });

  it('gasto fuera de 1000–6000 → sin estimación', () => {
    // 900 kcal y +2 kg en 20 días → 130 kcal.
    const sube = [21, 16, 11, 6, 1].map((n, i) => ({ fecha: d(n), pesoKg: 80 + 0.5 * i }));
    expect(estimarGasto({ comidas: comidasTramo(900), registrosPeso: sube, hoy: HOY }).falta).toBe('datos');
    expect(estimarGasto({ comidas: comidasTramo(7000), registrosPeso: PESOS, hoy: HOY }).falta).toBe('datos');
  });

  it('datos rotos no rompen', () => {
    expect(estimarGasto({ comidas: null, registrosPeso: null, hoy: HOY })).toEqual({ falta: 'peso' });
    expect(estimarGasto({ comidas: [], registrosPeso: PESOS, hoy: 'x' })).toEqual({ falta: 'peso' });
  });

  it('textos de lo que falta', () => {
    expect(textoFalta('peso')).toMatch(/4 veces/);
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
