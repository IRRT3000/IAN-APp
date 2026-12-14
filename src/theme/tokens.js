/**
 * Tokens de diseño centralizados para IXN.
 * Paleta v3 «Grafito y salvia» (Spec 074; decisión en specs/072-ui-premium/decision-paleta.md):
 * - Fondo negro OLED (#000) y superficies grafito cálido (#121211, #1C1B19); bordes de 1 px.
 * - Texto en blanco y grises cálidos (#EDEBE6, #A9A6A0, #8A8780), todos AA.
 * - Un solo acento salvia (#9DB89A): acción principal, pestaña activa y «meta cumplida» (siempre con check).
 * - Tonos de dato apagados solo en barras y leyendas (proteína, carbohidratos, grasa y agua).
 * - Cero emojis: iconos Feather.
 */

// Spec 165 (CA-1): escala única de tamaños de letra; los pasos coinciden con `typography`.
const FONT_SIZE = { xs: 12, sm: 13, md: 14, base: 16, lg: 17, xl: 22, xxl: 28, display: 34 };
// Cifra grande de métrica: fuera de la escala de texto a propósito.
const TAMANO_METRICA_XL = 48;

// Spec 326: paleta de la maqueta para Inicio, Entrenos, Nutrición, Estudio y Físico.
const MAQUETA_OSCURA = {
  fondo: '#000000',
  tarjeta: '#212220',
  tinta: '#FAF8F2',
  tintaSecundaria: '#C3C1BA',
  tintaSobreAcento: '#171815',
  botonSecundario: '#41423F',
  barraPestanas: '#161715',
  pista: '#424440',
  areas: {
    inicio: { acento: '#8CCBA5', pico: '#2D4135', iconoAnillo: '#A9D7B9' },
    entrenos: { acento: '#ECA799', pico: '#4C3531', iconoAnillo: '#F0BCB0' },
    nutricion: { acento: '#E3AF82', pico: '#49382A', iconoAnillo: '#E9C29F' },
    agua: { acento: '#79C8E0', pico: '#274048', iconoAnillo: '#9BD4E5' },
    estudio: { acento: '#C8ADE6', pico: '#40374A', iconoAnillo: '#D5C1E9' },
    animo: { acento: '#CDBA7A', pico: '#423C27', iconoAnillo: '#D9CA99' },
    sueno: { acento: '#9EBBF2', pico: '#333C4D', iconoAnillo: '#B6CBF2' },
    fisico: { acento: '#AFC488', pico: '#383F2C', iconoAnillo: '#C3D2A4' },
  },
  mapa: {
    contorno: '#F9F8F4',
    // fondo es la muestra original. fondoCelda y tintaCelda incorporan saturate(.65) del CSS.
    niveles: [
      { fondo: '#353734', fondoCelda: '#353735', tintaCelda: '#FFFFFF' },
      { fondo: '#545E53', fondoCelda: '#565D56', tintaCelda: '#FFFFFF' },
      { fondo: '#748B75', fondoCelda: '#7A897A', tintaCelda: '#121512' },
      { fondo: '#95B89A', fondoCelda: '#9EB5A1', tintaCelda: '#121512' },
      { fondo: '#C1EBC7', fondoCelda: '#CCE7D0', tintaCelda: '#121512' },
    ],
  },
  macros: { proteina: '#8DC8AD', carbohidratos: '#93A7AA', grasa: '#BE9C8E' },
  anillos: { pista: '#414440', pistaVacia: '#656963' },
  brilloMetaAgua: '#79C8E066',
};

const MAQUETA_CLARA = {
  fondo: '#F4F3EF',
  tarjeta: '#FFFFFF',
  tinta: '#232420',
  tintaSecundaria: '#595B54',
  tintaSobreAcento: '#FFFFFF',
  botonSecundario: '#DEDFD9',
  barraPestanas: '#FFFFFF',
  pista: '#DEDFD9',
  areas: {
    inicio: { acento: '#2C6043', pico: '#D7E1DB', iconoAnillo: '#2A503A' },
    entrenos: { acento: '#78433A', pico: '#E5DBDA', iconoAnillo: '#623B33' },
    nutricion: { acento: '#714A25', pico: '#E4DDD6', iconoAnillo: '#5D4024' },
    agua: { acento: '#125D70', pico: '#D2E0E4', iconoAnillo: '#164E5B' },
    estudio: { acento: '#5E4975', pico: '#E0DCE5', iconoAnillo: '#4F3F5F' },
    animo: { acento: '#62531C', pico: '#E1DED4', iconoAnillo: '#52471D' },
    sueno: { acento: '#3E537E', pico: '#DADEE6', iconoAnillo: '#374766' },
    fisico: { acento: '#4B5B2A', pico: '#DDE0D7', iconoAnillo: '#414D27' },
  },
  mapa: {
    contorno: '#232421',
    niveles: [
      { fondo: '#EEEFEB', fondoCelda: '#EEEFEC', tintaCelda: '#121512' },
      { fondo: '#C9D9C9', fondoCelda: '#CDD7CD', tintaCelda: '#121512' },
      { fondo: '#94B299', fondoCelda: '#9CAF9F', tintaCelda: '#121512' },
      // Verde 124 en vez de 125 para que la tinta blanca supere 4,5:1 tras desaturar.
      { fondo: '#588165', fondoCelda: '#637C6B', tintaCelda: '#FFFFFF' },
      { fondo: '#2C553A', fondoCelda: '#375140', tintaCelda: '#FFFFFF' },
    ],
  },
  macros: { proteina: '#32665B', carbohidratos: '#4A6A6F', grasa: '#8C5A47' },
  anillos: { pista: '#E4E6E2', pistaVacia: '#B7BCB5' },
  brilloMetaAgua: '#4387A955',
};

export const TOKENS = {
  // Spec 074: paleta v3 «Grafito y salvia» (specs/072-ui-premium/decision-paleta.md). Mismos nombres
  // de token que en v1/v2 para no romper el código; cambian los valores. Un solo acento (salvia).
  colors: {
    // Fondos y superficies (grafito cálido)
    canvas: '#000000',
    surface: '#121211',
    surfaceElevated: '#1C1B19',
    surfaceInteractive: '#21201D', // fondo al pulsar e indicador de pestaña: textMuted encima cumple AA (4,54:1)

    // Bordes
    borderSubtle: '#1F1E1C',
    borderDefault: '#2B2A27',
    borderStrong: '#3D3B37',
    borderFocus: '#EDEBE6',
    // Spec 104 (WCAG 1.4.11): borde de controles (campos, pista de anillos, celdas del mapa).
    // 4,07:1 sobre canvas, 3,63:1 sobre surface, 3,34:1 sobre surfaceElevated y 3,16:1 sobre surfaceInteractive.
    borderControl: '#706D67',

    // Texto (blanco y grises cálidos)
    textPrimary: '#EDEBE6',
    textSecondary: '#A9A6A0',
    textMuted: '#8A8780', // AA (≥ 4,5:1) sobre canvas, surface, surfaceElevated y surfaceInteractive
    textInverse: '#000000',

    // Acciones y estados
    accentWhite: '#EDEBE6', // selección (chips, tarjetas elegidas): blanco cálido
    accentDisabled: '#21201D',
    danger: '#E07B6F',
    dangerBg: '#2A1714',

    // Único acento: salvia. Es la marca (botón principal) y también «meta cumplida» (Spec 074, Q2),
    // que siempre lleva además su check y su texto para no depender solo del color.
    accent: '#9DB89A',
    onAccent: '#0E120E', // texto sobre el acento (8,78:1)
    accentPressed: '#87A384', // acento al pulsar (onAccent encima: 6,84:1)
    accentSubtle: '#16201A',
    trackProgress: '#2B2A27',
    scrim: 'rgba(0,0,0,0.72)',

    // Tonos de dato (solo en barras, segmentos y leyendas; nunca en fondos grandes).
    dato: {
      calorias: '#EDEBE6', // en curso, blanco cálido: al cumplir la barra pasa a salvia (distinguible)
      proteina: '#C2B391',
      carbohidratos: '#93A7AA',
      grasa: '#BE9C8E',
      agua: '#8FADBD',
    },

    // Grupos musculares de las miniaturas de ejercicios: tonos apagados, ninguno igual al acento.
    grupoMuscular: {
      Pecho: '#BE9C8E',
      Espalda: '#8FADBD',
      Pierna: '#A8A77C',
      Hombro: '#C2B391',
      Brazo: '#B5A99C',
      Core: '#93A7AA',
      Otro: '#8A8780',
    },

    // Badges / Insignias
    badgeBg: '#EDEBE6',
    badgeText: '#000000',

    // Spec 043: escala de comprensión de las sesiones de estudio; cada texto cumple 4,5:1 sobre su fondo.
    escalaComprension: {
      Bien: { bg: '#EDEBE6', border: '#EDEBE6', text: '#000000' },
      'Más o menos': { bg: '#3B3A36', border: '#504E49', text: '#EDEBE6' },
      'No tanto': { bg: '#23221F', border: '#33322E', text: '#B5B2AB' },
      Nada: { bg: '#181816', border: '#2B2A27', text: '#8A8780' },
    },

    // Escala de 5 niveles del mapa de calor (inversión tipográfica en los niveles 3 y 4).
    // Spec 104: el borde de los niveles 0 a 2 es borderControl (#706D67, ≥ 3:1 sobre surface).
    heatmap: {
      level0: { bg: '#121211', border: '#706D67', text: '#8A8780' },
      level1: { bg: '#34332F', border: '#706D67', text: '#D6D3CC' },
      level2: { bg: '#5E5B55', border: '#706D67', text: '#EDEBE6' },
      level3: { bg: '#A29E96', border: '#B5B2AB', text: '#0B0B0A' },
      level4: { bg: '#EDEBE6', border: '#EDEBE6', text: '#0B0B0A' },
      // Spec 110 (RF-5): borde de los días con actividad (niveles 1 a 4), neutro y claro: ~8:1 sobre el
      // fondo del nivel 0 y de la tarjeta. Así el nivel 1 se distingue del día vacío sin tocar los fondos.
      // En el nivel 4 (#EDEBE6) casi no se ve, pero ahí ya lo distingue el fondo. `levelN.border` queda para
      // el nivel 0 (borderControl).
      bordeActividad: '#B5B2AB',
    },
    maqueta: MAQUETA_OSCURA,
  },

  // Spec 326: medidas CSS de las vistas de la maqueta.
  maqueta: {
    resplandor: { centroX: 0.21, centroY: 0, radioX: 510, radioY: 365 },
    pantalla: { margenHorizontal: 18, margenSuperior: 30, margenFecha: 6, iconoAjustes: 24, margenAjustes: 7 },
    tarjeta: { radio: 21, relleno: 18, separacion: 16, borde: 0 },
    botones: {
      radio: 13, altoPrimario: 52, altoSecundario: 45, anchoRapido: 168, anchoBuscar: 52,
      separacionIcono: 7, separacionEnlace: 6, separacionAcciones: 8, margenAcciones: 14,
      rellenoPieSuperior: 12, rellenoPieInferior: 14,
      altoVentanaPieNutricion: 844, iconoAgua: 20,
    },
    pestanas: {
      anchoIndicador: 54, radioIndicador: 22, rellenoIndicador: 6, margenIndicador: 4,
      icono: 22, rellenoHorizontal: 10, rellenoSuperior: 9, rellenoInferior: 15, bordeSuperior: 1,
      interlineadoEtiqueta: 14,
    },
    anillos: {
      diametro: 72, radio: 32, icono: 25, margenInferior: 7, separacionFilas: 19,
      rellenoVertical: 20, rellenoHorizontal: 8, margenSuperior: 22, margenEtiqueta: 3,
      trazoEnCurso: 4.5, trazoMeta: 5.5, trazoVacio: 3, guionesVacio: [6, 4.05],
      brilloRadio: 4, brilloOpacidad: 0.44,
      insignia: { diametro: 25, borde: 3, icono: 14, trazo: 3, derecha: -1 },
    },
    mapa: {
      columnas: 7, separacion: 5, altoCelda: 24, radioCelda: 7, margenVertical: 13,
      muestra: 15, radioMuestra: 4, anchoContorno: 2, separacionContorno: 1,
    },
    semana: { margenSuperior: 10, margenInferior: 5, separacion: 4, rellenoVertical: 8, radio: 14, margenDia: 4 },
    rango: { margenSuperior: 24, margenHorizontal: 6 },
    entrenos: { iconoAccion: 20, textoBoton: 15, margenHoy: 26 },
    barras: {
      altoCalorias: 9, altoAgua: 9, altoMacro: 6, radio: 10, margenSuperior: 12, margenInferior: 8,
      margenSuperiorMacro: 10, separacionMacros: 14, margenBloqueMacros: 22, margenCifraMacro: 6,
    },
    halo: { diametro: 70, icono: 35, opacidad: 0.14, margenInferior: 16 },
    vacio: {
      rellenoVertical: 24, rellenoHorizontal: 20, margenTextoSuperior: 8, margenTextoInferior: 20, margenEnlace: 17,
      tamanoTexto: 15, interlineadoTexto: 1.45, interlineadoTitulo: 1.05,
    },
    tipografia: {
      titulo: 32, cifra: 44, cifraMacro: 25, tituloVacio: 24, fecha: 14, pestana: 12,
      nutricion: { textoTarjeta: 15, margenCifra: 10 },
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

  // Spec 165 (CA-1): pasos de tamaño de letra para estilos que no usan un estilo completo de `typography`.
  fontSize: FONT_SIZE,

  // Spec 038: escala tipográfica v2 (diseno.md §2.2). Los estilos nuevos no fijan color.
  // Spec 165 (CA-3): solo pesos 400, 600 y 700.
  typography: {
    display: { fontSize: FONT_SIZE.display, lineHeight: 40, fontWeight: '700', letterSpacing: -0.6 },
    title1: { fontSize: FONT_SIZE.xxl, lineHeight: 36, fontWeight: '700', letterSpacing: -0.4 },
    title2: { fontSize: FONT_SIZE.xl, lineHeight: 28, fontWeight: '700', letterSpacing: -0.3 },
    headline: { fontSize: FONT_SIZE.lg, lineHeight: 24, fontWeight: '600', letterSpacing: -0.2 },
    // Spec 309 (CA-1): título único de hojas, modales y diálogos (igual a `headline`).
    tituloHoja: { fontSize: FONT_SIZE.lg, lineHeight: 24, fontWeight: '600', letterSpacing: -0.2 },
    body: { fontSize: FONT_SIZE.base, lineHeight: 24, fontWeight: '400', letterSpacing: 0 },
    callout: { fontSize: FONT_SIZE.md, lineHeight: 20, fontWeight: '400', letterSpacing: 0 },
    caption: { fontSize: FONT_SIZE.xs, lineHeight: 16, fontWeight: '400', letterSpacing: 0.1 },
    label: { fontSize: FONT_SIZE.sm, lineHeight: 18, fontWeight: '600', letterSpacing: 0 },
    metricXL: { fontSize: TAMANO_METRICA_XL, lineHeight: 52, fontWeight: '700', letterSpacing: -1, fontVariant: ['tabular-nums'] },
    metricL: { fontSize: FONT_SIZE.display, lineHeight: 40, fontWeight: '700', letterSpacing: -0.6, fontVariant: ['tabular-nums'] },
    metricM: { fontSize: FONT_SIZE.xl, lineHeight: 28, fontWeight: '700', letterSpacing: -0.3, fontVariant: ['tabular-nums'] },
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
    /** Spec 216: ancho máximo de la app (App, barra de pestañas y Live Mode). */
    anchoMaxApp: 540,
    /** Spec 290: alto de la gráfica de línea del peso en Físico. */
    graficaAlto: 160, // Spec 312 (CA-8g): al menos 160 de alto
    /** Spec 290: casilla y miniaturas de la tira de fotos de Físico. */
    miniaturaFoto: { ancho: 86, alto: 114 },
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

// Spec 252: paleta «Grafito y salvia claro», mismas claves que `colors` (contrastes medidos en la spec).
export const PALETA_CLARA = {
  canvas: '#F4F3EF',
  surface: '#FFFFFF',
  surfaceElevated: '#FAF9F6',
  surfaceInteractive: '#E9E7E2',
  borderSubtle: '#ECEAE5',
  borderDefault: '#DEDBD5',
  borderStrong: '#C9C5BD',
  borderFocus: '#1A1917',
  borderControl: '#7D7972',
  textPrimary: '#1A1917',
  textSecondary: '#4F4C47',
  textMuted: '#5F5C56',
  textInverse: '#FFFFFF',
  accentWhite: '#1A1917',
  accentDisabled: '#E9E7E2',
  danger: '#A8362B',
  dangerBg: '#FBE8E5',
  accent: '#4C6B49',
  onAccent: '#FFFFFF',
  accentPressed: '#3F5A3D',
  accentSubtle: '#E1EBDF',
  trackProgress: '#E9E7E2',
  scrim: 'rgba(0,0,0,0.4)',
  dato: {
    calorias: '#1A1917',
    proteina: '#7D6A3E',
    carbohidratos: '#4A6A6F',
    grasa: '#8C5A47',
    agua: '#44697E',
  },
  grupoMuscular: {
    Pecho: '#8C5A47',
    Espalda: '#44697E',
    Pierna: '#6B6A3F',
    Hombro: '#7D6A3E',
    Brazo: '#6E6255',
    Core: '#4A6A6F',
    Otro: '#5F5C56',
  },
  badgeBg: '#1A1917',
  badgeText: '#FFFFFF',
  escalaComprension: {
    Bien: { bg: '#1A1917', border: '#1A1917', text: '#FFFFFF' },
    'Más o menos': { bg: '#D9D6CF', border: '#C9C5BD', text: '#1A1917' },
    'No tanto': { bg: '#ECEAE5', border: '#DEDBD5', text: '#4F4C47' },
    Nada: { bg: '#F6F5F2', border: '#DEDBD5', text: '#5F5C56' },
  },
  heatmap: {
    level0: { bg: '#FFFFFF', border: '#7D7972', text: '#5F5C56' },
    level1: { bg: '#DAD7D1', border: '#7D7972', text: '#3A3834' },
    level2: { bg: '#B3AEA5', border: '#7D7972', text: '#1A1917' },
    level3: { bg: '#6E6A63', border: '#4F4C47', text: '#FFFFFF' },
    level4: { bg: '#1A1917', border: '#1A1917', text: '#FFFFFF' },
    bordeActividad: '#4F4C47',
  },
  maqueta: MAQUETA_CLARA,
};

let temaActual = 'oscuro';

/** Spec 252: tema activo ('oscuro' o 'claro'). */
export const temaActivo = () => temaActual;

/**
 * Spec 252 (CA-4): aplica el tema mutando el mismo objeto `colors` (los `const C = TOKENS.colors`
 * siguen valiendo) y recalcula los alias de `typography`. Debe llamarse antes de cargar `App`.
 */
export const aplicarTema = (tema) => {
  if (tema !== 'claro') return temaActual;
  Object.keys(PALETA_CLARA).forEach((clave) => {
    const valor = PALETA_CLARA[clave];
    C[clave] = typeof valor === 'object' ? JSON.parse(JSON.stringify(valor)) : valor;
  });
  Object.assign(T, {
    hero: { ...T.hero, color: C.textPrimary },
    title: { ...T.title, color: C.textPrimary },
    subtitle: { ...T.subtitle, color: C.textSecondary },
    labelCategory: { ...T.labelCategory, color: C.textSecondary },
    metricValue: { ...T.metricValue, color: C.textPrimary },
    metricLabel: { ...T.metricLabel, color: C.textSecondary },
  });
  temaActual = 'claro';
  return temaActual;
};
