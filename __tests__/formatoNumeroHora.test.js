/**
 * Formatos comunes de la Spec 106: coma decimal (CA-7, CA-3), horas de 24 h (CA-8) y fecha del respaldo (CA-9).
 */
import { formatearDecimal, formatearPesoSerie } from '../src/utils/formatoNumero';
import { formatearHora24, formatearHora24DeValores, horaParaMostrar } from '../src/utils/formatoHora';
import { textoCreadoRespaldo } from '../src/utils/textoRespaldo';

describe('formatearDecimal (CA-7)', () => {
  it('coma, sin ceros sobrantes y espacio de miles desde 10 000', () => {
    expect(formatearDecimal(82.5)).toBe('82,5');
    expect(formatearDecimal(92)).toBe('92');
    expect(formatearDecimal(192.46)).toBe('192,5');
    expect(formatearDecimal(12345.6)).toBe('12 345,6');
    expect(formatearDecimal(1234.5)).toBe('1234,5');
    expect(formatearDecimal(1.25, { decimales: 2 })).toBe('1,25');
    expect(formatearDecimal(72.04)).toBe('72');
    expect(formatearDecimal(3, { decimales: 0 })).toBe('3');
  });

  it('conserva el signo y da «—» sin número', () => {
    expect(formatearDecimal(-1.25)).toBe('-1,3');
    expect(formatearDecimal(-0.04)).toBe('0');
    expect(formatearDecimal(null)).toBe('—');
    expect(formatearDecimal('abc')).toBe('—');
    expect(formatearDecimal(Infinity)).toBe('—');
  });
});

describe('formatearPesoSerie (CA-3)', () => {
  it('hasta 2 decimales', () => {
    expect(formatearPesoSerie(100.25)).toBe('100,25');
    expect(formatearPesoSerie(100.5)).toBe('100,5');
    expect(formatearPesoSerie(100)).toBe('100');
    expect(formatearPesoSerie(100.255)).toBe('100,26');
  });
});

describe('horas de 24 h (CA-8, M6)', () => {
  it('formatearHora24 y formatearHora24DeValores', () => {
    expect(formatearHora24(new Date(2026, 10, 29, 9, 5))).toBe('09:05');
    expect(formatearHora24(new Date(2026, 10, 29, 21, 30))).toBe('21:30');
    expect(formatearHora24DeValores(0, 0)).toBe('00:00');
    expect(formatearHora24DeValores(23, 59)).toBe('23:59');
  });

  it('horaParaMostrar convierte los registros viejos', () => {
    expect(horaParaMostrar('10:06 AM')).toBe('10:06');
    expect(horaParaMostrar('12:00 AM')).toBe('00:00');
    expect(horaParaMostrar('12:30 PM')).toBe('12:30');
    expect(horaParaMostrar('9:05 PM')).toBe('21:05');
    expect(horaParaMostrar('9:05 pm')).toBe('21:05');
    expect(horaParaMostrar('9:05pm')).toBe('21:05');
    expect(horaParaMostrar('0:30 AM')).toBe('00:30');
    expect(horaParaMostrar('21:05')).toBe('21:05');
    expect(horaParaMostrar('09:05')).toBe('09:05');
    expect(horaParaMostrar('')).toBe('');
    expect(horaParaMostrar(undefined)).toBe('');
    expect(horaParaMostrar('raro')).toBe('raro');
    expect(horaParaMostrar('25:00')).toBe('25:00');
  });
});

describe('textoCreadoRespaldo (CA-9)', () => {
  it('fecha legible en español', () => {
    expect(textoCreadoRespaldo('2026-11-29 10:53')).toBe('29 de noviembre de 2026 a las 10:53');
    expect(textoCreadoRespaldo('2026-01-05T08:07')).toBe('5 de enero de 2026 a las 8:07');
  });

  it('un texto raro se devuelve igual', () => {
    expect(textoCreadoRespaldo('ayer')).toBe('ayer');
    expect(textoCreadoRespaldo('2026-13-01 10:00')).toBe('2026-13-01 10:00');
    expect(textoCreadoRespaldo('')).toBe('');
  });
});
