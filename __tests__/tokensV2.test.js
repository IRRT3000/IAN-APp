/**
 * Tokens v2 y componentes sin hex sueltos (Spec 038, CA-1 y CA-3).
 */
import fs from 'fs';
import path from 'path';
import { TOKENS } from '../src/theme/tokens';

describe('CA-1: tokens v2', () => {
  it('conserva los nombres v1 que usa el código', () => {
    const c = TOKENS.colors;
    [
      'canvas', 'surface', 'surfaceElevated', 'surfaceInteractive', 'borderSubtle', 'borderDefault',
      'borderStrong', 'borderFocus', 'textPrimary', 'textSecondary', 'textMuted', 'textInverse',
      'accentWhite', 'accentDisabled', 'danger', 'dangerBg', 'badgeBg', 'badgeText',
    ].forEach((k) => expect(typeof c[k]).toBe('string'));
    ['hero', 'title', 'subtitle', 'labelCategory', 'metricValue', 'metricLabel'].forEach((k) => {
      expect(TOKENS.typography[k].fontSize).toBeGreaterThan(0);
      expect(typeof TOKENS.typography[k].color).toBe('string');
      expect(TOKENS.typography[k].lineHeight).toBeUndefined();
    });
    ['xs', 'sm', 'md', 'lg', 'bar', 'pill'].forEach((k) => expect(TOKENS.radii[k]).toBeGreaterThan(0));
    expect(TOKENS.touchTarget.minSize).toBe(44);
    expect(TOKENS.safeArea.bottomBarClearanceOffset).toBe(TOKENS.layout.bottomBarClearance);
  });

  it('tiene los valores nuevos de diseno.md', () => {
    expect(TOKENS.colors).toMatchObject({
      // Spec 074: paleta v3 «Grafito y salvia».
      canvas: '#000000',
      surface: '#121211',
      textSecondary: '#A9A6A0',
      accent: '#9DB89A',
      onAccent: '#0E120E',
      accentSubtle: '#16201A',
      trackProgress: '#2B2A27',
    });
    expect(TOKENS.radii).toMatchObject({ md: 12, lg: 16, pill: 9999 });
    expect(TOKENS.spacing.ms).toBe(12);
    expect(TOKENS.layout).toEqual({
      screenMargin: 20, cardGap: 12, sectionGap: 32, cardPadding: 16, bottomBarClearance: 80, anchoMaxApp: 540, // Spec 216
      graficaAlto: 160, // Spec 290; Spec 312 (CA-8g): 140 → 160
      miniaturaFoto: { ancho: 86, alto: 114 }, // Spec 290 (CA-6)
    });
    expect(TOKENS.touchTarget).toMatchObject({ ctaHeight: 52, iconButtonSize: 44, barHeight: 56 });
    ['metricXL', 'metricL', 'metricM'].forEach((k) =>
      expect(TOKENS.typography[k].fontVariant).toEqual(['tabular-nums'])
    );
  });

  it('ningún estilo tipográfico baja de 11 px y los nuevos no fijan color', () => {
    Object.values(TOKENS.typography).forEach((e) => expect(e.fontSize).toBeGreaterThanOrEqual(11));
    ['display', 'title1', 'title2', 'headline', 'body', 'callout', 'caption', 'label', 'metricXL', 'metricL', 'metricM']
      .forEach((k) => expect(TOKENS.typography[k].color).toBeUndefined());
  });
});

describe('CA-3: sin hex literales en la base, la barra y la tira', () => {
  const dirBase = path.join(process.cwd(), 'src/components/base');
  const archivos = [
    ...fs.readdirSync(dirBase)
      .filter((f) => /\.(js|jsx)$/.test(f) && !['Texto.jsx', 'RegionAnuncios.jsx'].includes(f))
      .map((f) => path.join(dirBase, f)),
    path.join(process.cwd(), 'src/components/BarraNavegacionInferior.jsx'),
    path.join(process.cwd(), 'src/components/SelectorSemanal.jsx'),
    // Spec 043: Estudio sin paleta propia.
    ...['EstudioView', 'TarjetaSesionEstudio', 'ResumenEstudioCard', 'DetalleSesionEstudioModal'].map((n) =>
      path.join(process.cwd(), `src/components/${n}.jsx`)
    ),
    // Spec 053: franja de meta cumplida.
    path.join(process.cwd(), 'src/components/entrenamientos/FranjaMetaCumplida.jsx'),
    // Spec 062: nota fija por ejercicio.
    path.join(process.cwd(), 'src/components/entrenamientos/NotaEjercicio.jsx'),
    // Spec 063: tarjeta de agua.
    path.join(process.cwd(), 'src/components/nutricion/TarjetaAgua.jsx'),
  ];
  it.each(archivos.map((a) => [path.basename(a), a]))('%s', (_nombre, archivo) => {
    const codigo = fs.readFileSync(archivo, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
    expect(codigo.match(/#[0-9a-fA-F]{3,8}\b/g)).toBeNull();
  });
});
