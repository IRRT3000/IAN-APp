/**
 * Franja de logro de Entrenos: «¡Meta de la semana cumplida!» (Spec 053, RF-2) y, con la prop `texto`,
 * «¡Nuevo récord! {ejercicio} {peso} kg» (Spec 059, RF-4; Spec 151). La etiqueta accesible es igual al texto.
 * Spec 154 (CA-1): entra con anticipación y squash & stretch en el hilo de UI (escala 1 → 0.92 en 80 ms,
 * 1.12 en 140 ms y resorte a 1 en ~225 ms: 445 ms en total) con valores compartidos, no con `entering`
 * (en web dejaba los bloques apilados, INC-018).
 * Spec 154 (CA-2): con `peso`, al asentarse la cifra cuenta desde `pesoAnterior` (400 ms) y salen 7 chispas
 * que se apagan en 600 ms. `onAsentado` avisa al asentarse (ahí va el háptico único del récord, CA-3).
 * Con «reducir movimiento» (CA-4) aparece quieta, con la cifra final, sin chispas, y avisa al montar.
 */
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { Text } from '../base/Texto';
import ContadorAnimado from '../base/ContadorAnimado';
import { TOKENS } from '../../theme/tokens';
import { usePreferenciaMovimiento } from '../../utils/movimiento';
import { formatearPesoSerie } from '../../utils/formatoNumero';

export const TEXTO_META_CUMPLIDA = '¡Meta de la semana cumplida!';
/** Texto de la franja de récord (Spec 059, RF-2). Spec 151 (CA-1): con peso, «¡Nuevo récord! Sentadilla 70 kg». */
export const textoNuevoRecord = (ejercicio, peso) =>
  Number(peso) > 0 ? `¡Nuevo récord! ${ejercicio} ${formatearPesoSerie(peso)} kg` : `¡Nuevo récord en ${ejercicio}!`;

/** Spec 261 (CA-5): varios récords en la sesión, «¡Nuevos récords! A y B» o «¡Nuevos récords! A, B y C». */
export const textoNuevosRecords = (ejercicios) =>
  `¡Nuevos récords! ${ejercicios.length > 1 ? `${ejercicios.slice(0, -1).join(', ')} y ${ejercicios[ejercicios.length - 1]}` : ejercicios.join('')}`;

/** Spec 154: tiempos de la celebración (los leen los tests). */
export const CELEBRACION = {
  escalaAnticipacion: 0.96,
  escalaEstiramiento: 1.05,
  anticipacionMs: 80,
  estiramientoMs: 140,
  // Resorte: duración perceptual; la real es 1,5 veces (≈225 ms).
  resorte: { duration: 150, dampingRatio: 0.7 },
  entradaMs: 450,
  contadorMs: 400,
  chispasMs: 600,
  numChispas: 7,
};
const OPACIDAD_MS = 120;
const RADIO_CHISPAS = 18;

function Chispa({ progreso, angulo }) {
  const estilo = useAnimatedStyle(() => {
    const p = progreso.value;
    return {
      opacity: 1 - p,
      transform: [
        { translateX: Math.cos(angulo) * RADIO_CHISPAS * p },
        { translateY: Math.sin(angulo) * RADIO_CHISPAS * p },
        { scale: 1 - 0.5 * p },
      ],
    };
  });
  return <Animated.View style={[styles.chispa, estilo]} />;
}

/** Spec 154 (CA-2): acción secundaria. 7 puntos que salen del icono y se apagan; sin librerías. */
function Chispas() {
  const progreso = useSharedValue(0);
  useEffect(() => {
    progreso.set(withTiming(1, { duration: CELEBRACION.chispasMs, easing: Easing.out(Easing.cubic) }));
  }, [progreso]);
  return (
    <View testID="chispas-record" pointerEvents="none" style={styles.chispas}>
      {Array.from({ length: CELEBRACION.numChispas }, (_, i) => (
        <Chispa key={i} progreso={progreso} angulo={(2 * Math.PI * i) / CELEBRACION.numChispas - Math.PI / 2} />
      ))}
    </View>
  );
}

export default function FranjaMetaCumplida({ texto = TEXTO_META_CUMPLIDA, ejercicio, peso, pesoAnterior = 0, onAsentado, style }) {
  const { reducir } = usePreferenciaMovimiento();
  const escala = useSharedValue(1);
  const opacidad = useSharedValue(reducir ? 1 : 0);
  const [asentado, setAsentado] = useState(reducir);
  const pesoFinal = Number(peso) || 0;
  const conCifra = Boolean(ejercicio) && pesoFinal > 0;
  // Si el récord es por 1RM y el peso no subió, la cifra no cuenta hacia abajo: sale fija.
  const desde = Number(pesoAnterior) > 0 && Number(pesoAnterior) < pesoFinal ? Number(pesoAnterior) : pesoFinal;

  useEffect(() => {
    if (reducir) {
      onAsentado?.();
      return undefined;
    }
    opacidad.set(withTiming(1, { duration: OPACIDAD_MS }));
    escala.set(
      withSequence(
        withTiming(CELEBRACION.escalaAnticipacion, { duration: CELEBRACION.anticipacionMs, easing: Easing.out(Easing.quad) }),
        withTiming(CELEBRACION.escalaEstiramiento, { duration: CELEBRACION.estiramientoMs, easing: Easing.out(Easing.cubic) }),
        withSpring(1, CELEBRACION.resorte)
      )
    );
    const t = setTimeout(() => {
      setAsentado(true);
      onAsentado?.();
    }, CELEBRACION.entradaMs);
    return () => clearTimeout(t);
    // Solo al montar: la franja entra una vez y se queda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const estiloAnimado = useAnimatedStyle(() => ({
    opacity: opacidad.value,
    transform: [{ scale: escala.value }],
  }));

  return (
    <Animated.View
      style={[styles.franja, style, estiloAnimado]}
      accessible
      accessibilityRole="text"
      accessibilityLabel={texto}
    >
      <View style={styles.icono}>
        {conCifra && asentado && !reducir ? <Chispas /> : null}
        <Feather name="award" size={16} color={TOKENS.colors.accent} />
      </View>
      {conCifra ? (
        <Text style={styles.texto}>
          {`¡Nuevo récord! ${ejercicio} `}
          <ContadorAnimado
            testID="cifra-record"
            valor={asentado ? pesoFinal : desde}
            desde={desde}
            duracion={CELEBRACION.contadorMs}
            formato={formatearPesoSerie}
            style={styles.cifra}
          />
          {' kg'}
        </Text>
      ) : (
        <Text style={styles.texto}>{texto}</Text>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  franja: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.accentSubtle,
    borderRadius: TOKENS.radii.md,
    paddingVertical: TOKENS.spacing.sm,
    paddingHorizontal: TOKENS.spacing.ms,
    marginTop: TOKENS.spacing.ms,
  },
  icono: { marginRight: TOKENS.spacing.sm, alignItems: 'center', justifyContent: 'center' },
  chispas: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  chispa: {
    position: 'absolute',
    width: TOKENS.spacing.xs,
    height: TOKENS.spacing.xs,
    borderRadius: TOKENS.radii.pill,
    backgroundColor: TOKENS.colors.accent,
  },
  texto: { ...TOKENS.typography.callout, fontWeight: '600', color: TOKENS.colors.accent, flexShrink: 1 },
  cifra: { fontVariant: ['tabular-nums'] },
});
