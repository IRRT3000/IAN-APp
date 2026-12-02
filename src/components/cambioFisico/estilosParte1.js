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

  contenidoLista: {
    paddingBottom: TOKENS.layout.bottomBarClearance + TOKENS.spacing.xl, // Spec 038: hueco para la barra de pestañas anclada
  },

  subvalorBio: {
    ...TOKENS.typography.caption,
    color: TOKENS.colors.textSecondary,
    marginTop: TOKENS.spacing.xs,
  },

  etiquetaObjetivo: {
    ...TOKENS.typography.label,
    color: TOKENS.colors.textMuted,
    marginBottom: TOKENS.spacing.sm,
  },

  filaObjetivos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: TOKENS.spacing.sm,
  },

  // Spec 126 (RF-2): con letra grande y 320 px el chip no sobresale de la fila.
  chipObjetivo: { maxWidth: '100%' },

  filaTituloCaptura: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },

  insigniaContadorFotos: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.xs,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },

  textoContadorFotos: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '600',
  },

  filaBotonesCaptura: {
    flexDirection: 'row',
    gap: TOKENS.spacing.sm,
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
    marginTop: 6,
  },

  contenedorPreviaFotos: {
    marginTop: 12,
  },

  scrollMiniaturas: {
    marginBottom: 10,
  },

  contenedorMiniaturaPrevia: {
    position: 'relative',
    marginRight: 8,
  },

  imagenMiniaturaPrevia: {
    width: 68,
    height: 68,
    borderRadius: TOKENS.radii.sm,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
  },

  badgeIndiceFoto: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    backgroundColor: TOKENS.colors.scrim,
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },

  textoBadgeIndice: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
  },

  botonQuitarFoto: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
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
    paddingVertical: 12,
    marginRight: 8,
  },

  textoBotonContinuarBascula: {
    color: TOKENS.colors.textInverse,
    fontSize: TOKENS.fontSize.sm,
    fontWeight: '700',
  },

  botonLimpiarSeleccion: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.sm,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
  },

  textoLimpiarSeleccion: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '600',
  },

  contenedorCarga: {
    alignItems: 'center',
    paddingVertical: 16,
  },

  esqueletoCarga: {
    alignSelf: 'stretch',
    marginTop: 12,
  },

  textoCarga: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.sm,
    fontWeight: '700',
    marginTop: 8,
  },

  subtextoCarga: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    marginTop: 4,
  },

  textoError: {
    color: TOKENS.colors.danger,
    fontSize: TOKENS.fontSize.xs,
    marginTop: 6,
  },

  tarjetaRegistro: {
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.md,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
  },

  filaEncabezadoTarjeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },

  columnaFechaHora: {
    flex: 1,
  },

  fechaTarjeta: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.md,
    fontWeight: '700',
    marginBottom: 4,
  },

  filaEtiquetasContexto: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
};
