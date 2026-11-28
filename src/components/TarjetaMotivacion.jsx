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
  if (!cargado || !semana) return null;

  const elegir = (n) => {
    setEligiendo(false);
    anunciar(`Meta semanal: ${textoDias(n)} por semana`);
    cambiarMeta(n);
  };

  return (
    <View style={styles.tarjeta}>
      <View style={styles.cabecera}>
        <Text style={styles.etiqueta} accessibilityRole="header">
          MOTIVACIÓN
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Cambiar meta semanal"
          aria-expanded={eligiendo}
          style={styles.botonMeta}
          onPress={() => setEligiendo((v) => !v)}
        >
          <Feather name="target" size={13} color={TOKENS.colors.textSecondary} style={{ marginRight: 6 }} />
          <Text style={styles.textoBotonMeta}>Cambiar meta</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.filaCifras}>
        <View
          style={styles.cifra}
          accessible
          accessibilityLabel={`Racha: ${textoDias(racha.actual)} ${racha.actual === 1 ? 'seguido' : 'seguidos'}. Mejor racha: ${textoDias(racha.mejor)}`}
        >
          <Text style={styles.cifraTitulo} numberOfLines={1} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
            RACHA
          </Text>
          <Text style={styles.cifraValor} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
            {textoDias(racha.actual)}
          </Text>
          <Text style={styles.cifraDetalle} numberOfLines={1} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
            {`Mejor: ${racha.mejor}`}
          </Text>
        </View>
        <View
          style={styles.cifra}
          accessible
          accessibilityLabel={`Esta semana: ${semana.diasEntrenados} de ${textoDias(semana.meta)}`}
        >
          <Text style={styles.cifraTitulo} numberOfLines={1} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
            ESTA SEMANA
          </Text>
          <Text style={styles.cifraValor} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
            {`${semana.diasEntrenados}/${semana.meta} días`}
          </Text>
          <Text style={styles.cifraDetalle} numberOfLines={1} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
            lun a dom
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
                d.entreno && styles.puntoLleno,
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

      <Text style={styles.estado}>{textoEstadoSemana(semana)}</Text>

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

const TAMANO_PUNTO = 14;

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: TOKENS.colors.surface,
    borderColor: TOKENS.colors.borderDefault,
    borderWidth: 1,
    borderRadius: TOKENS.radii.lg,
    padding: TOKENS.spacing.md,
    marginBottom: TOKENS.spacing.md,
  },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: TOKENS.spacing.sm },
  etiqueta: { ...TOKENS.typography.labelCategory, flexShrink: 1 },
  botonMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TOKENS.touchTarget.minSize,
    paddingHorizontal: TOKENS.spacing.sm,
  },
  textoBotonMeta: { fontSize: 13, fontWeight: '600', color: TOKENS.colors.textSecondary },
  filaCifras: { flexDirection: 'row', gap: TOKENS.spacing.sm, marginBottom: TOKENS.spacing.md },
  cifra: {
    flex: 1,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.sm,
  },
  cifraTitulo: { ...TOKENS.typography.metricLabel },
  cifraValor: { ...TOKENS.typography.metricValue, fontSize: 18, marginTop: TOKENS.spacing.xs },
  cifraDetalle: { fontSize: 11, color: TOKENS.colors.textMuted, marginTop: 2 },
  filaDias: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: TOKENS.spacing.sm },
  columnaDia: { flex: 1, alignItems: 'center' },
  punto: {
    width: TAMANO_PUNTO,
    height: TAMANO_PUNTO,
    borderRadius: TAMANO_PUNTO / 2,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
  },
  puntoLleno: { backgroundColor: TOKENS.colors.accentWhite, borderColor: TOKENS.colors.accentWhite },
  puntoHoy: { borderColor: TOKENS.colors.accentWhite, borderWidth: 2 },
  puntoFuturo: { opacity: 0.4 },
  inicial: { fontSize: 11, color: TOKENS.colors.textMuted, marginTop: TOKENS.spacing.xs },
  inicialHoy: { color: TOKENS.colors.textPrimary, fontWeight: '700' },
  estado: { fontSize: 13, color: TOKENS.colors.textSecondary },
  selector: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginTop: TOKENS.spacing.md },
  opcion: {
    minWidth: TOKENS.touchTarget.minSize,
    minHeight: TOKENS.touchTarget.minSize,
    borderRadius: TOKENS.radii.pill,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    justifyContent: 'center',
    alignItems: 'center',
  },
  opcionActiva: { backgroundColor: TOKENS.colors.accentWhite, borderColor: TOKENS.colors.accentWhite },
  textoOpcion: { fontSize: 14, fontWeight: '700', color: TOKENS.colors.textSecondary },
  textoOpcionActiva: { color: TOKENS.colors.textInverse },
});
