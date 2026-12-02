/**
 * Estilos del componente.
 * Extraído sin cambios de OnboardingBienvenidaModal.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 */
import { TOKENS } from '../../theme/tokens';

/** Parte 1 de 3 de los estilos (mismo orden que el original). */
export const estilosParte1 = {
  modalCanvas: {
    flex: 1,
    backgroundColor: TOKENS.colors.canvas,
  },

  fullSceneContainer: {
    flex: 1,
    backgroundColor: TOKENS.colors.canvas,
  },

  // ==========================================================================
  // ESCENA 0: HERO DE BIENVENIDA
  // ==========================================================================
  heroScrollContent: {
    paddingHorizontal: TOKENS.spacing.lg,
  },

  heroEmblemWrapper: {
    width: 112,
    height: 112,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: TOKENS.spacing.md,
    marginBottom: 20,
  },

  heroRingOuter: {
    position: 'absolute',
    width: 108,
    height: 108,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    backgroundColor: 'transparent', // Spec 044: antes rgba(255,255,255,0.02), prácticamente invisible
  },

  heroRingMiddle: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    backgroundColor: TOKENS.colors.surface,
  },

  heroRingInner: {
    width: 54,
    height: 54,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: TOKENS.colors.accentWhite,
    backgroundColor: TOKENS.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },

  badgeWrapCenter: {
    alignItems: 'center',
    marginBottom: TOKENS.spacing.md,
  },

  whitePillBadge: {
    backgroundColor: TOKENS.colors.badgeBg,
    paddingHorizontal: 12,
    paddingVertical: TOKENS.spacing.xs,
    borderRadius: TOKENS.radii.pill,
  },

  whitePillBadgeText: {
    color: TOKENS.colors.badgeText,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 1.3,
  },

  heroTitleBlock: {
    alignItems: 'center',
    marginBottom: 28,
  },

  heroMainTitle: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xxl,
    fontWeight: '700',
    letterSpacing: -0.6,
    textAlign: 'center',
    marginBottom: TOKENS.spacing.ms,
  },

  heroMainSubtitle: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.md,
    lineHeight: 21,
    textAlign: 'center',
    paddingHorizontal: TOKENS.spacing.sm,
  },

  heroPilaresList: {
    gap: 12,
  },

  heroPilarCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.surface,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    borderRadius: TOKENS.radii.md,
    padding: 16,
    gap: TOKENS.spacing.md,
  },

  heroPilarIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },

  heroPilarTextCol: {
    flex: 1,
  },

  heroPilarTitle: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.md,
    fontWeight: '700',
    marginBottom: TOKENS.spacing.xs,
  },

  heroPilarSub: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    lineHeight: 18,
  },

  // ==========================================================================
  // CABECERA DEL WIZARD (PASOS 1 A 4)
  // ==========================================================================
  wizardHeader: {
    paddingHorizontal: 20,
    paddingBottom: TOKENS.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: TOKENS.colors.borderSubtle,
    backgroundColor: TOKENS.colors.canvas,
  },

  wizardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: TOKENS.spacing.md,
  },

  headerIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: TOKENS.colors.surface,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerIconSpacer: {
    width: 44,
    height: 44,
  },

  // Spec 050: enlace «Saltar» a la derecha de la cabecera (solo en el alta)
  headerSkipBtn: {
    minWidth: 44,
    height: 44,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },

  headerSkipText: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.md,
    fontWeight: '600',
  },

  wizardStepCounterBox: {
    alignItems: 'center',
  },

  wizardStepCategory: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 2,
  },

  wizardStepCounterText: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.sm,
    fontWeight: '700',
    letterSpacing: 1.4,
    fontVariant: ['tabular-nums'],
  },

  progressSegmentsRow: {
    flexDirection: 'row',
    gap: 8,
  },

  progressSegment: {
    flex: 1,
    height: 4,
    borderRadius: 999,
  },

  // ==========================================================================
  // CUERPO DE PASOS DEL WIZARD
  // ==========================================================================
  wizardScrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 32,
  },

  stepBlocksContainer: {
    gap: 20,
  },

  stepBlock: {
    gap: TOKENS.spacing.ms,
  },

  stepKicker: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0,
  },

  stepTitle: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xl,
    fontWeight: '700',
    letterSpacing: -0.5,
  },

  stepSubtitle: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.sm,
    lineHeight: 19.5,
    marginBottom: 4,
  },

  fieldLabel: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0,
  },

  fieldSubtleHint: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },

  sectionHeaderSpread: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  // PASO 1: Input Nombre + Sexo + Fecha
  inputSectionCard: {
    backgroundColor: TOKENS.colors.surface,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.md,
    gap: TOKENS.spacing.ms,
  },

  inputHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  charCountText: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },

  textInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.canvas,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderControl,
    borderRadius: 12,
    paddingHorizontal: TOKENS.spacing.md,
    minHeight: 50,
    gap: TOKENS.spacing.ms,
  },

  textInputWrapperFocused: {
    borderColor: TOKENS.colors.borderFocus,
  },

  textInputField: {
    flex: 1,
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.base,
    fontWeight: '600',
    paddingVertical: TOKENS.spacing.ms,
  },

  clearInputBtn: {
    padding: 4,
  },

  sexCardsRow: {
    flexDirection: 'row',
    gap: 12,
  },

  sexCardFlex: {
    flex: 1,
  },

  sexCard: {
    backgroundColor: TOKENS.colors.surface,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.md,
    minHeight: 108,
    justifyContent: 'space-between',
  },

  sexCardActive: {
    backgroundColor: TOKENS.colors.accentWhite,
    borderColor: TOKENS.colors.accentWhite,
  },

  sexCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: TOKENS.spacing.ms,
  },

  sexCardIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },

  sexCardIconCircleActive: {
    backgroundColor: TOKENS.colors.canvas,
    borderColor: TOKENS.colors.canvas,
  },

  sexCardTitle: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.base,
    fontWeight: '700',
    marginBottom: 2,
  },

  sexCardTitleActive: {
    color: TOKENS.colors.textInverse,
  },

  sexCardMeta: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '400',
  },

  sexCardMetaActive: {
    color: TOKENS.colors.textInverse,
    fontWeight: '600',
  },

  bioCalibrationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.surface,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    borderRadius: 12,
    padding: 12,
    gap: TOKENS.spacing.ms,
  },

  bioCalibrationTextCol: {
    flex: 1,
  },

  bioCalibrationTag: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.9,
    marginBottom: 2,
  },

  bioCalibrationDesc: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    lineHeight: 16.5,
  },

  dateSpinnersGrid: {
    flexDirection: 'row',
    gap: TOKENS.spacing.ms,
  },

  dateSpinnerColumn: {
    flex: 1,
    backgroundColor: TOKENS.colors.surface,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.ms,
    // Spec 054: 'stretch' para que el Pressable de BotonInteractivo ocupe la columna;
    // con 'center' se encogía al ancho del icono (~20 dp) y el 100 % del botón no servía.
    alignItems: 'stretch',
    gap: 8,
  },

  spinnerColLabel: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 1.1,
    textAlign: 'center',
  },
};
