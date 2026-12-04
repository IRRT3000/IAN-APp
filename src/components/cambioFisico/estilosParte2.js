/**
 * Estilos del componente.
 * Extraído sin cambios de CambioFisicoView.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 */
import { TOKENS } from '../../theme/tokens';

/** Parte 2 de 3 de los estilos (mismo orden que el original). */
export const estilosParte2 = {
  // Spec 290 (CA-7): detalle del chequeo sin cajas ni fondos de bloque.
  tiraFotosRegistro: {
    marginVertical: TOKENS.spacing.ms,
  },

  // 60 px: hueco grande más el mediano.
  miniaturaTarjeta: {
    width: TOKENS.spacing.xxl + TOKENS.spacing.ms,
    height: TOKENS.spacing.xxl + TOKENS.spacing.ms,
    borderRadius: TOKENS.radii.xs,
    marginRight: TOKENS.spacing.sm,
    borderWidth: TOKENS.borders.width,
    borderColor: TOKENS.colors.borderDefault,
  },

  bloqueResumenSimple: {
    marginBottom: TOKENS.spacing.ms,
  },

  etiquetaBloque: {
    ...TOKENS.typography.label,
    color: TOKENS.colors.textMuted,
    marginBottom: TOKENS.spacing.xs,
  },

  textoResumenSimple: {
    ...TOKENS.typography.callout,
    color: TOKENS.colors.textPrimary,
  },

  bloqueBalanceDia: {
    marginBottom: TOKENS.spacing.ms,
  },

  filaTituloBalance: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: TOKENS.spacing.xs,
  },

  iconoDetalle: { marginRight: TOKENS.spacing.sm },

  etiquetaBalanceDia: {
    ...TOKENS.typography.label,
    color: TOKENS.colors.textSecondary,
  },

  textoBalanceDia: {
    ...TOKENS.typography.callout,
    color: TOKENS.colors.textPrimary,
  },

  filaPuntosClave: {
    marginBottom: TOKENS.spacing.ms,
  },

  chipPuntoClave: {
    marginBottom: TOKENS.spacing.xs,
  },

  textoPuntoClave: {
    ...TOKENS.typography.callout,
    color: TOKENS.colors.textSecondary,
  },

  bloqueComparacionResultado: {
    borderLeftWidth: TOKENS.borders.widthFocus,
    borderLeftColor: TOKENS.colors.borderStrong,
    paddingLeft: TOKENS.spacing.md,
    marginBottom: TOKENS.spacing.ms,
  },

  tituloComparacionResultado: {
    ...TOKENS.typography.label,
    color: TOKENS.colors.textPrimary,
    marginBottom: TOKENS.spacing.xs,
  },

  textoEvolucion: {
    ...TOKENS.typography.callout,
    color: TOKENS.colors.textSecondary,
    marginBottom: TOKENS.spacing.xs,
  },

  itemRecomendacion: {
    ...TOKENS.typography.callout,
    color: TOKENS.colors.textPrimary,
  },

  filaAccionesTarjeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: TOKENS.spacing.sm,
  },

  // Spec 115: el botón de IA sin clave puede encogerse junto a «Borrar».
  botonIAComparar: { flex: 1, minWidth: 0, marginRight: TOKENS.spacing.sm },

  botonComparar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.xs,
    paddingHorizontal: TOKENS.spacing.ms,
    paddingVertical: TOKENS.spacing.sm,
    borderWidth: TOKENS.borders.width,
    borderColor: TOKENS.colors.borderDefault,
  },

  filaComparando: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  textoBotonComparar: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '600',
  },

  insigniaPrimerRegistro: {
    paddingVertical: TOKENS.spacing.xs,
  },

  textoPrimerRegistro: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '600',
  },

  fondoModal: {
    flex: 1,
    backgroundColor: TOKENS.colors.scrim,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },

  contenedorModal: {
    width: '100%',
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    // Spec 307 (CA-1): tope relativo a la pantalla para que el ScrollView encoja y los botones se vean.
    maxHeight: '92%',
  },

  // Spec 307 (CA-1): solo el contenido se desplaza; encoge si no cabe y no deja hueco debajo.
  scrollModalBascula: {
    flexShrink: 1,
  },

  // Spec 307 (CA-1): sin clave de IA, aclara que las fotos van con su análisis.
  notaFotosSinIA: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    marginTop: TOKENS.spacing.sm,
    textAlign: 'center',
  },

  tituloModal: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.base,
    fontWeight: '700',
    marginBottom: 2,
  },

  subtituloModal: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    marginBottom: 16,
  },

  contenedorBasculaExterior: {
    alignItems: 'center',
    marginBottom: 16,
  },

  anilloBasculaExterno: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: 2,
    borderColor: TOKENS.colors.borderStrong,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },

  circuloCentralBascula: {
    alignItems: 'center',
  },

  etiquetaInteriorBascula: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.8,
  },

  filaValorPesoCircular: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },

  valorPesoCircular: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xxl,
    fontWeight: '700',
    letterSpacing: -0.5,
  },

  unidadPesoCircular: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.md,
    fontWeight: '700',
    marginLeft: 2,
  },

  textoDiferenciaBascula: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '600',
    // Spec 307 (CA-1): dentro del anillo de 140 de ancho, centrado y hasta 2 líneas.
    maxWidth: 140 - TOKENS.spacing.xl,
    textAlign: 'center',
  },

  filaBotonesPeso: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },

  botonPasoPeso: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    paddingHorizontal: TOKENS.spacing.ms,
    paddingVertical: 8,
    minWidth: 44,
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: TOKENS.radii.xs,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
  },

  textoBotonPasoPeso: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
  },

  bloqueSelectorHora: {
    marginBottom: 16,
  },

  etiquetaSeccionModal: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 8,
  },

  filaReloj12h: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.md,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    marginBottom: TOKENS.spacing.ms,
  },

  columnaControlTiempo: {
    alignItems: 'center',
    paddingHorizontal: 12,
  },

  botonFlechaTiempo: {
    minWidth: 44,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    padding: TOKENS.spacing.sm,
  },

  textoFlechaTiempo: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
  },

  valorTiempoDigital: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xl,
    fontWeight: '700',
    marginVertical: 2,
  },

  dosPuntosReloj: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xl,
    fontWeight: '700',
    paddingBottom: 4,
  },
};
