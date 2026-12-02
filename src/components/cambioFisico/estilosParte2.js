/**
 * Estilos del componente.
 * Extraído sin cambios de CambioFisicoView.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 */
import { TOKENS } from '../../theme/tokens';

/** Parte 2 de 3 de los estilos (mismo orden que el original). */
export const estilosParte2 = {
  chipContexto: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.xs,
    paddingHorizontal: TOKENS.spacing.sm,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderSubtle,
  },

  textoChipContexto: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '600',
  },

  circuloVeredicto: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.sm,
    paddingHorizontal: TOKENS.spacing.ms,
    paddingVertical: TOKENS.spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
  },

  etiquetaVeredicto: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  valorVeredicto: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.base,
    fontWeight: '700',
  },

  escalaVeredicto: {
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '600',
    color: TOKENS.colors.textSecondary,
  },

  tiraFotosRegistro: {
    marginVertical: TOKENS.spacing.ms,
  },

  miniaturaTarjeta: {
    width: 60,
    height: 60,
    borderRadius: TOKENS.radii.xs,
    marginRight: TOKENS.spacing.sm,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
  },

  bloqueResumenSimple: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.sm,
    padding: TOKENS.spacing.ms,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderSubtle,
  },

  etiquetaBloque: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 4,
  },

  textoResumenSimple: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xs,
    lineHeight: 16,
  },

  bloqueBalanceDia: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.sm,
    padding: TOKENS.spacing.ms,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderSubtle,
  },

  filaTituloBalance: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },

  etiquetaBalanceDia: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  textoBalanceDia: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xs,
    lineHeight: 16,
  },

  filaPuntosClave: {
    marginBottom: 8,
  },

  chipPuntoClave: {
    marginBottom: TOKENS.spacing.xs,
  },

  textoPuntoClave: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    lineHeight: 15,
  },

  bloqueComparacionResultado: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.sm,
    padding: TOKENS.spacing.ms,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
  },

  tituloComparacionResultado: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 4,
  },

  textoEvolucion: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    lineHeight: 15,
    marginBottom: 4,
  },

  itemRecomendacion: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xs,
    lineHeight: 14,
  },

  filaAccionesTarjeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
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
    borderWidth: 1,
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
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.xs,
    paddingHorizontal: 8,
    paddingVertical: 4,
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
