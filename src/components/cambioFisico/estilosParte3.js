/**
 * Estilos del componente.
 * Extraído sin cambios de CambioFisicoView.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 */
import { StyleSheet } from 'react-native';
import { TOKENS } from '../../theme/tokens';

/** Parte 3 de 3 de los estilos (mismo orden que el original). */
export const estilosParte3 = {
  filaMomentosDia: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    // Spec 307 (CA-1): los chips saltan de línea en vez de cortarse.
    flexWrap: 'wrap',
    gap: 4,
  },

  chipMomentoModal: {
    paddingVertical: 6,
    paddingHorizontal: TOKENS.spacing.sm,
    alignItems: 'center',
    borderRadius: TOKENS.radii.xs,
    borderWidth: 1,
  },

  chipMomentoActivo: {
    backgroundColor: TOKENS.colors.accentWhite,
    borderColor: TOKENS.colors.accentWhite,
  },

  chipMomentoInactivo: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderColor: TOKENS.colors.borderDefault,
  },

  textoChipMomento: {
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
  },

  textoChipMomentoActivo: {
    color: TOKENS.colors.textInverse,
  },

  textoChipMomentoInactivo: {
    color: TOKENS.colors.textSecondary,
  },

  filaBotonesModal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  // Spec 308 (CA-4): en columna, cada botón con su alto propio (sin el flex de la fila).
  filaBotonesModalApilada: { flexDirection: 'column' },
  botonModalApilado: { flex: 0 },

  botonCancelarModal: {
    flex: 1,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: TOKENS.radii.md,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
  },

  textoCancelarModal: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.sm,
    fontWeight: '700',
  },

  // Spec 115: el botón de IA sin clave ocupa el hueco de «Analizar con Gemini».
  botonIAModal: { flex: 1.5 },

  botonConfirmarModal: {
    flex: 1.5,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: TOKENS.radii.md,
    backgroundColor: TOKENS.colors.accentWhite,
  },

  textoConfirmarModal: {
    color: TOKENS.colors.textInverse,
    fontSize: TOKENS.fontSize.sm,
    fontWeight: '700',
  },

  // Spec 290 (CA-6): tira de fotos con la casilla «Nuevas».
  tiraFotos: { gap: TOKENS.spacing.sm },
  casillaNuevas: {
    width: TOKENS.layout.miniaturaFoto.ancho,
    height: TOKENS.layout.miniaturaFoto.alto,
    borderRadius: TOKENS.radii.sm,
    backgroundColor: TOKENS.colors.surfaceInteractive,
    alignItems: 'center',
    justifyContent: 'center',
    gap: TOKENS.spacing.xs,
  },
  textoCasillaNuevas: { ...TOKENS.typography.caption, fontWeight: '600', color: TOKENS.colors.textPrimary },
  // Spec 316 (CA-1): ayuda bajo el botón «Añadir tu primera foto».
  textoAyudaFotos: { ...TOKENS.typography.caption, color: TOKENS.colors.textSecondary, marginTop: TOKENS.spacing.xs },
  celdaMiniatura: { width: TOKENS.layout.miniaturaFoto.ancho },
  miniaturaTira: {
    width: TOKENS.layout.miniaturaFoto.ancho,
    height: TOKENS.layout.miniaturaFoto.alto,
    borderRadius: TOKENS.radii.sm,
  },
  fechaMiniatura: { ...TOKENS.typography.caption, color: TOKENS.colors.textSecondary, marginTop: TOKENS.spacing.xs },

  // Spec 290 (CA-7): historial en filas, con la fecha en una columna fija a la izquierda.
  filaHistorial: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: TOKENS.spacing.ms,
    paddingVertical: TOKENS.spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: TOKENS.colors.borderDefault,
  },
  columnaDiaHistorial: { width: TOKENS.touchTarget.minSize, alignItems: 'center' },
  diaHistorial: { ...TOKENS.typography.title2, color: TOKENS.colors.textPrimary, alignSelf: 'stretch', textAlign: 'center' },
  mesHistorial: { ...TOKENS.typography.caption, color: TOKENS.colors.textSecondary, alignSelf: 'stretch', textAlign: 'center' },
  cuerpoHistorial: { flex: 1, minWidth: 0 },
  centroHistorial: { flex: 1, minWidth: 0, justifyContent: 'center', minHeight: TOKENS.touchTarget.minSize },
  filaChequeo: { flexDirection: 'row', alignItems: 'center', gap: TOKENS.spacing.ms },
  tituloHistorial: { ...TOKENS.typography.body, fontWeight: '600', color: TOKENS.colors.textPrimary },
  detalleHistorial: { ...TOKENS.typography.callout, color: TOKENS.colors.textSecondary },
  notaHistorial: { ...TOKENS.typography.metricM, color: TOKENS.colors.textPrimary },
  escalaNotaHistorial: { ...TOKENS.typography.callout, color: TOKENS.colors.textSecondary },
  detalleChequeo: { paddingTop: TOKENS.spacing.sm },
  // Spec 298 (CA-1): fila «Ver todo el historial» / «Ver menos».
  filaVerTodo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.ms,
    minHeight: TOKENS.touchTarget.minHeight,
    paddingVertical: TOKENS.spacing.sm,
  },
  filaVerTodoPulsada: { backgroundColor: TOKENS.colors.surfaceInteractive },
  textoVerTodo: { ...TOKENS.typography.body, flex: 1, color: TOKENS.colors.textPrimary },
};
