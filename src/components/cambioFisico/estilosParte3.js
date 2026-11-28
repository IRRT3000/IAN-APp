/**
 * Estilos del componente.
 * Extraído sin cambios de CambioFisicoView.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 */
import { TOKENS } from '../../theme/tokens';

/** Parte 3 de 3 de los estilos (mismo orden que el original). */
export const estilosParte3 = {
  botonAmPm: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: TOKENS.radii.xs,
    borderWidth: 1,
  },

  botonAmPmActivo: {
    backgroundColor: TOKENS.colors.accentWhite,
    borderColor: TOKENS.colors.accentWhite,
  },

  botonAmPmInactivo: {
    backgroundColor: TOKENS.colors.surface,
    borderColor: TOKENS.colors.borderDefault,
  },

  textoAmPm: {
    fontSize: 11,
    fontWeight: '800',
  },

  textoAmPmActivo: {
    color: TOKENS.colors.textInverse,
  },

  textoAmPmInactivo: {
    color: TOKENS.colors.textSecondary,
  },

  filaMomentosDia: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
  },

  chipMomentoModal: {
    flex: 1,
    paddingVertical: 6,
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
    fontSize: 11,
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
    fontSize: 13,
    fontWeight: '700',
  },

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
    fontSize: 13,
    fontWeight: '800',
  },

  // Spec 042: cabecera v2 de Físico.
  bloqueV2: { marginBottom: TOKENS.layout.cardGap },
  encabezadoEnTarjetaV2: { minHeight: 0, marginBottom: TOKENS.spacing.sm },
  filaPerfilV2: { marginBottom: TOKENS.spacing.md },
  columnaTituloCaptura: { flex: 1, paddingRight: TOKENS.spacing.sm },
  tituloNuevoChequeo: { ...TOKENS.typography.headline, color: TOKENS.colors.textPrimary },
  subtituloNuevoChequeo: { ...TOKENS.typography.caption, color: TOKENS.colors.textSecondary, marginTop: 2 },
  botonCapturaV2: { flex: 1 },
  encabezadoListaV2: { marginTop: TOKENS.spacing.sm },

  // Spec 047: tarjeta de peso anotado sin fotos.
  botonPesoRapido: { marginTop: TOKENS.spacing.sm },
  filaSoloPeso: { flexDirection: 'row', alignItems: 'center', gap: TOKENS.spacing.ms },
  etiquetaSoloPeso: { ...TOKENS.typography.label, color: TOKENS.colors.textMuted },
  bloquePesoSolo: { flexDirection: 'row', alignItems: 'baseline' },
  valorPesoSolo: { ...TOKENS.typography.metricM, color: TOKENS.colors.textPrimary },
  unidadPesoSolo: { ...TOKENS.typography.callout, color: TOKENS.colors.textSecondary, marginLeft: 4 },
};
