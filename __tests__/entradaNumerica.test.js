/**
 * Spec 092, CA-1: limpieza de decimales con coma y números estrictos.
 */
import { MAX_SERIES, PESO_SERIE_MAX, REPS_MAX, limpiarDecimal, numeroEstricto } from '../src/utils/entradaNumerica';

describe('limpiarDecimal (CA-1)', () => {
  test.each([
    ['82,5', '82.5'],
    ['82.5', '82.5'],
    ['8,2,5', '8.2'],
    ['abc12', '12'],
    ['82.', '82.'],
    ['.', '.'],
    ['1000.5', '1000.5'],
    ['82,55', '82.5'],
    ['', ''],
  ])('«%s» → «%s»', (entrada, salida) => {
    expect(limpiarDecimal(entrada)).toBe(salida);
  });

  test('null y undefined dan texto vacío', () => {
    expect(limpiarDecimal(null)).toBe('');
    expect(limpiarDecimal(undefined)).toBe('');
  });

  test('con decimales: 0 se quitan los separadores', () => {
    expect(limpiarDecimal('12,5', { decimales: 0 })).toBe('125');
    expect(limpiarDecimal('1.0', { decimales: 0 })).toBe('10');
    expect(limpiarDecimal('8', { decimales: 0 })).toBe('8');
  });

  test('topes exportados', () => {
    expect([PESO_SERIE_MAX, REPS_MAX, MAX_SERIES]).toEqual([1000, 200, 20]);
  });
});

describe('numeroEstricto', () => {
  test('acepta coma y punto', () => {
    expect(numeroEstricto('12,5')).toBe(12.5);
    expect(numeroEstricto('7')).toBe(7);
    expect(numeroEstricto('-3')).toBe(-3);
  });
  test.each(['1e3', '0x10', 'Infinity', 'abc', '', '.', '1,2,3'])('«%s» es NaN', (t) => {
    expect(numeroEstricto(t)).toBeNaN();
  });
});

describe('validarCamposComida (CA-3)', () => {
  const { validarCamposComida } = require('../src/utils/validacionComida');
  test('«12,5» y vacío valen', () => {
    expect(validarCamposComida({ calorias: '12,5', proteinas: '', grasas: undefined })).toEqual({});
  });
  test('mensajes por campo', () => {
    expect(validarCamposComida({ calorias: 'abc', proteinas: '-3', carbohidratos: '1001', grasas: '1e3' })).toEqual({
      calorias: 'Escribe un número',
      proteinas: 'No puede ser negativo',
      carbohidratos: 'Máximo 1000 g',
      grasas: 'Escribe un número',
    });
    expect(validarCamposComida({ calorias: '10001' })).toEqual({ calorias: 'Máximo 10 000 kcal' });
    expect(validarCamposComida({ calorias: '10000', proteinas: '1000' })).toEqual({});
  });
});
