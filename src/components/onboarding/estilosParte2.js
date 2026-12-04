/**
 * Estilos del componente.
 * Extraído sin cambios de OnboardingBienvenidaModal.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 */
import { StyleSheet } from 'react-native';
import { TOKENS } from '../../theme/tokens';

/** Parte 2 de 3 de los estilos (mismo orden que el original). */
export const estilosParte2 = {
  // Spec 054: al menos 44 dp de ancho (touchTarget.minSize) y radio de la escala.
  spinnerTouchBtn: {
    width: '100%',
    minWidth: TOKENS.touchTarget.minSize,
    alignSelf: 'stretch',
    minHeight: TOKENS.touchTarget.minSize,
    borderRadius: TOKENS.radii.md,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Spec 306 (CA-5): el campo y la línea del mes en las tres columnas, para que − y + queden a la misma altura.
  spinnerValueBox: {
    minHeight: TOKENS.touchTarget.minSize + TOKENS.typography.caption.lineHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  spinnerValueText: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xl,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },

  spinnerSubNumber: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    lineHeight: TOKENS.typography.caption.lineHeight,
    minHeight: TOKENS.typography.caption.lineHeight,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },

  liveAgePanel: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: TOKENS.spacing.md,
  },

  liveAgeLeft: {
    flex: 1,
    paddingRight: TOKENS.spacing.ms,
  },

  liveAgeLabel: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 2,
  },

  liveAgeSub: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
  },

  liveAgeBadge: {
    backgroundColor: TOKENS.colors.accentWhite,
    paddingHorizontal: TOKENS.spacing.md,
    paddingVertical: 8,
    borderRadius: 10,
  },

  liveAgeValueText: {
    color: TOKENS.colors.textInverse,
    fontSize: TOKENS.fontSize.md,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },

  // PASO 2: Antropometría
  instrumentCard: {
    paddingHorizontal: 0,
    paddingBottom: TOKENS.spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: TOKENS.colors.borderSubtle,
    gap: TOKENS.spacing.md,
  },

  instrumentTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  // Spec 113 (CA-1): la etiqueta cede ancho (y parte su texto) antes de que el campo y la unidad se salgan.
  instrumentTopRowIzquierda: { flexShrink: 1 },

  instrumentRangeHint: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    marginTop: 2,
  },

  instrumentReadoutRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: TOKENS.spacing.xs,
  },

  instrumentBigValue: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xxl,
    fontWeight: '700',
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
  },

  instrumentUnitText: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 1,
  },

  steppersRow: {
    flexDirection: 'row',
    gap: 8,
  },

  stepperBtnFlex: {
    flex: 1,
  },

  stepperPillBtn: {
    minHeight: 46,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },

  stepperPillBtnCompact: {
    minHeight: 46,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Spec 300: estilos propios del día elegido (antes reusaba los de objetivo), mismos valores.
  stepperPillBtnActive: {
    backgroundColor: TOKENS.colors.accentWhite,
    borderColor: TOKENS.colors.accentWhite,
  },

  stepperPillBtnText: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.md,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },

  stepperPillBtnTextActive: {
    color: TOKENS.colors.textInverse,
  },

  stepperPillBtnTextCompact: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },

  anthropometryLiveCard: {
    padding: 16,
    gap: TOKENS.spacing.md,
  },

  anthroMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  anthroMetricCol: {
    flex: 1,
    alignItems: 'center',
  },

  anthroDivider: {
    width: 1,
    height: 30,
    backgroundColor: TOKENS.colors.borderStrong,
  },

  anthroMetricLabel: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 4,
  },

  anthroMetricVal: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.lg,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },

  imcBarTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: TOKENS.colors.canvas,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    overflow: 'hidden',
  },

  imcBarFill: {
    height: '100%',
    backgroundColor: TOKENS.colors.accentWhite,
    borderRadius: 999,
  },

  imcFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  // Spec 112 (I9): línea neutra, sin color de alarma.
  imcClassificationText: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '400',
    flexShrink: 1,
  },

  // PASO 3: Antigüedad Entrenando (Fecha Exacta de Inicio)
  startedTodayButton: {
    minHeight: 50,
    borderRadius: 12,
    backgroundColor: TOKENS.colors.surface,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    gap: TOKENS.spacing.ms,
  },

  startedTodayButtonActive: {
    backgroundColor: TOKENS.colors.accentWhite,
    borderColor: TOKENS.colors.accentWhite,
  },

  startedTodayButtonText: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.md,
    fontWeight: '700',
    letterSpacing: -0.1,
  },

  startedTodayButtonTextActive: {
    color: TOKENS.colors.textInverse,
  },

  timelineLiveCard: {
    padding: 16,
    gap: 8,
  },

  timelineHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },

  timelineKickerLabel: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 1.1,
  },

  timelineBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.accentWhite,
    paddingHorizontal: TOKENS.spacing.ms,
    paddingVertical: TOKENS.spacing.xs,
    borderRadius: 999,
    gap: TOKENS.spacing.sm,
  },

  timelineBadgePillText: {
    color: TOKENS.colors.textInverse,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.7,
    fontVariant: ['tabular-nums'],
  },

  timelineHeroDuration: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xl,
    fontWeight: '700',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },

  timelineCalibrationDivider: {
    height: 1,
    backgroundColor: TOKENS.colors.borderDefault,
    marginVertical: 4,
  },

  timelineLevelTitle: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.8,
  },

  timelineLevelDesc: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    lineHeight: 18,
  },

  // PASO 4: Objetivo Físico
  objectivesStack: {
    gap: TOKENS.spacing.ms,
  },

  // Spec 303 (CA-3): chip de la Spec 302 (fondo tenue sin elegir, blanco elegido), sin raya izquierda.
  objectiveCard: {
    borderWidth: 0,
    backgroundColor: TOKENS.colors.surfaceInteractive,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.md,
    minHeight: TOKENS.touchTarget.minSize,
    gap: 8,
  },

  objectiveCardActive: {
    backgroundColor: TOKENS.colors.accentWhite,
  },

  objectiveTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  // Spec 112: «Perder grasa y ganar músculo» se parte en dos líneas antes de tocar el radio.
  objectiveTitleGroup: {
    flex: 1,
    minWidth: 0,
    marginRight: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  objectiveTitleTextBox: {
    flexShrink: 1,
  },

  objectiveIconBox: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },

  objectiveIconBoxActive: {},

  objectiveTitleText: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.lg,
    fontWeight: '700',
  },

  objectiveTitleTextActive: {
    color: TOKENS.colors.textInverse,
    fontWeight: '700',
  },

  objectiveRadioOuter: {
    flexShrink: 0,
    width: 24,
    height: 24,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: TOKENS.colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },

  objectiveRadioOuterActive: {
    borderColor: TOKENS.colors.textInverse,
  },

  objectiveSubText: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    lineHeight: 18,
  },

  objectiveSubTextActive: {
    color: TOKENS.colors.textInverse,
    fontWeight: '400',
  },

  geminiCalibrationBox: {
    borderLeftWidth: TOKENS.borders.widthFocus,
    borderLeftColor: TOKENS.colors.borderStrong,
    padding: TOKENS.spacing.md,
    gap: TOKENS.spacing.sm,
  },
};
