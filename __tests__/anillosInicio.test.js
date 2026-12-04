/**
 * Spec 104: reglas puras de los anillos de Inicio (CA-1 texto de meta, CA-2 columnas).
 */
import { columnasAnillos, textoCifraAnillo } from '../src/utils/anillosInicio';
import { escalaEfectiva } from '../src/utils/escalaTexto';
import { TOKENS } from '../src/theme/tokens';

describe('CA-1: textoCifraAnillo', () => {
  test('calorías con y sin meta', () => {
    expect(textoCifraAnillo('calorias', { valor: 351, meta: 1690 })).toEqual({ valor: '351', meta: '/\u00a01690' });
    expect(textoCifraAnillo('calorias', { valor: 351, meta: null })).toEqual({ valor: '351', meta: null });
  });

  test('agua con formatearCantidadAgua en los dos lados', () => {
    expect(textoCifraAnillo('agua', { valor: 750, meta: 2000 })).toEqual({ valor: '750 ml', meta: '/\u00a02\u00a0L' });
    expect(textoCifraAnillo('agua', { valor: 750, meta: 0 })).toEqual({ valor: '750 ml', meta: null });
  });

  test('estudio: la unidad va en la meta', () => {
    expect(textoCifraAnillo('estudio', { valor: 20, meta: 60 })).toEqual({ valor: '20', meta: '/\u00a060\u00a0min' });
  });

  test('ánimo y sueño, con y sin registro', () => {
    expect(textoCifraAnillo('animo', { valor: 3 })).toEqual({ valor: '3', meta: '/\u00a05' });
    // Spec 160 (CA-2): sin dato invitan a anotarlo; el «–» compartido sigue en Entreno.
    expect(textoCifraAnillo('animo', { valor: null })).toEqual({ valor: 'Anotar', meta: null });
    expect(textoCifraAnillo('sueno', { valor: 6.5, meta: 7 })).toEqual({ valor: '6,5', meta: '/\u00a07\u00a0h' });
    expect(textoCifraAnillo('sueno', { valor: null, meta: 7 })).toEqual({ valor: 'Anotar', meta: null });
  });

  test('entreno: «Hecho» o «–», sin meta', () => {
    expect(textoCifraAnillo('entreno', { valor: 0 })).toEqual({ valor: '–', meta: null });
    expect(textoCifraAnillo('entreno', { valor: 2 })).toEqual({ valor: 'Hecho', meta: null });
  });
});

describe('CA-2: columnasAnillos', () => {
  test.each([
    [358, 1, 3],
    [358, 1.4, 2],
    [288, 1, 3],
    [288, 1.4, 2],
    [280, 1, 2],
    [163, 1, 1],
    [0, 1, 1],
  ])('ancho %p con escala %p → %p columnas', (ancho, escala, esperado) => {
    expect(columnasAnillos({ ancho, escala })).toBe(esperado);
  });

  test('una escala de 2 se acota a TOKENS.escalaTexto.max', () => {
    expect(TOKENS.escalaTexto.max).toBe(1.4);
    expect(columnasAnillos({ ancho: 288, escala: 2 })).toBe(columnasAnillos({ ancho: 288, escala: 1.4 }));
    expect(columnasAnillos({ ancho: 288, escala: 2 })).toBe(2);
  });

  test('escalas inválidas o menores que 1 cuentan como 1', () => {
    expect(columnasAnillos({ ancho: 288, escala: NaN })).toBe(3);
    expect(columnasAnillos({ ancho: 288, escala: 0.8 })).toBe(3);
    expect(columnasAnillos({ ancho: -5, escala: 1 })).toBe(1);
  });

  test('con la escala efectiva de la 103: (358, fs 1, factor 1,3) → 2 columnas', () => {
    expect(columnasAnillos({ ancho: 358, escala: escalaEfectiva(1, 1.3) })).toBe(2);
  });
});
