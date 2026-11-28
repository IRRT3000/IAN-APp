/**
 * Tarjeta «Motivación» de Inicio: racha de entrenos y semana frente a la meta (Spec 034, RF-5).
 * Presentacional: los datos llegan de useMotivacionEntrenos.
 */
import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from './base/Texto';
import { TOKENS } from '../theme/tokens';
import { anunciar } from '../utils/accesibilidad';
import { METAS_VALIDAS } from '../utils/motivacionEntrenos';
import { leidoComodines, textoComodines } from '../utils/textosRacha';

const textoDias = (n) => (n === 1 ? '1 día' : `${n} días`);

export const textoEstadoSemana = (semana) => {
  if (semana.cumplida) return 'Meta de la semana cumplida.';
  return semana.restantes === 1
    ? 'Te falta 1 día para tu meta.'
    : `Te faltan ${semana.restantes} días para tu meta.`;
};

const unirNombres = (nombres) =>
  nombres.length <= 1 ? nombres.join('') : `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`;

export const textoImagenSemana = (semana) => {
  const entrenados = semana.dias.filter((d) => d.entreno).map((d) => d.nombre);
  const base = `Esta semana entrenaste ${semana.diasEntrenados} de ${textoDias(semana.meta)}`;
  return entrenados.length === 0 ? `${base}: aún no entrenaste` : `${base}: ${unirNombres(entrenados)}`;
};

export default function TarjetaMotivacion({ racha, semana, meta, cargado, cambiarMeta }) {
  const [eligiendo, setEligiendo] = useState(false);
  // Spec 054: mientras carga se reserva la altura para que la tarjeta no aparezca de golpe.
  if (!cargado) {
    return (
      <View
        testID="reserva-tarjeta-motivacion"
        style={[styles.tarjeta, styles.reserva]}
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />
    );
  }
  if (!semana) return null;

  const elegir = (n) => {
    setEligiendo(false);
    anunciar(`Meta semanal: ${textoDias(n)} por semana`);
    cambiarMeta(n);
  };

  return (
    <View style={styles.tarjeta}>
      <View style={styles.cabecera}>
        <Text style={styles.etiqueta} accessibilityRole="header">
          ESTA SEMANA
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Cambiar meta semanal"
          aria-expanded={eligiendo}
          style={styles.botonMeta}
          hitSlop={TOKENS.hitSlop.textoCompacto}
          onPress={() => setEligiendo((v) => !v)}
        >
          <Text style={styles.textoBotonMeta}>Cambiar meta</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.filaCifras}>
        <View
          style={styles.cifraPrincipal}
          accessible
          accessibilityLabel={`Esta semana: ${semana.diasEntrenados} de ${textoDias(semana.meta)}`}
        >
          <Text style={styles.cifraValor} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
            {`${semana.diasEntrenados} de ${semana.meta}`}
          </Text>
          <Text style={styles.cifraUnidad} numberOfLines={1}>
            {semana.meta === 1 ? 'día' : 'días'}
          </Text>
        </View>
        <View
          style={styles.cifraRacha}
          accessible
          accessibilityLabel={`Racha: ${textoDias(racha.actual)} ${racha.actual === 1 ? 'seguido' : 'seguidos'}. Mejor racha: ${textoDias(racha.mejor)}`}
        >
          <Text style={styles.cifraTitulo} numberOfLines={1} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
            RACHA
          </Text>
          <Text style={styles.cifraRachaValor} numberOfLines={1} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
            {textoDias(racha.actual)}
          </Text>
          <Text style={styles.cifraDetalle} numberOfLines={1} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
            {`Mejor: ${racha.mejor}`}
          </Text>
        </View>
      </View>

      {racha.comodines > 0 ? (
        <View style={styles.filaComodin} accessible accessibilityLabel={leidoComodines(racha.comodines)}>
          <Feather name="shield" size={14} color={TOKENS.colors.textSecondary} style={styles.iconoComodin} />
          <Text style={styles.textoComodin}>{`${textoComodines(racha.comodines)} guardado${racha.comodines === 1 ? '' : 's'}: si un día no registras, tu racha sigue.`}</Text>
        </View>
      ) : null}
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

      {eligiendo ? (
        <View style={styles.selector} accessibilityRole="radiogroup" accessibilityLabel="Meta semanal de días">
          {METAS_VALIDAS.map((n) => {
            const activa = n === meta;
            return (
              <TouchableOpacity
                key={n}
                accessibilityRole="radio"
                accessibilityLabel={`${textoDias(n)} por semana`}
                aria-checked={activa}
                style={[styles.opcion, activa && styles.opcionActiva]}
                onPress={() => elegir(n)}
              >
                <Text style={[styles.textoOpcion, activa && styles.textoOpcionActiva]}>{n}</Text>
              </TouchableOpacity>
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
  TY.callout.lineHeight +
  TOKENS.spacing.xs +
  TY.label.lineHeight +
  TY.headline.lineHeight +
  TY.caption.lineHeight +
  TOKENS.spacing.md +
  TAMANO_PUNTO +
  TOKENS.spacing.xs +
  TY.caption.lineHeight +
  TOKENS.spacing.ms +
  TY.callout.lineHeight;

// Spec 039: lenguaje v2 (sin cajas internas; verde solo con la meta de la semana cumplida).
const styles = StyleSheet.create({
  filaComodin: { flexDirection: 'row', alignItems: 'center', marginBottom: TOKENS.spacing.sm },
  iconoComodin: { marginRight: TOKENS.spacing.xs },
  textoComodin: { ...TOKENS.typography.callout, color: TOKENS.colors.textSecondary, flexShrink: 1 },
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
  botonMeta: { minHeight: TY.callout.lineHeight, justifyContent: 'center', paddingLeft: TOKENS.spacing.ms },
  textoBotonMeta: { ...TOKENS.typography.callout, fontWeight: '600', color: C.textPrimary },
  filaCifras: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: TOKENS.spacing.md,
    marginBottom: TOKENS.spacing.md,
  },
  cifraPrincipal: { flexDirection: 'row', alignItems: 'baseline', flexShrink: 1 },
  cifraValor: { ...TOKENS.typography.metricL, color: C.textPrimary },
  cifraUnidad: { ...TOKENS.typography.callout, color: C.textSecondary, marginLeft: TOKENS.spacing.xs },
  cifraRacha: { alignItems: 'flex-end' },
  cifraTitulo: { ...TOKENS.typography.label, color: C.textMuted },
  cifraRachaValor: { ...TOKENS.typography.headline, fontVariant: ['tabular-nums'], color: C.textPrimary },
  cifraDetalle: { ...TOKENS.typography.caption, color: C.textMuted },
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
