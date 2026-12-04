/**
 * Estilos del componente.
 * Extraído sin cambios de OnboardingBienvenidaModal.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 */
import { Platform } from 'react-native';
import { TOKENS } from '../../theme/tokens';

/** Parte 3 de 3 de los estilos (mismo orden que el original). */
export const estilosParte3 = {
  geminiCalibrationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  geminiCalibrationTitle: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.9,
  },

  geminiCalibrationBody: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    lineHeight: 18,
  },

  // ==========================================================================
  // ESCENA 5: CELEBRACIÓN PASAPORTE BIOMÉTRICO
  // ==========================================================================
  celebrationScrollContent: {
    paddingHorizontal: 20,
  },

  celebEmblemContainer: {
    width: 96,
    height: 96,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },

  celebOuterRing: {
    position: 'absolute',
    width: 92,
    height: 92,
    borderRadius: 9999,
    borderWidth: 1.5,
    borderColor: TOKENS.colors.accentWhite,
    backgroundColor: TOKENS.colors.surface,
  },

  celebInnerCircle: {
    width: 62,
    height: 62,
    borderRadius: 9999,
    backgroundColor: TOKENS.colors.accentWhite,
    alignItems: 'center',
    justifyContent: 'center',
  },

  celebHeaderBlock: {
    alignItems: 'center',
    gap: TOKENS.spacing.ms,
    marginBottom: TOKENS.spacing.lg,
  },

  celebMainTitle: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xl,
    fontWeight: '700',
    letterSpacing: -0.4,
    textAlign: 'center',
  },

  celebSubtitle: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.sm,
    lineHeight: 19,
    textAlign: 'center',
    paddingHorizontal: 8,
  },

  passportCard: {
    borderTopWidth: TOKENS.borders.widthFocus,
    borderBottomWidth: TOKENS.borders.widthFocus,
    borderColor: TOKENS.colors.borderStrong,
    padding: 20,
    gap: 16,
  },

  passportTopHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: TOKENS.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: TOKENS.colors.borderDefault,
  },

  passportSerialLabel: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: TOKENS.spacing.xs,
  },

  passportOwnerBlock: { flexShrink: 1, marginRight: TOKENS.spacing.sm },

  passportOwnerName: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xl,
    fontWeight: '700',
  },

  passportStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.xs,
    paddingHorizontal: TOKENS.spacing.ms,
    paddingVertical: TOKENS.spacing.xs,
  },

  passportStatusText: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 1,
  },

  passportGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: TOKENS.spacing.ms,
  },

  passportCell: {
    width: '47%',
    flexGrow: 1,
    backgroundColor: TOKENS.colors.canvas,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    borderRadius: 12,
    padding: 12,
    gap: TOKENS.spacing.xs,
  },

  passportCellLabel: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 1,
  },

  passportCellValue: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.md,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },

  passportCellSub: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    fontVariant: ['tabular-nums'],
  },

  passportFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.borderDefault,
  },

  passportFooterText: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 1.1,
  },

  // ==========================================================================
  // BARRA INFERIOR THUMB-ZONE (54DP)
  // ==========================================================================
  bottomCtaBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: TOKENS.colors.canvas,
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.borderSubtle,
    gap: TOKENS.spacing.ms,
  },

  errorBannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    // Spec 300 (CA-7): anula la caja que trae `banner` de `AvisoError`; queda solo la raya izquierda.
    backgroundColor: 'transparent',
    borderRadius: 0,
    borderWidth: 0,
    borderLeftWidth: TOKENS.borders.widthFocus,
    borderLeftColor: TOKENS.colors.danger,
    paddingHorizontal: 12,
    paddingVertical: 8,
    // Spec 108: lo pinta `AvisoError`, cuyo icono ya deja 8 a su derecha y que trae su propio margen.
    marginBottom: 0,
  },

  errorBannerText: {
    flex: 1,
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '600',
  },

  primaryCtaButton: {
    height: TOKENS.touchTarget.ctaHeight,
    borderRadius: TOKENS.radii.md,
    backgroundColor: TOKENS.colors.accent, // Spec 074: la acción principal es salvia
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: TOKENS.spacing.ms,
  },

  // Spec 050: «Saltar por ahora» (solo en el alta)
  heroSkipLink: {
    minHeight: TOKENS.touchTarget.minSize,
    alignItems: 'center',
    justifyContent: 'center',
  },

  heroSkipText: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.md,
    fontWeight: '600',
  },

  primaryCtaButtonDisabled: {
    opacity: 0.6,
  },

  primaryCtaText: {
    color: TOKENS.colors.textInverse,
    fontSize: TOKENS.fontSize.base,
    fontWeight: '700',
    letterSpacing: -0.2,
  },

  // Spec 069: preguntas de metas y resumen
  metaSaltarEnlace: {
    minHeight: TOKENS.touchTarget.minSize,
    alignItems: 'center',
    justifyContent: 'center',
  },

  metaFilaDias: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: TOKENS.spacing.sm,
  },

  metaCeldaDia: {
    flexBasis: '20%',
    flexGrow: 1,
  },

  metaNota: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.sm,
    lineHeight: 20,
  },

  metaFilaAjuste: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: TOKENS.spacing.ms,
  },

  metaColumnaValor: {
    flex: 1,
    minWidth: 0,
    gap: TOKENS.spacing.xs,
  },

  metaBotonesAjuste: {
    flexDirection: 'row',
    gap: TOKENS.spacing.sm,
  },

  metaBotonAjuste: {
    width: TOKENS.touchTarget.minSize,
  },

  // Spec 104 (RF-8): tres filas (nombre a la izquierda, gramos a la derecha); ningún nombre se parte.
  metaFilaMacros: {
    flexDirection: 'column',
    gap: TOKENS.spacing.sm,
  },

  metaCeldaMacro: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: TOKENS.spacing.sm,
  },

  metaNombreMacro: { flexShrink: 1 },

  metaValorMacro: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xl,
    lineHeight: 28,
    fontWeight: '700',
  },
  // Spec 095: campos tecleables del alta (CampoNumeroAlta).
  campoNumero: {
    alignSelf: 'stretch',
    minHeight: TOKENS.touchTarget.minSize,
    minWidth: 0,
    paddingVertical: 0,
    paddingHorizontal: TOKENS.spacing.xs,
    borderRadius: TOKENS.radii.sm,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderControl,
    backgroundColor: TOKENS.colors.canvas,
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xl,
    fontWeight: '700',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },

  // Spec 113 (RF-1): en la web RNW da size=20 al <input> (~479 px con 28 px de fuente);
  // ahí se fija un ancho acotado. El nativo no cambia.
  campoNumeroGrande: {
    alignSelf: 'auto',
    ...(Platform.OS === 'web' ? { width: 112, minWidth: 0 } : { minWidth: 96 }),
    paddingHorizontal: TOKENS.spacing.sm,
    fontSize: TOKENS.fontSize.xxl,
    fontWeight: '700',
    textAlign: 'right',
  },

  campoNumeroInvalido: {
    borderColor: TOKENS.colors.danger,
  },

  campoPesoObjetivoNota: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    lineHeight: 16,
  },
};
