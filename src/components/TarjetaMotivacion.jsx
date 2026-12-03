/**
 * Tarjeta «Esta semana» de Inicio: semana de entrenos frente a la meta (Spec 034, RF-5).
 * Presentacional: los datos llegan de useMotivacionEntrenos.
 */
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Tocable from './base/Tocable';
import { Feather } from '@expo/vector-icons';
import { Text } from './base/Texto';
import { TOKENS } from '../theme/tokens';
import { anunciar } from '../utils/accesibilidad';
import { METAS_VALIDAS, textoSemana } from '../utils/motivacionEntrenos';
import { cifraDias, conNumero, textoCantidadDias, verboFaltar } from '../utils/plural';
import { encabezadoSemana, textoSinDias, unidadDiasMeta } from '../utils/textosMetaSemanal';

const textoDias = (n) => conNumero(n, 'día', 'días');

export const textoEstadoSemana = (semana) => {
  if (semana.cumplida) return 'Meta de la semana cumplida.';
  return `Te ${verboFaltar(semana.restantes)} ${textoCantidadDias(semana.restantes)} para tu meta.`;
};

const unirNombres = (nombres) =>
  nombres.length <= 1 ? nombres.join('') : `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`;

export const textoImagenSemana = (semana) => {
  const entrenados = semana.dias.filter((d) => d.entreno).map((d) => d.nombre);
  // Spec 123: «Esta semana estudiaste…» o «Días con actividad esta semana…» según lo que cuenta la meta.
  const inicio = encabezadoSemana(semana.cuenta);
  // Spec 111 (D2): con la meta alcanzada, «4 días, meta cumplida» en lugar de «4 de 3 días».
  const base =
    semana.meta > 0 && semana.diasEntrenados >= semana.meta
      ? `${inicio} ${textoCantidadDias(semana.diasEntrenados)}, meta cumplida`
      : `${inicio} ${cifraDias(semana.diasEntrenados)} de ${textoDias(semana.meta)}`;
  return entrenados.length === 0 ? `${base}: ${textoSinDias(semana.cuenta)}` : `${base}: ${unirNombres(entrenados)}`;
};

/**
 * @param {string|null} [props.lineaVentana] - Spec 116 (RF-1): «Activo 9 de los últimos 14 días», o null.
 */
export default function TarjetaMotivacion({ semana, meta, cargado, cambiarMeta, lineaVentana = null }) {
  const [eligiendo, setEligiendo] = useState(false);
  // Spec 054: mientras carga se reserva la altura para que la tarjeta no aparezca de golpe.
  if (!cargado) {
    return (
      <View
        testID="reserva-tarjeta-motivacion"
        style={[styles.tarjeta, styles.reserva, lineaVentana ? styles.reservaConVentana : null]}
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />
    );
  }
  if (!semana) return null;

  // Spec 111 (D2): con la meta alcanzada no se dice «4 de 3»; la cifra es solo los días («4 días»).
  const alcanzada = semana.meta > 0 && semana.diasEntrenados >= semana.meta;
  const leidoSemana = textoSemana({ dias: semana.diasEntrenados, meta: semana.meta, cuenta: semana.cuenta }).leido;

  const elegir = (n) => {
    setEligiendo(false);
    anunciar(`Meta semanal: ${textoDias(n)} por semana`);
    cambiarMeta(n);
  };

  return (
    <View style={styles.tarjeta}>
      <View style={styles.cabecera}>
        <Text style={styles.etiqueta} accessibilityRole="header" aria-level={2}>
          Esta semana
        </Text>
        <Tocable
          accessibilityRole="button"
          accessibilityLabel="Cambiar meta semanal"
          aria-expanded={eligiendo}
          style={styles.botonMeta}
          hitSlop={TOKENS.hitSlop.textoCompacto}
          onPress={() => setEligiendo((v) => !v)}
        >
          <Text style={styles.textoBotonMeta}>Cambiar meta</Text>
        </Tocable>
      </View>

      <View style={styles.filaCifras}>
        <View
          style={styles.cifraPrincipal}
          accessible
          accessibilityLabel={leidoSemana}
        >
          {/* Spec 110: sin numberOfLines (adjustsFontSizeToFit no hace nada en la web); con zoom, «días» baja. */}
          <Text style={styles.cifraValor} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
            {alcanzada ? cifraDias(semana.diasEntrenados) : `${cifraDias(semana.diasEntrenados)} de ${semana.meta}`}
          </Text>
          <Text style={styles.cifraUnidad}>
            {unidadDiasMeta(alcanzada ? semana.diasEntrenados : semana.meta, semana.cuenta)}
          </Text>
        </View>
      </View>

      <View style={styles.filaDias} accessible accessibilityRole="image" accessibilityLabel={textoImagenSemana(semana)}>
        {semana.dias.map((d) => (
          <View
            key={d.fecha}
            style={styles.columnaDia}
            aria-hidden
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <View
              testID={`punto-${d.inicial}-${d.fecha}`}
              style={[
                styles.punto,
                d.entreno && (semana.cumplida ? styles.puntoCumplido : styles.puntoLleno),
                d.esHoy && styles.puntoHoy,
                d.futuro && styles.puntoFuturo,
              ]}
            />
            <Text style={[styles.inicial, d.esHoy && styles.inicialHoy]} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
              {d.inicial}
            </Text>
          </View>
        ))}
      </View>

      {semana.cumplida ? (
        // Spec 053, RF-3: icono de logro delante del estado cumplido (sin háptico).
        <View style={styles.filaEstado}>
          <Feather name="award" size={16} color={C.accent} style={styles.iconoEstado} />
          <Text style={[styles.estado, styles.estadoCumplido, styles.estadoConIcono]}>{textoEstadoSemana(semana)}</Text>
        </View>
      ) : (
        <Text style={styles.estado}>{textoEstadoSemana(semana)}</Text>
      )}

      {/* Spec 116 (RF-1): días activos en la ventana móvil (nunca «0 de 14»: con 0 no llega). */}
      {lineaVentana ? (
        <Text testID="linea-ventana-actividad" style={styles.ventana}>
          {lineaVentana}
        </Text>
      ) : null}

      {eligiendo ? (
        <View style={styles.selector} accessibilityRole="radiogroup" accessibilityLabel="Meta semanal de días">
          {METAS_VALIDAS.map((n) => {
            const activa = n === meta;
            return (
              <Tocable
                key={n}
                accessibilityRole="radio"
                accessibilityLabel={`${textoDias(n)} por semana`}
                aria-checked={activa}
                style={[styles.opcion, activa && styles.opcionActiva]}
                onPress={() => elegir(n)}
              >
                <Text style={[styles.textoOpcion, activa && styles.textoOpcionActiva]}>{n}</Text>
              </Tocable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const TAMANO_PUNTO = 12;
const C = TOKENS.colors;
const TY = TOKENS.typography;
// Alto aproximado de la tarjeta cargada: cabecera, cifras, días y estado.
const ALTO_TARJETA_RESERVADA =
  TOKENS.layout.cardPadding * 2 +
  TOKENS.touchTarget.minSize + // Spec 105c: la cabecera mide lo que «Cambiar meta» (44).
  TOKENS.spacing.xs +
  TY.metricL.lineHeight +
  TOKENS.spacing.md +
  TAMANO_PUNTO +
  TOKENS.spacing.xs +
  TY.caption.lineHeight +
  TOKENS.spacing.ms +
  TY.callout.lineHeight;

// Spec 039: lenguaje v2 (sin cajas internas; verde solo con la meta de la semana cumplida).
const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: C.surface,
    borderColor: C.borderDefault,
    borderWidth: TOKENS.borders.width,
    borderRadius: TOKENS.radii.lg,
    padding: TOKENS.layout.cardPadding,
    marginBottom: TOKENS.layout.cardGap,
  },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: TOKENS.spacing.xs },
  etiqueta: { ...TOKENS.typography.label, color: C.textMuted, flexShrink: 1 },
  reserva: { minHeight: ALTO_TARJETA_RESERVADA },
  // Spec 116: la línea de la ventana solo suma alto cuando hay datos.
  reservaConVentana: { minHeight: ALTO_TARJETA_RESERVADA + TOKENS.spacing.xs + TY.caption.lineHeight },
  // Spec 105c: objetivo táctil de 44 × 44.
  botonMeta: {
    minHeight: TOKENS.touchTarget.minSize,
    minWidth: TOKENS.touchTarget.minSize,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingLeft: TOKENS.spacing.ms,
  },
  textoBotonMeta: { ...TOKENS.typography.callout, fontWeight: '600', color: C.textPrimary },
  filaCifras: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: TOKENS.spacing.md,
    marginBottom: TOKENS.spacing.md,
  },
  cifraPrincipal: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', flexShrink: 1 },
  cifraValor: { ...TOKENS.typography.metricL, color: C.textPrimary },
  cifraUnidad: { ...TOKENS.typography.callout, color: C.textSecondary, marginLeft: TOKENS.spacing.xs },
  filaDias: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: TOKENS.spacing.ms },
  columnaDia: { flex: 1, alignItems: 'center' },
  punto: {
    width: TAMANO_PUNTO,
    height: TAMANO_PUNTO,
    borderRadius: TOKENS.radii.pill,
    backgroundColor: C.trackProgress,
  },
  puntoLleno: { backgroundColor: C.accentWhite },
  puntoCumplido: { backgroundColor: C.accent },
  puntoHoy: { borderColor: C.accentWhite, borderWidth: 2 },
  puntoFuturo: { opacity: 0.4 },
  inicial: { ...TOKENS.typography.caption, color: C.textMuted, marginTop: TOKENS.spacing.xs },
  inicialHoy: { color: C.textPrimary, fontWeight: '700' },
  estado: { ...TOKENS.typography.callout, color: C.textSecondary },
  estadoCumplido: { color: C.accent },
  ventana: { ...TOKENS.typography.caption, color: C.textSecondary, marginTop: TOKENS.spacing.xs },
  filaEstado: { flexDirection: 'row', alignItems: 'center' },
  iconoEstado: { marginRight: TOKENS.spacing.sm },
  estadoConIcono: { flexShrink: 1 },
  selector: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginTop: TOKENS.spacing.md },
  opcion: {
    minWidth: TOKENS.touchTarget.minSize,
    minHeight: TOKENS.touchTarget.minSize,
    borderRadius: TOKENS.radii.md,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderStrong,
    backgroundColor: C.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
  },
  opcionActiva: { backgroundColor: C.accentWhite, borderColor: C.accentWhite },
  textoOpcion: { ...TOKENS.typography.callout, fontWeight: '700', color: C.textSecondary },
  textoOpcionActiva: { color: C.textInverse },
});
