/**
 * Rachas de días (Spec 033, CA-1).
 */
import { rachaDias, sumarDias } from '../src/utils/rachas';

const HOY = '2026-11-28';

describe('rachaDias', () => {
  it('cuenta la racha que termina hoy', () => {
    expect(rachaDias(['2026-11-26', '2026-11-27', HOY], HOY)).toEqual({ actual: 3, mejor: 3, ultimaFecha: HOY });
  });

  it('si hoy aún no hay actividad pero ayer sí, la racha sigue viva', () => {
    expect(rachaDias(['2026-11-26', '2026-11-27'], HOY).actual).toBe(2);
  });

  it('si el último día fue anteayer, la racha actual es 0', () => {
    expect(rachaDias(['2026-11-25', '2026-11-26'], HOY)).toEqual({ actual: 0, mejor: 2, ultimaFecha: '2026-11-26' });
  });

  it('la mejor racha puede ser mayor que la actual', () => {
    const r = rachaDias(['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', HOY], HOY);
    expect(r).toEqual({ actual: 1, mejor: 4, ultimaFecha: HOY });
  });

  it('ignora duplicadas, inválidas y futuras', () => {
    expect(rachaDias([HOY, HOY, '2026-11-27', 'ayer', '2026-02-30', '2026-11-29', null], HOY)).toEqual({
      actual: 2,
      mejor: 2,
      ultimaFecha: HOY,
    });
  });

  it('cruza mes y año', () => {
    expect(rachaDias(['2025-12-30', '2025-12-31', '2026-01-01'], '2026-01-01').actual).toBe(3);
    expect(rachaDias(['2026-10-31', '2026-11-01'], '2026-11-01').actual).toBe(2);
    expect(rachaDias(['2028-02-28', '2028-02-29', '2028-03-01'], '2028-03-01').actual).toBe(3);
  });

  it('sin fechas devuelve ceros', () => {
    expect(rachaDias([], HOY)).toEqual({ actual: 0, mejor: 0, ultimaFecha: null });
    expect(rachaDias(undefined, HOY)).toEqual({ actual: 0, mejor: 0, ultimaFecha: null });
  });

  it('sumarDias usa fechas locales', () => {
    expect(sumarDias('2028-03-01', -1)).toBe('2028-02-29');
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01');
  });
});
