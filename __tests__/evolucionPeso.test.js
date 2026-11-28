/**
 * Evolución del peso (Spec 032, CA-1 y CA-2).
 */
import {
  fechaInicioRango,
  muestrearPuntos,
  resumenPeso,
  seriePeso,
} from '../src/utils/evolucionPeso';

const HOY = '2026-11-28';
const r = (fecha, pesoKg, creadoEn = 1) => ({ fecha, pesoKg, creadoEn });

describe('seriePeso (CA-1)', () => {
  it('un punto por día: vale el de mayor creadoEn', () => {
    const serie = seriePeso([r('2026-11-20', 80, 100), r('2026-11-20', 79.4, 200), r('2026-11-21', 79)], { hoy: HOY });
    expect(serie).toEqual([
      { fecha: '2026-11-20', pesoKg: 79.4 },
      { fecha: '2026-11-21', pesoKg: 79 },
    ]);
  });

  it('a igual creadoEn gana el primero de la lista', () => {
    expect(seriePeso([r('2026-11-20', 81, 5), r('2026-11-20', 82, 5)], { hoy: HOY })).toEqual([
      { fecha: '2026-11-20', pesoKg: 81 },
    ]);
  });

  it('descarta pesos y fechas inválidos y fechas futuras', () => {
    const serie = seriePeso(
      [
        r('2026-11-20', 'abc'),
        r('2026-11-20', 10),
        r('2026-11-20', 500),
        r('20/11/2026', 80),
        r('2026-02-30', 80),
        r('2026-13-01', 80),
        r('2026-11-29', 80),
        null,
        r('2026-11-22', 80.06),
      ],
      { hoy: HOY }
    );
    expect(serie).toEqual([{ fecha: '2026-11-22', pesoKg: 80.1 }]);
  });

  it('30 días incluye hoy y el día −29, excluye el −30', () => {
    expect(fechaInicioRango(HOY, 30)).toBe('2026-10-30');
    const serie = seriePeso([r('2026-10-29', 80), r('2026-10-30', 79), r(HOY, 78)], { dias: 30, hoy: HOY });
    expect(serie.map((p) => p.fecha)).toEqual(['2026-10-30', HOY]);
  });

  it('1 año cruza el cambio de año con fechas locales', () => {
    expect(fechaInicioRango('2026-01-05', 365)).toBe('2025-01-06');
  });

  it('cruza meses y febrero bisiesto', () => {
    expect(fechaInicioRango('2026-03-01', 30)).toBe('2026-01-31');
    expect(fechaInicioRango('2028-03-01', 2)).toBe('2028-02-29');
    expect(fechaInicioRango(HOY, 0)).toBeNull();
  });

  it('creadoEn ausente cuenta como 0', () => {
    expect(seriePeso([{ fecha: '2026-11-20', pesoKg: 80 }, r('2026-11-20', 79, 3)], { hoy: HOY })).toEqual([
      { fecha: '2026-11-20', pesoKg: 79 },
    ]);
    expect(seriePeso([{ fecha: '2026-11-20', pesoKg: 80 }, { fecha: '2026-11-20', pesoKg: 79 }], { hoy: HOY })).toEqual([
      { fecha: '2026-11-20', pesoKg: 80 },
    ]);
  });

  it('dias = 0 devuelve todo, ordenado, sin mutar la entrada', () => {
    const entrada = [r('2026-11-25', 78), r('2020-01-01', 90), r('2026-01-01', 85)];
    const copia = JSON.parse(JSON.stringify(entrada));
    const serie = seriePeso(entrada, { dias: 0, hoy: HOY });
    expect(serie.map((p) => p.fecha)).toEqual(['2020-01-01', '2026-01-01', '2026-11-25']);
    expect(entrada).toEqual(copia);
  });

  it('tolera entradas que no son lista', () => {
    expect(seriePeso(null)).toEqual([]);
  });
});

describe('resumenPeso y muestrearPuntos (CA-2)', () => {
  const pts = (...pesos) => pesos.map((p, i) => ({ fecha: `2026-11-${String(i + 1).padStart(2, '0')}`, pesoKg: p }));

  it('cambio negativo, positivo y cero', () => {
    expect(resumenPeso(pts(80.1, 79, 78.4))).toEqual({ inicial: 80.1, final: 78.4, cambio: -1.7, minimo: 78.4, maximo: 80.1 });
    expect(resumenPeso(pts(70, 72.5)).cambio).toBe(2.5);
    expect(resumenPeso(pts(75, 76, 75)).cambio).toBe(0);
    expect(resumenPeso([])).toBeNull();
  });

  it('muestrear 100 a 24 deja 24 con el primero y el último', () => {
    const cien = Array.from({ length: 100 }, (_, i) => ({ fecha: String(i), pesoKg: 70 + i / 10 }));
    const m = muestrearPuntos(cien, 24);
    expect(m).toHaveLength(24);
    expect(m[0]).toBe(cien[0]);
    expect(m[23]).toBe(cien[99]);
    expect(m.map((p) => Number(p.fecha))).toEqual([...m.map((p) => Number(p.fecha))].sort((a, b) => a - b));
  });

  it('con menos puntos que el máximo devuelve una copia igual', () => {
    const tres = pts(80, 79, 78);
    const m = muestrearPuntos(tres, 24);
    expect(m).toEqual(tres);
    expect(m).not.toBe(tres);
  });
});
