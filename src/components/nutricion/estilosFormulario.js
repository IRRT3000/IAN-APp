/**
 * Estilos compartidos por los formularios de Nutrición (Spec 028).
 */
import { StyleSheet } from 'react-native';
import { TOKENS } from '../../theme/tokens';

export const estilosFormulario = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: TOKENS.colors.scrim,
    justifyContent: 'center',
    padding: TOKENS.spacing.md,
  },
  keyboardContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  tarjetaModal: {
    backgroundColor: TOKENS.colors.surface,
    borderColor: TOKENS.colors.borderDefault,
    borderWidth: 1,
    borderRadius: TOKENS.radii.lg,
    flexShrink: 1,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: TOKENS.spacing.md,
    paddingVertical: TOKENS.spacing.md,
  },
  scrollArea: {
    flexShrink: 1,
  },
  scrollContent: {
    paddingVertical: TOKENS.spacing.xs,
  },
  cabecera: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: TOKENS.spacing.sm,
  },
  tituloCabecera: {
    ...TOKENS.typography.title,
    fontSize: TOKENS.fontSize.base,
  },
  botonCerrar: {
    width: TOKENS.touchTarget.minSize,
    height: TOKENS.touchTarget.minSize,
    borderRadius: TOKENS.touchTarget.minSize / 2,
    backgroundColor: TOKENS.colors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
  },
  etiquetaCampo: {
    ...TOKENS.typography.labelCategory,
    fontSize: TOKENS.fontSize.xs,
    marginBottom: 6,
  },
  inputSimple: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderColor: TOKENS.colors.borderControl,
    borderWidth: 1,
    borderRadius: TOKENS.radii.md,
    color: TOKENS.colors.textPrimary,
    paddingHorizontal: TOKENS.spacing.sm + 4,
    minHeight: TOKENS.touchTarget.minSize,
    fontSize: TOKENS.fontSize.md,
    marginBottom: TOKENS.spacing.md,
  },
  // Spec 073
  filaAgua: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginBottom: TOKENS.spacing.md },
  // Spec 071
  selectorMomento: { marginBottom: TOKENS.spacing.md },
  gridMacros: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  // Spec 299: cada macro es un campo con raya inferior, en dos columnas.
  cajaMacro: {
    width: '48%',
    borderBottomWidth: TOKENS.borders.widthFocus,
    borderBottomColor: TOKENS.colors.borderControl,
    paddingVertical: TOKENS.spacing.sm,
    marginBottom: TOKENS.spacing.sm,
  },
  etiquetaMacroInput: {
    ...TOKENS.typography.labelCategory,
    fontSize: TOKENS.fontSize.xs,
    marginBottom: 4,
  },
  inputMacro: {
    ...TOKENS.typography.metricValue,
    fontSize: TOKENS.fontSize.lg,
    color: TOKENS.colors.textPrimary,
    padding: 0,
    // Spec 306 (CA-4): el campo de macros mide al menos un objetivo táctil.
    minHeight: TOKENS.touchTarget.minSize,
  },
  textoAyuda: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    marginBottom: TOKENS.spacing.sm,
  },
  // Spec 299: el error como texto danger con su icono, sin caja.
  bloqueError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.xs,
    marginBottom: TOKENS.spacing.sm,
  },
  textoError: {
    color: TOKENS.colors.danger,
    fontSize: TOKENS.fontSize.xs,
    flex: 1,
  },
  footerAcciones: {
    flexDirection: 'row',
    paddingTop: TOKENS.spacing.sm,
    marginTop: TOKENS.spacing.xs,
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.borderDefault,
  },
  botonSecundario: {
    flex: 1,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderColor: TOKENS.colors.borderDefault,
    borderWidth: 1,
    borderRadius: TOKENS.radii.md,
    minHeight: TOKENS.touchTarget.minSize,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
  },
  textoBotonSecundario: {
    color: TOKENS.colors.textPrimary,
    fontWeight: '600',
    fontSize: TOKENS.fontSize.md,
  },
  botonPrimario: {
    flex: 1,
    backgroundColor: TOKENS.colors.accent, // Spec 074: la acción principal es salvia
    borderRadius: TOKENS.radii.md,
    minHeight: TOKENS.touchTarget.minSize,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    marginLeft: 6,
  },
  // Spec 054: deshabilitado como en base/Boton (fondo accentDisabled y texto textMuted, sin opacidad).
  botonDeshabilitado: {
    backgroundColor: TOKENS.colors.accentDisabled,
    borderColor: TOKENS.colors.accentDisabled,
  },
  textoDeshabilitado: {
    color: TOKENS.colors.textMuted,
  },
  textoBotonPrimario: {
    color: TOKENS.colors.textInverse,
    fontWeight: '700',
    fontSize: TOKENS.fontSize.md,
  },
  enlace: {
    minHeight: TOKENS.touchTarget.minSize,
    justifyContent: 'center',
    alignSelf: 'flex-start',
    marginBottom: TOKENS.spacing.sm,
  },
  textoEnlace: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.sm,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});
