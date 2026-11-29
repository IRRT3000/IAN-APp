/** Spec 088, CA-2: descubrimientos. */
import { calcularDescubrimientos, MIN_POR_GRUPO } from '../src/utils/descubrimientos';
import { sumarDias } from '../src/utils/tendenciaPeso';

const HOY = '2026-11-28';
// n días hacia atrás desde ayer, con un generador por índice.
const construir = (n, gen) => {
  const checkins = {};
  const resumen = {};
  for (let i = 1; i <= n; i += 1) {
    const f = sumarDias(HOY, -i);
    const { animo, sueno, entreno, estudio } = gen(i);
    const c = {};
    if (animo !== undefined) c.animo = animo;
    if (sueno !== undefined) c.suenoHoras = sueno;
    if (Object.keys(c).length) checkins[f] = c;
    if (entreno || estudio) resumen[f] = { entrenamientos: entreno ? [{}] : [], minutosEstudio: estudio || 0 };
  }
  return { checkins, resumenPorFecha: resumen, hoy: HOY };
};

it('sueño → ánimo', () => {
  const r = calcularDescubrimientos(construir(20, (i) => (i % 2 ? { animo: 4, sueno: 8 } : { animo: 3, sueno: 6 })));
  expect(r.lista[0]).toMatchObject({ clave: 'sueno-animo' });
  expect(r.lista[0].texto).toBe('Los días que duermes 7 h o más, tu ánimo es 1 punto más alto.');
});

it('entreno → ánimo, con «más bajo» si es negativo', () => {
  const r = calcularDescubrimientos(construir(20, (i) => (i % 2 ? { animo: 2, entreno: true } : { animo: 3 })));
  expect(r.lista.find((d) => d.clave === 'entreno-animo').texto).toBe('Los días que entrenas, tu ánimo es 1 punto más bajo.');
});

it('entreno → estudio sin check-ins; los días vacíos cuentan como 0 min', () => {
  // Días impares: entreno y 0 min. Días pares: estudio 40 min cada 2 (el resto vacíos, sin entrada).
  const r = calcularDescubrimientos(construir(28, (i) => (i % 2 ? { entreno: true } : i % 4 === 0 ? { estudio: 40 } : {})));
  const d = r.lista.find((x) => x.clave === 'entreno-estudio');
  expect(d.texto).toBe('Los días que entrenas estudias 20 min menos.');
});

it('sueño → entreno con porcentajes', () => {
  const r = calcularDescubrimientos(construir(20, (i) => (i % 2 ? { sueno: 8, entreno: true } : { sueno: 6 })));
  expect(r.lista.find((x) => x.clave === 'sueno-entreno').texto).toBe(
    'Cuando duermes 7 h o más entrenas el 100 % de los días; si duermes menos, el 0 %.'
  );
});

it(`exige ${MIN_POR_GRUPO} días por grupo y el umbral`, () => {
  expect(calcularDescubrimientos(construir(12, (i) => (i % 2 ? { animo: 5, sueno: 8 } : { animo: 1, sueno: 6 }))).lista).toEqual([]);
  // Diferencia de 0,4 en ánimo: por debajo del umbral de 0,5.
  const r = calcularDescubrimientos(construir(40, (i) => (i % 2 ? { animo: i % 5 === 0 ? 4 : 3, sueno: 8 } : { animo: 3, sueno: 6 })));
  expect(r.lista.find((x) => x.clave === 'sueno-animo')).toBeUndefined();
});

it('ordena por magnitud y muestra como mucho 2', () => {
  const r = calcularDescubrimientos(
    construir(30, (i) => (i % 2 ? { animo: 5, sueno: 8, entreno: true, estudio: 60 } : { animo: 2, sueno: 6 }))
  );
  expect(r.lista).toHaveLength(2);
  expect(r.lista[0].magnitud).toBeGreaterThanOrEqual(r.lista[1].magnitud);
});

it('hoy no cuenta y sin datos no hay nada', () => {
  const base = construir(20, (i) => (i % 2 ? { animo: 4, sueno: 8 } : { animo: 3, sueno: 6 }));
  base.checkins[HOY] = { animo: 1, suenoHoras: 14 };
  expect(calcularDescubrimientos(base).dias).toBe(20);
  expect(calcularDescubrimientos({ checkins: {}, resumenPorFecha: {}, hoy: HOY })).toEqual({ dias: 0, lista: [] });
  expect(calcularDescubrimientos({ hoy: 'x' })).toEqual({ dias: 0, lista: [] });
});

it('frontera de año: un check-in de diciembre no hace contar diciembre', () => {
  const r = calcularDescubrimientos({
    checkins: { '2026-12-20': { animo: 3 }, '2027-01-05': { animo: 4 } },
    resumenPorFecha: { '2027-01-03': { entrenamientos: [{}], minutosEstudio: 0 } },
    hoy: '2027-01-10',
  });
  // Del 3 al 9 de enero.
  expect(r.dias).toBe(7);
});
