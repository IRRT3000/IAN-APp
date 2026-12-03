/**
 * Tarjeta «La última vez» de Live Mode (Spec 036, RF-2). Sin lógica: Live Mode decide cuándo se ve.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Tocable from '../base/Tocable';
import { Feather } from '@expo/vector-icons';
import { Text } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import { etiquetaFechaConAnioSiOtro } from '../../utils/etiquetasFecha';
import { obtenerFechaLocal } from '../../utils/dateUtilsLocal';
import { formatearPesoSerie } from '../../utils/formatoNumero';
import { esSerieSegundos, textoPesoSerie, textoRpe, textoSerie } from '../../utils/tipoSerie';

export const MAX_SERIES_RESUMEN = 5;

/**
 * «60 × 10 · 60 × 8 kg», con «+N» si hay más de cinco series. Spec 083: « kg» solo va si hay alguna serie
 * con peso. Spec 105a: una serie sin peso (peso corporal) se escribe «Mi peso × 9» (Spec 142).
 * Spec 121 (RF-3): con `corporal`, cada serie con su peso («Mi peso + 10 kg × 8», «Mi peso − 20 kg × 8»); el RPE va detrás
 * de las reps («60 × 8 @ 8»).
 */
export function resumenSeriesCorto(series, { corporal = false } = {}) {
  const lista = Array.isArray(series) ? series : [];
  if (lista.length === 0) return '';
  const conRpe = (s) => (textoRpe(s) ? ` ${textoRpe(s)}` : '');
  // Spec 126 (RF-7): si se mezclan series en segundos y con peso, « kg» va en cada serie con peso (nunca «40 s kg»).
  const mixto = lista.some(esSerieSegundos);
  const visibles = lista
    .slice(0, MAX_SERIES_RESUMEN)
    .map((s) => {
      // Spec 126 (RF-7): una serie en segundos se escribe «40 s».
      if (esSerieSegundos(s)) return `${textoSerie(s).texto}${conRpe(s)}`;
      if (corporal) return `${textoPesoSerie(s, { corporal })} × ${s.repeticiones}${conRpe(s)}`;
      return Number(s.peso) > 0
        ? `${formatearPesoSerie(s.peso)}${mixto ? '\u00A0kg' : ''} × ${s.repeticiones}${conRpe(s)}`
        : `Mi peso × ${s.repeticiones}${conRpe(s)}`; // Spec 142
    })
    .join(' · ');
  const conKg = !corporal && !mixto && lista.some((s) => Number(s.peso) > 0) ? `${visibles} kg` : visibles;
  const resto = lista.length - MAX_SERIES_RESUMEN;
  return resto > 0 ? `${conKg} · +${resto}` : conKg;
}

/** Spec 083: explicación corta del objetivo. */
export const explicacionObjetivo = (objetivo) =>
  objetivo?.tipo === 'peso' ? 'Llegaste a 12: toca subir peso' : 'Una repetición más que la última vez';

export const TEXTO_ESTANCAMIENTO =
  'Llevas 3 sesiones sin mejorar en este ejercicio. Prueba bajar un poco el peso y sumar repeticiones.';

/** Spec 121 (B2): las series que se pintan y se repiten son todas (`seriesTodas`, con su tipo). */
const seriesVisibles = (ultimaSesion) =>
  Array.isArray(ultimaSesion?.seriesTodas) ? ultimaSesion.seriesTodas : ultimaSesion?.series ?? [];

// Spec 275 (CA-8): la sesión de hoy se llama «hoy».
const fechaTarjeta = (fecha) =>
  fecha === obtenerFechaLocal() ? 'hoy' : etiquetaFechaConAnioSiOtro(fecha, obtenerFechaLocal());

export function etiquetaRepetir(ultimaSesion) {
  const n = seriesVisibles(ultimaSesion).length;
  const fecha = fechaTarjeta(ultimaSesion?.fecha);
  if (fecha === 'hoy') return n === 1 ? 'Repetir la serie de hoy' : `Repetir las ${n} series de hoy`;
  return n === 1 ? `Repetir la serie del ${fecha}` : `Repetir las ${n} series del ${fecha}`;
}

export default function TarjetaUltimaSesion({
  ultimaSesion,
  onRepetir,
  objetivo = null,
  onUsarObjetivo,
  estancado = null,
  corporal = ultimaSesion?.implemento === 'Corporal',
}) {
  const todas = seriesVisibles(ultimaSesion);
  if (!todas.length) return null;
  const fecha = fechaTarjeta(ultimaSesion.fecha);
  return (
    <View style={styles.tarjeta}>
      <View style={styles.bloqueTexto}>
        <View style={styles.filaTitulo}>
          <Feather name="clock" size={14} color={TOKENS.colors.textSecondary} style={{ marginRight: 6 }} />
          <Text style={styles.titulo} accessibilityRole="header" aria-level={2}>
            {`La última vez · ${fecha}`}
          </Text>
        </View>
        <Text style={styles.resumen}>{resumenSeriesCorto(todas, { corporal })}</Text>
        {objetivo ? (
          <View style={styles.bloqueObjetivo}>
            <Text style={styles.objetivo}>{`Objetivo de hoy: ${resumenSeriesCorto(objetivo.series)}`}</Text>
            <Text style={styles.explicacion}>{objetivo.explicacion ?? explicacionObjetivo(objetivo)}</Text>
          </View>
        ) : null}
        {estancado ? <Text style={styles.explicacion}>{TEXTO_ESTANCAMIENTO}</Text> : null}
      </View>
      {objetivo && typeof onUsarObjetivo === 'function' ? (
        <Tocable
          accessibilityRole="button"
          accessibilityLabel={`Usar el objetivo de hoy: ${resumenSeriesCorto(objetivo.series)}`}
          style={[styles.boton, styles.botonSecundario]}
          onPress={onUsarObjetivo}
          hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
        >
          <Feather name="trending-up" size={16} color={TOKENS.colors.textPrimary} style={{ marginRight: 6 }} />
          <Text style={[styles.textoBoton, styles.textoBotonSecundario]}>Usar objetivo</Text>
        </Tocable>
      ) : null}
      <Tocable
        accessibilityRole="button"
        accessibilityLabel={etiquetaRepetir(ultimaSesion)}
        style={styles.boton}
        onPress={onRepetir}
        hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
      >
        <Feather name="rotate-ccw" size={16} color={TOKENS.colors.textInverse} style={{ marginRight: 6 }} />
        <Text style={styles.textoBoton}>Repetir</Text>
      </Tocable>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: TOKENS.spacing.sm,
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.md,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    padding: TOKENS.spacing.md,
    marginBottom: TOKENS.layout.cardGap,
  },
  bloqueTexto: { flexGrow: 1, flexShrink: 1, flexBasis: 160 },
  filaTitulo: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  titulo: { ...TOKENS.typography.callout, fontWeight: '600', flexShrink: 1, color: TOKENS.colors.textSecondary },
  resumen: { ...TOKENS.typography.headline, color: TOKENS.colors.textPrimary, fontVariant: ['tabular-nums'] },
  boton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: TOKENS.touchTarget.minSize,
    minWidth: TOKENS.touchTarget.minSize,
    paddingHorizontal: TOKENS.spacing.md,
    borderRadius: TOKENS.radii.pill,
    backgroundColor: TOKENS.colors.accentWhite,
  },
  textoBoton: { ...TOKENS.typography.callout, fontWeight: '700', color: TOKENS.colors.textInverse },
  bloqueObjetivo: { marginTop: TOKENS.spacing.sm },
  objetivo: { ...TOKENS.typography.callout, fontWeight: '600', color: TOKENS.colors.textPrimary, fontVariant: ['tabular-nums'] },
  explicacion: { ...TOKENS.typography.callout, color: TOKENS.colors.textSecondary, marginTop: TOKENS.spacing.xs },
  botonSecundario: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: TOKENS.borders.width,
    borderColor: TOKENS.colors.borderStrong,
  },
  textoBotonSecundario: { color: TOKENS.colors.textPrimary },
});
