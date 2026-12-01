/**
 * Franja de logro de Entrenos: «¡Meta de la semana cumplida!» (Spec 053, RF-2) y, con la prop `texto`,
 * «¡Nuevo récord! {ejercicio} {peso} kg» (Spec 059, RF-4; Spec 151). La etiqueta accesible es igual al texto.
 * Aparece con escala 0.9 → 1 y opacidad (resorte suave de 300 ms) usando valores compartidos, no una
 * animación de layout `entering` (en web dejaba los bloques apilados, INC-018).
 * Con «reducir movimiento» aparece sin escala.
 */
import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { Text } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import { usePreferenciaMovimiento } from '../../utils/movimiento';
import { formatearPesoSerie } from '../../utils/formatoNumero';

export const TEXTO_META_CUMPLIDA = '¡Meta de la semana cumplida!';
/** Texto de la franja de récord (Spec 059, RF-2). Spec 151 (CA-1): con peso, «¡Nuevo récord! Sentadilla 70 kg». */
export const textoNuevoRecord = (ejercicio, peso) =>
  Number(peso) > 0 ? `¡Nuevo récord! ${ejercicio} ${formatearPesoSerie(peso)}\u00A0kg` : `¡Nuevo récord en ${ejercicio}!`;
const ESCALA_INICIAL = 0.9;
const DURACION = 300;
const RESORTE_SUAVE = { duration: DURACION, dampingRatio: 0.8 };

export default function FranjaMetaCumplida({ texto = TEXTO_META_CUMPLIDA, style }) {
  const { reducir } = usePreferenciaMovimiento();
  const escala = useSharedValue(reducir ? 1 : ESCALA_INICIAL);
  const opacidad = useSharedValue(0);

  useEffect(() => {
    opacidad.set(withTiming(1, { duration: DURACION }));
    escala.set(reducir ? 1 : withSpring(1, RESORTE_SUAVE));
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
      <Feather name="award" size={16} color={TOKENS.colors.accent} style={styles.icono} />
      <Text style={styles.texto}>{texto}</Text>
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
  icono: { marginRight: TOKENS.spacing.sm },
  texto: { ...TOKENS.typography.callout, fontWeight: '600', color: TOKENS.colors.accent, flexShrink: 1 },
});
