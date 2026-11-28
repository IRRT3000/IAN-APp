import { momentoPorHora, TIPOS_COMIDA } from '../src/utils/momentoComida';

const a = (h, m) => new Date(2026, 10, 28, h, m);

describe('momentoPorHora (Spec 071, CA-1)', () => {
  test.each([
    [4, 59, 'Cena'],
    [5, 0, 'Desayuno'],
    [10, 59, 'Desayuno'],
    [11, 0, 'Snack'],
    [12, 59, 'Snack'],
    [13, 0, 'Comida'],
    [16, 59, 'Comida'],
    [17, 0, 'Snack'],
    [18, 59, 'Snack'],
    [19, 0, 'Cena'],
    [23, 30, 'Cena'],
  ])('%i:%i → %s', (h, m, esperado) => {
    expect(momentoPorHora(a(h, m))).toBe(esperado);
  });

  test('siempre devuelve un tipo válido', () => {
    expect(TIPOS_COMIDA).toContain(momentoPorHora());
    expect(TIPOS_COMIDA).toContain(momentoPorHora(new Date('x')));
  });
});
