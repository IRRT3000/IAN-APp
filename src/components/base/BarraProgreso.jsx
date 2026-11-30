/**
 * Barra de progreso (Spec 038, diseno.md §3). En curso usa `color` (Spec 074: tono de dato; por defecto, blanco cálido)
 * y pasa al acento salvia al llegar a la meta.
 * Sin anillos: sin SVG son frágiles en web y con letra grande.
 * Spec 045: la anchura se anima 300 ms con desaceleración; el color cambia al instante al cruzar
 * la meta. Con «reducir movimiento», la anchura salta al valor nuevo.
 */
import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { TOKENS } from '../../theme/tokens';
import { usePreferenciaMovimiento } from '../../utils/movimiento';

const ANIMACION = { duration: 300, easing: Easing.out(Easing.quad) };

export default function BarraProgreso({ valor = 0, meta = 0, etiquetaAccesible, altura = 6, color, cumplida: cumplidaExterna, style }) {
  const { reducir } = usePreferenciaMovimiento();
  const v = Math.max(0, Number(valor) || 0);
  const m = Math.max(0, Number(meta) || 0);
  const fraccion = m > 0 ? Math.min(v / m, 1) : 0;
  // Spec 092: `cumplida` desde fuera decide color y pulso; sin ella, valor ≥ meta.
  const cumplida = typeof cumplidaExterna === 'boolean' ? cumplidaExterna : m > 0 && v >= m;

  const progreso = useSharedValue(fraccion);
  useEffect(() => {
    progreso.set(reducir ? fraccion : withTiming(fraccion, ANIMACION));
  }, [fraccion, reducir, progreso]);
  // Spec 075: un pulso de luz al pasar a cumplida (nunca al montar ni mientras siga cumplida).
  const brillo = useSharedValue(1);
  // Spec 129: se toma en el primer efecto (al verse), no en el render: en una pestaña preparada oculta el valor puede
  // cambiar antes de mostrarse, y al mostrarse no debe pulsar (como al montar).
  const cumplidaPreviaRef = useRef(null);
  useEffect(() => {
    const antes = cumplidaPreviaRef.current;
    cumplidaPreviaRef.current = cumplida;
    if (antes !== null && cumplida && !antes && !reducir) {
      brillo.set(withSequence(withTiming(0.7, { duration: 200 }), withTiming(1, { duration: 200 })));
    }
  }, [cumplida, reducir, brillo]);
  const estiloAnimado = useAnimatedStyle(() => ({ width: `${progreso.value * 100}%`, opacity: brillo.value }));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={etiquetaAccesible}
      aria-valuemin={m > 0 ? 0 : undefined}
      aria-valuemax={m > 0 ? m : undefined}
      aria-valuenow={m > 0 ? Math.min(v, m) : undefined}
      style={[styles.pista, { height: altura }, style]}
    >
      <Animated.View
        style={[
          styles.relleno,
          { backgroundColor: cumplida ? TOKENS.colors.accent : color || TOKENS.colors.accentWhite },
          estiloAnimado,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  pista: {
    width: '100%',
    borderRadius: TOKENS.radii.xs,
    backgroundColor: TOKENS.colors.trackProgress,
    overflow: 'hidden',
  },
  relleno: { height: '100%', borderRadius: TOKENS.radii.xs },
});
