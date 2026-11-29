/**
 * Spec 092, CA-5 (lógica): estado de una meta en rango o mínimo.
 */
import { estadoMeta } from '../src/utils/estadoMeta';

describe('estadoMeta tipo rango', () => {
  test('bordes de 90 % y 110 % exactos', () => {
    expect(estadoMeta(1566, 1740, 'rango')).toBe('cumplida'); // 90 %
    expect(estadoMeta(1914, 1740, 'rango')).toBe('cumplida'); // 110 %
    expect(estadoMeta(1565, 1740, 'rango')).toBe('en-curso');
    expect(estadoMeta(1915, 1740, 'rango')).toBe('por-encima');
  });
  test('89 % y 111 %', () => {
    expect(estadoMeta(89, 100, 'rango')).toBe('en-curso');
    expect(estadoMeta(90, 100, 'rango')).toBe('cumplida');
    expect(estadoMeta(110, 100, 'rango')).toBe('cumplida');
    expect(estadoMeta(111, 100, 'rango')).toBe('por-encima');
  });
  test('108 % cumplida y 115 % por encima', () => {
    expect(estadoMeta(1890, 1740, 'rango')).toBe('cumplida');
    expect(estadoMeta(2000, 1740, 'rango')).toBe('por-encima');
  });
});

describe('estadoMeta tipo mínimo', () => {
  test('cumplida desde el 100 % y sin tope', () => {
    expect(estadoMeta(99, 100, 'minimo')).toBe('en-curso');
    expect(estadoMeta(100, 100, 'minimo')).toBe('cumplida');
    expect(estadoMeta(150, 100, 'minimo')).toBe('cumplida');
  });
  test('tipo desconocido se trata como mínimo', () => {
    expect(estadoMeta(150, 100, 'otro')).toBe('cumplida');
  });
});

describe('casos raros', () => {
  test('sin meta', () => {
    expect(estadoMeta(500, 0, 'rango')).toBe('sin-meta');
    expect(estadoMeta(500, -5)).toBe('sin-meta');
    expect(estadoMeta(500, NaN)).toBe('sin-meta');
    expect(estadoMeta(500, undefined)).toBe('sin-meta');
  });
  test('valor negativo o NaN cuenta como 0', () => {
    expect(estadoMeta(-50, 100, 'rango')).toBe('en-curso');
    expect(estadoMeta(NaN, 100)).toBe('en-curso');
  });
});
