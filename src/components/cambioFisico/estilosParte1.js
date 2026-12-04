/**
 * Estilos del componente.
 * Extraído sin cambios de CambioFisicoView.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 */
import { TOKENS } from '../../theme/tokens';

/** Parte 1 de 3 de los estilos (mismo orden que el original). */
export const estilosParte1 = {

  contenedor: {
    flex: 1,
    backgroundColor: TOKENS.colors.canvas,
  },

  textoContadorFotos: {
    ...TOKENS.typography.caption,
    fontWeight: '600',
    color: TOKENS.colors.textSecondary,
    marginBottom: TOKENS.spacing.sm,
  },

  // Spec 054: deshabilitado como en base/Boton (fondo accentDisabled y texto textMuted, sin opacidad).
  botonDeshabilitado: {
    backgroundColor: TOKENS.colors.accentDisabled,
    borderColor: TOKENS.colors.accentDisabled,
  },
  textoDeshabilitado: {
    color: TOKENS.colors.textMuted,
  },

  textoAvisoLimite: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    marginTop: TOKENS.spacing.sm,
  },

  contenedorPreviaFotos: {
    marginTop: TOKENS.spacing.ms,
  },

  scrollMiniaturas: {
    marginBottom: TOKENS.spacing.ms,
  },

  contenedorMiniaturaPrevia: {
    position: 'relative',
    marginRight: TOKENS.spacing.sm,
  },

  // 68 px: el mínimo táctil más un hueco grande.
  imagenMiniaturaPrevia: {
    width: TOKENS.touchTarget.minSize + TOKENS.spacing.lg,
    height: TOKENS.touchTarget.minSize + TOKENS.spacing.lg,
    borderRadius: TOKENS.radii.sm,
    borderWidth: TOKENS.borders.width,
    borderColor: TOKENS.colors.borderStrong,
  },

  badgeIndiceFoto: {
    position: 'absolute',
    bottom: TOKENS.spacing.xs,
    left: TOKENS.spacing.xs,
    backgroundColor: TOKENS.colors.scrim,
    borderRadius: TOKENS.radii.xs,
    paddingHorizontal: TOKENS.spacing.xs,
  },

  textoBadgeIndice: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
  },

  botonQuitarFoto: {
    position: 'absolute',
    top: TOKENS.spacing.xs,
    right: TOKENS.spacing.xs,
    width: TOKENS.spacing.lg,
    height: TOKENS.spacing.lg,
    borderRadius: TOKENS.radii.md,
    backgroundColor: TOKENS.colors.scrim,
    alignItems: 'center',
    justifyContent: 'center',
  },

  filaAccionesPreAnalisis: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  botonContinuarBascula: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: TOKENS.colors.accentWhite,
    borderRadius: TOKENS.radii.sm,
    paddingVertical: TOKENS.spacing.ms,
    marginRight: TOKENS.spacing.sm,
  },

  iconoContinuarBascula: { marginRight: TOKENS.spacing.sm },

  textoBotonContinuarBascula: {
    color: TOKENS.colors.textInverse,
    fontSize: TOKENS.fontSize.sm,
    fontWeight: '700',
  },

  botonLimpiarSeleccion: {
    paddingVertical: TOKENS.spacing.ms,
    paddingHorizontal: TOKENS.spacing.ms,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.sm,
    borderWidth: TOKENS.borders.width,
    borderColor: TOKENS.colors.borderDefault,
  },

  textoLimpiarSeleccion: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '600',
  },

  contenedorCarga: {
    alignItems: 'center',
    paddingVertical: TOKENS.spacing.md,
  },

  esqueletoCarga: {
    alignSelf: 'stretch',
    marginTop: TOKENS.spacing.ms,
  },

  textoCarga: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.sm,
    fontWeight: '700',
    marginTop: TOKENS.spacing.sm,
  },

  subtextoCarga: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    marginTop: TOKENS.spacing.xs,
  },

  textoError: {
    color: TOKENS.colors.danger,
    fontSize: TOKENS.fontSize.xs,
    marginTop: TOKENS.spacing.sm,
  },
};
