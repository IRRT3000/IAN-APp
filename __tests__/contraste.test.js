/**
 * Spec 110 (RF-5, CA-5): contraste WCAG del borde de actividad del mapa frente al día vacío.
 */
import { contraste, luminanciaRelativa } from '../src/utils/contraste';
import { TOKENS } from '../src/theme/tokens';
import { PALETA_NIVELES_VASO } from '../src/utils/waterGlassEngine';

const H = TOKENS.colors.heatmap;

describe('contraste (WCAG 2.2)', () => {
  test('extremos y simetría', () => {
    expect(contraste('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contraste('#FFFFFF', '#000000')).toBeCloseTo(21, 5);
    expect(contraste('#777777', '#777777')).toBe(1);
    expect(contraste('#000', '#fff')).toBeCloseTo(21, 5);
  });

  test('valores conocidos', () => {
    expect(luminanciaRelativa('#FFFFFF')).toBeCloseTo(1, 5);
    // Spec 104: borderControl sobre surface ≈ 3,63:1.
    expect(contraste(TOKENS.colors.borderControl, TOKENS.colors.surface)).toBeCloseTo(3.63, 1);
  });

  test('colores no válidos dan null', () => {
    expect(contraste('rojo', '#000000')).toBeNull();
    expect(luminanciaRelativa(undefined)).toBeNull();
  });
});

describe('CA-5: borde de actividad del mapa', () => {
  test('el borde de actividad da ≥ 3:1 frente al fondo del nivel 0 y al de la tarjeta', () => {
    expect(contraste(H.bordeActividad, H.level0.bg)).toBeGreaterThanOrEqual(3);
    expect(contraste(H.bordeActividad, TOKENS.colors.surface)).toBeGreaterThanOrEqual(3);
    expect(contraste(H.bordeActividad, TOKENS.colors.canvas)).toBeGreaterThanOrEqual(3);
  });

  test('no es el acento salvia (Spec 074: el salvia solo dice «meta cumplida»)', () => {
    expect(H.bordeActividad).not.toBe(TOKENS.colors.accent);
  });

  test('los fondos no cambian y siguen de más oscuro a más claro', () => {
    expect(H.level0.bg).toBe('#121211');
    expect(H.level1.bg).toBe('#34332F'); // Spec 310 (CA-2): nivel 1 más claro para distinguirse del 0.
    const lum = [0, 1, 2, 3, 4].map((n) => luminanciaRelativa(PALETA_NIVELES_VASO[n].fondo));
    lum.slice(1).forEach((l, i) => expect(l).toBeGreaterThan(lum[i]));
  });

  test('niveles 1 a 4 llevan el borde de actividad y el nivel 0 conserva su borde gris', () => {
    expect(PALETA_NIVELES_VASO[0].borde).toBe(TOKENS.colors.borderControl);
    [1, 2, 3, 4].forEach((n) => expect(PALETA_NIVELES_VASO[n].borde).toBe(H.bordeActividad));
  });
});
