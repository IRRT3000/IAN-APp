/**
 * Estadísticas de Estudio (Spec 033, CA-2).
 */
import {
  formatearDuracion,
  formatearDuracionLarga,
  inicioSemana,
  mediaSemanal,
  minutosPorMateria,
  minutosPorSemana,
} from '../src/utils/estadisticasEstudio';

const HOY = '2026-11-28'; // sábado
const s = (fecha, minutos, materiaId = 'm1') => ({ id: `${fecha}-${minutos}-${materiaId}`, fecha, minutos, materiaId });

describe('inicioSemana', () => {
  it('lunes de la semana', () => {
    expect(inicioSemana('2026-11-29')).toBe('2026-11-23'); // domingo
    expect(inicioSemana('2026-11-23')).toBe('2026-11-23'); // lunes
    expect(inicioSemana('2026-12-02')).toBe('2026-11-30'); // cruza de mes
    expect(inicioSemana('2027-01-01')).toBe('2026-12-28'); // cruza de año
  });
});

describe('minutosPorSemana', () => {
  it('8 semanas, ceros y la actual al final', () => {
    const r = minutosPorSemana([s(HOY, 30), s('2026-11-23', 45), s('2026-11-22', 20), s('2026-10-05', 60), s('2026-09-01', 99)], HOY);
    expect(r).toHaveLength(8);
    expect(r[7]).toEqual({ inicio: '2026-11-23', minutos: 75 });
    expect(r[6]).toEqual({ inicio: '2026-11-16', minutos: 20 });
    expect(r[0]).toEqual({ inicio: '2026-10-05', minutos: 60 });
    expect(r.slice(1, 6).every((x) => x.minutos === 0)).toBe(true);
  });

  it('ignora futuras, inválidas y minutos no positivos', () => {
    const r = minutosPorSemana([s('2026-11-29', 30), s('2026-11-31', 30), s(HOY, 0), s(HOY, 'x'), s(HOY, 10)], HOY);
    expect(r[7].minutos).toBe(10);
  });
});

describe('minutosPorMateria', () => {
  it('corte de 30 días (incluye −29, excluye −30) y orden', () => {
    const r = minutosPorMateria(
      [s('2026-10-30', 50, 'a'), s('2026-10-29', 500, 'a'), s(HOY, 20, 'b'), s('2026-11-10', 40, 'b')],
      HOY
    );
    expect(r).toEqual([
      { materiaId: 'b', minutos: 60, sesiones: 2 },
      { materiaId: 'a', minutos: 50, sesiones: 1 },
    ]);
  });
});

describe('formatearDuracion', () => {
  it('formatos cortos y largos', () => {
    expect(formatearDuracion(0)).toBe('0 min');
    expect(formatearDuracion(45)).toBe('45 min');
    expect(formatearDuracion(60)).toBe('1 h');
    expect(formatearDuracion(135)).toBe('2 h 15 min');
    expect(formatearDuracionLarga(61)).toBe('1 hora 1 minuto');
    expect(formatearDuracionLarga(200)).toBe('3 horas 20 minutos');
    expect(formatearDuracionLarga(45)).toBe('45 minutos');
    expect(formatearDuracionLarga(0)).toBe('0 minutos');
    expect(formatearDuracionLarga(1)).toBe('1 minuto');
    expect(formatearDuracionLarga(60)).toBe('1 hora');
    expect(formatearDuracionLarga(80)).toBe('1 hora 20 minutos');
    expect(formatearDuracionLarga(135)).toBe('2 horas 15 minutos');
  });
});

describe('mediaSemanal y empates', () => {
  it('cuenta las semanas en 0', () => {
    expect(mediaSemanal([{ minutos: 0 }, { minutos: 0 }, { minutos: 100 }])).toBe(33);
    expect(mediaSemanal([])).toBe(0);
  });

  it('empate de minutos se ordena por materiaId y se ignoran minutos inválidos', () => {
    const r = minutosPorMateria([s(HOY, 30, 'z'), s(HOY, 30, 'a'), s(HOY, '15', 'k'), s(HOY, NaN, 'k'), s(HOY, -5, 'k')], HOY);
    expect(r.map((x) => x.materiaId)).toEqual(['a', 'z', 'k']);
    expect(r[2]).toEqual({ materiaId: 'k', minutos: 15, sesiones: 1 });
  });
});
