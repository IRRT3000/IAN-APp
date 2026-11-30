/**
 * Spec 130: el fundido de 180 ms al mostrar una pestaña (antes `entering={FadeIn.duration(180)}` en App), con un valor
 * animado propio en vez de las animaciones de entrada de Reanimated, que en Fabric procesan todo el árbol montado.
 * Empieza en 0 y sube a 1 al montarse (con `visible`) con la misma curva por defecto de `withTiming` que usa FadeIn.
 * Con «reducir movimiento» o «Quitar animaciones» está siempre en 1.
 */
import React, { useEffect } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { usePreferenciaMovimiento } from '../../utils/movimiento';

const DURACION = 180;

export default function FundidoPestana({ visible, style, children }) {
  const { reducir } = usePreferenciaMovimiento();
  const opacidad = useSharedValue(reducir ? 1 : 0);

  useEffect(() => {
    // Los efectos de una pestaña oculta no corren: este arranca al mostrarse.
    if (!visible) return undefined;
    // Sin limpieza: una pestaña que se deja se desmonta (Spec 129, RF-8), así que nunca vuelve a ocultarse.
    opacidad.value = reducir ? 1 : withTiming(1, { duration: DURACION });
  }, [visible, reducir, opacidad]);

  const estiloAnimado = useAnimatedStyle(() => ({ opacity: opacidad.value }));
  return <Animated.View style={[style, estiloAnimado]}>{children}</Animated.View>;
}
