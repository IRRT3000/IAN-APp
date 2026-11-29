/**
 * Contraste de los tokens de color (Spec 023, CA-5). Fórmula de luminancia relativa de WCAG 2.2.
 */
import { TOKENS } from '../src/theme/tokens';

const luminancia = (hex) => {
  const canales = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lineal = canales.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lineal[0] + 0.7152 * lineal[1] + 0.0722 * lineal[2];
};
const contraste = (a, b) => {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

const c = TOKENS.colors;
const SUPERFICIES = ['canvas', 'surface', 'surfaceElevated', 'surfaceInteractive'];
const TEXTOS = ['textPrimary', 'textSecondary', 'textMuted'];

describe('Contraste WCAG AA de los tokens (Spec 023)', () => {
  test.each(TEXTOS.flatMap((t) => SUPERFICIES.map((s) => [t, s])))(
    '%s sobre %s ≥ 4.5',
    (texto, superficie) => {
      expect(contraste(c[texto], c[superficie])).toBeGreaterThanOrEqual(4.5);
    }
  );

  // Spec 038: el acento verde («meta cumplida») y el texto negro sobre él.
  test.each(['canvas', 'surface', 'surfaceElevated', 'accentSubtle'])('accent sobre %s ≥ 4.5', (superficie) => {
    expect(contraste(c.accent, c[superficie])).toBeGreaterThanOrEqual(4.5);
  });

  test('textInverse sobre accent y sobre accentWhite ≥ 4.5', () => {
    expect(contraste(c.textInverse, c.accent)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(c.textInverse, c.accentWhite)).toBeGreaterThanOrEqual(4.5);
  });

  // Spec 074: un solo acento salvia; texto sobre él y tonos de dato (también se usan en leyendas).
  test('onAccent sobre accent y sobre accentPressed ≥ 4.5', () => {
    expect(contraste(c.onAccent, c.accent)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(c.onAccent, c.accentPressed)).toBeGreaterThanOrEqual(4.5);
  });

  test.each(Object.keys(c.dato).flatMap((d) => ['surface', 'surfaceElevated'].map((s) => [d, s])))(
    'dato.%s sobre %s ≥ 4.5',
    (dato, superficie) => {
      expect(contraste(c.dato[dato], c[superficie])).toBeGreaterThanOrEqual(4.5);
    }
  );

  test('accent sobre surfaceElevated (pestaña activa) ≥ 4.5', () => {
    expect(contraste(c.accent, c.surfaceElevated)).toBeGreaterThanOrEqual(4.5);
  });

  test('danger sobre dangerBg ≥ 4.5', () => {
    expect(contraste(c.danger, c.dangerBg)).toBeGreaterThanOrEqual(4.5);
  });

  // Spec 043 → Spec 054 (CA-3): la escala de comprensión es texto normal, así que exige 4,5:1.
  test.each(Object.entries(c.escalaComprension))('comprensión %s: texto sobre fondo ≥ 4.5', (_nivel, { bg, text }) => {
    expect(contraste(text, bg)).toBeGreaterThanOrEqual(4.5);
  });

  // Spec 054 (CA-3): el texto de los botones deshabilitados y el «1s» de la cápsula de borrar.
  test('textMuted sobre accentDisabled ≥ 4.5', () => {
    expect(contraste(c.textMuted, c.accentDisabled)).toBeGreaterThanOrEqual(4.5);
  });

  test('textPrimary sobre dangerBg ≥ 4.5', () => {
    expect(contraste(c.textPrimary, c.dangerBg)).toBeGreaterThanOrEqual(4.5);
  });

  // Los números del mapa de calor son texto grande/corto: WCAG exige 3:1 para texto grande.
  // Spec 110: `heatmap.bordeActividad` es un color suelto, no un nivel.
  test.each(Object.entries(c.heatmap).filter(([nivel]) => nivel.startsWith('level')))('heatmap %s: texto sobre fondo ≥ 3', (_nivel, { bg, text }) => {
    expect(contraste(text, bg)).toBeGreaterThanOrEqual(3);
  });

  // Spec 104 (CA-5, WCAG 1.4.11): bordes de controles, pista de los anillos y celdas del mapa ≥ 3:1.
  test.each(SUPERFICIES)('borderControl sobre %s ≥ 3', (superficie) => {
    expect(contraste(c.borderControl, c[superficie])).toBeGreaterThanOrEqual(3);
  });

  test('accentWhite (trazo en curso) sobre borderControl (pista) ≥ 3', () => {
    expect(contraste(c.accentWhite, c.borderControl)).toBeGreaterThanOrEqual(3);
  });

  test.each(['level0', 'level1', 'level2'])('heatmap %s: borde = borderControl y ≥ 3 sobre surface', (nivel) => {
    expect(c.heatmap[nivel].border).toBe(c.borderControl);
    expect(contraste(c.heatmap[nivel].border, c.surface)).toBeGreaterThanOrEqual(3);
  });

  test.each(['level3', 'level4'])('heatmap %s: fondo ≥ 3 sobre surface', (nivel) => {
    expect(contraste(c.heatmap[nivel].bg, c.surface)).toBeGreaterThanOrEqual(3);
  });
});
