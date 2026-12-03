/**
 * Spec 158 (CA-4): la meta semanal («Motivación», Spec 034/053/123) fusionada en «Tu constancia».
 * Una línea («2 de 3 días esta semana»), «Cambiar meta» con su selector y la celebración de meta cumplida
 * (icono de logro en el acento, sin háptico). Presentacional: los datos llegan de useMotivacionEntrenos.
 */
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Tocable from '../base/Tocable';
import { Feather } from '@expo/vector-icons';
import { Text } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import { anunciar } from '../../utils/accesibilidad';
import { METAS_VALIDAS } from '../../utils/motivacionEntrenos';
import { cifraDias, conNumero, textoCantidadDias } from '../../utils/plural';
import { textoEstadoSemana } from '../TarjetaMotivacion';

const C = TOKENS.colors;
const T = TOKENS.typography;
const textoDias = (n) => conNumero(n, 'día', 'días');

// Spec 196 (CA-2): con verbo, para no parecer otro «N de M días» junto a la cifra de constancia.
const verboSemana = (cuenta) => {
  if (cuenta === 'estudio') return 'Estudiaste';
  if (cuenta === 'cualquiera') return 'Activo';
  return 'Entrenaste';
};

/** «Entrenaste 2 de 3 días esta semana», «Estudiaste 4 días esta semana» (meta alcanzada). */
export function lineaMetaSemanal(semana) {
  if (!semana) return '';
  const alcanzada = semana.meta > 0 && semana.diasEntrenados >= semana.meta;
  const verbo = verboSemana(semana.cuenta);
  return alcanzada
    ? `${verbo} ${textoCantidadDias(semana.diasEntrenados)} esta semana`
    : `${verbo} ${cifraDias(semana.diasEntrenados)} de ${textoDias(semana.meta)} esta semana`;
}

export default function MetaSemanalConstancia({ semana, meta, cargado, cambiarMeta }) {
  const [eligiendo, setEligiendo] = useState(false);
  if (!cargado || !semana) return null;

  const elegir = (n) => {
    setEligiendo(false);
    anunciar(`Meta semanal: ${textoDias(n)} por semana`);
    cambiarMeta?.(n);
  };

  return (
    <View style={styles.bloque} testID="meta-semanal-constancia">
      <View style={styles.fila}>
        <Text style={styles.linea}>
          {lineaMetaSemanal(semana)}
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

      {semana.cumplida ? (
        // Spec 053 (RF-3): icono de logro delante del estado cumplido (sin háptico).
        <View style={styles.filaEstado}>
          <Feather name="award" size={16} color={C.accent} style={styles.iconoEstado} />
          <Text style={styles.estadoCumplido}>{textoEstadoSemana(semana)}</Text>
        </View>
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

const styles = StyleSheet.create({
  bloque: {
    marginTop: TOKENS.spacing.ms,
    paddingTop: TOKENS.spacing.xs,
    borderTopWidth: TOKENS.borders.width,
    borderTopColor: C.borderDefault,
  },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: TOKENS.spacing.sm },
  linea: { ...T.callout, color: C.textSecondary, flexShrink: 1 },
  // Spec 105c: objetivo táctil de 44 × 44.
  botonMeta: {
    minHeight: TOKENS.touchTarget.minSize,
    minWidth: TOKENS.touchTarget.minSize,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingLeft: TOKENS.spacing.ms,
  },
  textoBotonMeta: { ...T.callout, fontWeight: '600', color: C.textPrimary },
  filaEstado: { flexDirection: 'row', alignItems: 'center' },
  iconoEstado: { marginRight: TOKENS.spacing.sm },
  estadoCumplido: { ...T.callout, color: C.accent, flexShrink: 1 },
  selector: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginTop: TOKENS.spacing.sm },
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
  textoOpcion: { ...T.callout, fontWeight: '700', color: C.textSecondary },
  textoOpcionActiva: { color: C.textInverse },
});
