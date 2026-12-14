import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { TOKENS } from '../../theme/tokens';
import { usePreferenciaMovimiento } from '../../utils/movimiento';

const { barras, anillos } = TOKENS.maqueta;
const ANIMACION = { duration: 300, easing: Easing.out(Easing.quad) };

export default function BarraMetaNutricion({ valor, meta, color, altura, etiqueta, cumplida = false, brillo, style }) {
  const { reducir } = usePreferenciaMovimiento();
  const maximo = Math.max(0, Number(meta) || 0);
  const actual = Math.min(maximo, Math.max(0, Number(valor) || 0));
  const fraccion = maximo ? actual / maximo : 0;
  const progreso = useSharedValue(fraccion);
  useEffect(() => {
    progreso.set(reducir ? fraccion : withTiming(fraccion, ANIMACION));
  }, [fraccion, progreso, reducir]);
  const opacidad = useSharedValue(1);
  const cumplidaPrevia = useRef(cumplida);
  useEffect(() => {
    if (cumplida && !cumplidaPrevia.current && !reducir) {
      opacidad.set(withSequence(withTiming(0.7, { duration: 200 }), withTiming(1, { duration: 200 })));
    }
    cumplidaPrevia.current = cumplida;
  }, [cumplida, opacidad, reducir]);
  const avance = useAnimatedStyle(() => ({ width: `${progreso.value * 100}%`, opacity: opacidad.value }));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={etiqueta}
      aria-valuemin={maximo ? 0 : undefined}
      aria-valuemax={maximo || undefined}
      aria-valuenow={maximo ? actual : undefined}
      style={[
        style,
        styles.pista,
        { height: altura, backgroundColor: TOKENS.colors.maqueta.pista },
        brillo && { boxShadow: [{ offsetX: 0, offsetY: 0, blurRadius: anillos.brilloRadio, color: brillo }] },
      ]}
    >
      <Animated.View style={[styles.relleno, { backgroundColor: color }, avance]} />
    </View>
  );
}

const styles = StyleSheet.create({
  pista: { width: '100%', borderRadius: barras.radio },
  relleno: { height: '100%', borderRadius: barras.radio },
});
