/**
 * Spec 110 (RF-3, CA-3): minutos rápidos y «Otro» de Estudio con zoom o letra grande.
 */
import { anchoMinOtro, anchoMinChipMinutos, disposicionMinutos } from '../src/utils/filaMinutos';
import { anchoTextoEstimado, escalaCompacta } from '../src/utils/anchoTexto';

const ETIQUETAS = ['15m', '30m', '45m', '60m', '90m'];

describe('disposicionMinutos', () => {
  test('a 360, 390 y 412 px con letra normal todo va en una fila, como antes', () => {
    [288, 318, 340].forEach((ancho) => expect(disposicionMinutos({ ancho, escala: 1, etiquetas: ETIQUETAS })).toBe('fila'));
  });

  test('a 320 px con «Más grande» (fila de ~248, escala 1,3) «Otro» baja y los chips caben en su fila', () => {
    expect(disposicionMinutos({ ancho: 248, escala: 1.3, etiquetas: ETIQUETAS })).toBe('otroAbajo');
    expect(5 * anchoMinChipMinutos(ETIQUETAS, 1.3) + 4 * 8).toBeLessThanOrEqual(248);
  });

  test('a 195 px (zoom 200 %, fila de ~123) los chips también bajan de línea', () => {
    expect(disposicionMinutos({ ancho: 123, escala: 1, etiquetas: ETIQUETAS })).toBe('chipsEnVariasFilas');
  });

  test('en la fila, cada chip deja sitio a su texto y «Otro» a «45,5»', () => {
    [280, 318, 360, 500].forEach((ancho) => {
      [1, 1.15, 1.3, 1.4].forEach((escala) => {
        if (disposicionMinutos({ ancho, escala, etiquetas: ETIQUETAS }) !== 'fila') return;
        const grupo = ((ancho - 8) * 4) / 5.2;
        const porChip = (grupo - 4 * 8) / 5;
        expect(porChip).toBeGreaterThanOrEqual(anchoTextoEstimado('45m', { fontSize: 13, escala }));
        expect(((ancho - 8) * 1.2) / 5.2).toBeGreaterThanOrEqual(anchoMinOtro(escala));
      });
    });
  });

  test('sin medir, en fila', () => {
    expect(disposicionMinutos({ ancho: 0, etiquetas: ETIQUETAS })).toBe('fila');
  });
});

test('escalaCompacta: entre 1 y el tope', () => {
  expect(escalaCompacta(1.4)).toBe(1.2);
  expect(escalaCompacta(0.8)).toBe(1);
  expect(escalaCompacta('x')).toBe(1);
  expect(escalaCompacta(1.3, 1.4)).toBe(1.3);
});
