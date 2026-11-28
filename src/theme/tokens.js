/**
 * Tokens de diseño centralizados para IXN.
 * Spec 006: Rediseño Total Monocromo Matte Luxury (Android-First Edition).
 * Spec 009: Adaptación Ergonómica Mobile-First (iOS & Android).
 * 
 * Reglas de diseño:
 * - Fondo negro profundo (#0A0A0A) y superficies carbón (#141414, #1C1C1E).
 * - Bordes hairline de 1px (#262626) para evitar el empastamiento (black crush) en pantallas AMOLED.
 * - Tipografía de alto contraste con jerarquía editorial de lujo (#FFFFFF, #8E8E93, #666666).
 * - Cero emojis: todo elemento gráfico se construye con trazos geométricos y Feather icons.
 */

export const TOKENS = {
  colors: {
    // Fondos y Superficies
    canvas: '#000000', // Spec 038: negro OLED puro (vuelta atrás: '#0A0A0A')
    surface: '#121212',
    surfaceElevated: '#1C1C1E',
    surfaceInteractive: '#222222', // fondo al pulsar e indicador de pestaña (se queda en v1: textMuted cumple AA encima)

    // Bordes Estructurales
    borderSubtle: '#1A1A1A',
    borderDefault: '#262626',
    borderStrong: '#3A3A3A',
    borderFocus: '#FFFFFF',

    // Tipografía Monocroma
    textPrimary: '#FFFFFF',
    textSecondary: '#AEAEB2', // Spec 038: se distingue de textMuted (≥ 7:1)
    textMuted: '#898989', // Spec 023: antes #666666 (contraste 2.77–3.45); #898989 cumple WCAG AA (≥ 4.5) en todas las superficies
    textInverse: '#000000',

    // Acciones y Estados
    accentWhite: '#FFFFFF',
    accentDisabled: '#222222', // Spec 054: textMuted encima cumple AA (4,5:1)
    danger: '#FF453A',
    dangerBg: '#2C1515',

    // Spec 038: único acento de color, con un solo significado: «meta cumplida».
    accent: '#4ADE80',
    accentSubtle: '#0F2A1A',
    trackProgress: '#262626',
    scrim: 'rgba(0,0,0,0.72)',

    // Badges / Insignias
    badgeBg: '#FFFFFF',
    badgeText: '#000000',

    // Spec 043: escala de comprensión de las sesiones de estudio (antes copiada en tres componentes).
    // Spec 054: cada texto cumple 4,5:1 sobre su fondo (AA para texto normal); se comprueba en contrasteTokens.
    escalaComprension: {
      Bien: { bg: '#FFFFFF', border: '#FFFFFF', text: '#000000' },
      'Más o menos': { bg: '#3D3D3D', border: '#525252', text: '#FFFFFF' },
      'No tanto': { bg: '#242424', border: '#333333', text: '#B8B8B8' },
      Nada: { bg: '#181818', border: '#262626', text: '#898989' }, // Spec 054: AA
    },

    // Escala de 5 Niveles para el Mapa de Calor (Inversión tipográfica en niveles 3 y 4)
    heatmap: {
      level0: { bg: '#121212', border: '#222222', text: '#898989' },
      level1: { bg: '#2C2C2C', border: '#3D3D3D', text: '#D4D4D4' },
      level2: { bg: '#525252', border: '#666666', text: '#FFFFFF' },
      level3: { bg: '#9E9E9E', border: '#B8B8B8', text: '#0A0A0A' },
      level4: { bg: '#FFFFFF', border: '#FFFFFF', text: '#0A0A0A' },
    },
  },

  spacing: {
    xs: 4,
    sm: 8,
    ms: 12,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },

  radii: {
    xs: 4,
    sm: 8,
    md: 12, // Spec 038: botones, campos y chips (antes 14)
    lg: 16, // Spec 038: tarjetas (antes 20)
    bar: 24,
    pill: 9999,
  },

  // Spec 023 (RF-4): tope de escala del texto cuando el usuario elige letra grande en su teléfono.
  escalaTexto: {
    max: 1.4,
    compacta: 1.2,
  },

  // Spec 038: escala tipográfica v2 (diseno.md §2.2). Los estilos nuevos no fijan color.
  typography: {
    display: { fontSize: 34, lineHeight: 40, fontWeight: '800', letterSpacing: -0.6 },
    title1: { fontSize: 28, lineHeight: 36, fontWeight: '700', letterSpacing: -0.4 },
    title2: { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.3 },
    headline: { fontSize: 17, lineHeight: 24, fontWeight: '600', letterSpacing: -0.2 },
    body: { fontSize: 16, lineHeight: 24, fontWeight: '400', letterSpacing: 0 },
    callout: { fontSize: 14, lineHeight: 20, fontWeight: '500', letterSpacing: 0 },
    caption: { fontSize: 12, lineHeight: 16, fontWeight: '500', letterSpacing: 0.1 },
    label: { fontSize: 11, lineHeight: 16, fontWeight: '600', letterSpacing: 0.8, textTransform: 'uppercase' },
    metricXL: { fontSize: 48, lineHeight: 52, fontWeight: '700', letterSpacing: -1, fontVariant: ['tabular-nums'] },
    metricL: { fontSize: 34, lineHeight: 40, fontWeight: '700', letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
    metricM: { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.3, fontVariant: ['tabular-nums'] },
  },

  // Spec 067: área táctil extra para botones de texto compactos (12 = spacing.ms; con 20 de alto suman 44).
  hitSlop: {
    textoCompacto: { top: 12, bottom: 12, left: 12, right: 12 },
  },

  touchTarget: {
    minSize: 44,
    androidMinSize: 48,
    ctaHeight: 52,
    iconButtonSize: 44,
    minHeight: 48,
    barHeight: 56,
  },

  safeArea: {
    minTopAndroid: 28,
    minTopIOS: 20,
    minBottomAndroid: 12,
    minBottomIOS: 20,
    bottomBarClearanceOffset: 80, // alias de layout.bottomBarClearance
  },

  // Spec 038: medidas de maquetación compartidas por todas las pantallas.
  layout: {
    screenMargin: 20,
    cardGap: 12,
    sectionGap: 32,
    cardPadding: 16,
    /** Único hueco para la barra de pestañas: paddingBottom = bottomBarClearance + insets.bottom. */
    bottomBarClearance: 80,
  },

  borders: {
    width: 1,
    widthFocus: 2,
  },
};

const T = TOKENS.typography;
const C = TOKENS.colors;
// Alias v1: tamaños nuevos y el color de siempre, para quien los usa con spread. Sin lineHeight:
// hay estilos v1 que hacen spread y cambian fontSize, y un lineHeight heredado los recortaría.
const sinAltura = (estilo) => {
  const { lineHeight: _omitida, ...resto } = estilo;
  return resto;
};
Object.assign(T, {
  hero: { ...sinAltura(T.display), color: C.textPrimary },
  title: { ...sinAltura(T.headline), color: C.textPrimary },
  subtitle: { ...sinAltura(T.callout), color: C.textSecondary },
  labelCategory: { ...sinAltura(T.label), color: C.textSecondary },
  metricValue: { ...sinAltura(T.metricM), color: C.textPrimary },
  metricLabel: { ...sinAltura(T.label), color: C.textSecondary },
});
