/**
 * Pressable con la micro-interacción común de presión (Spec 038, diseno.md §6.1):
 * escala 0.97 con resorte crítico, sin rebote. Con «reducir movimiento» no escala.
 * `style` puede ser función de `{ pressed }`, igual que en Pressable.
 */
import React from 'react';
import { Pressable } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { usePreferenciaMovimiento } from '../../utils/movimiento';

const RESORTE = { damping: 20, stiffness: 300, overshootClamping: true };

export default function Pulsable({ style, contenedorStyle, onPressIn, onPressOut, disabled, children, ...resto }) {
  const { reducir } = usePreferenciaMovimiento();
  const escala = useSharedValue(1);
  const estiloAnimado = useAnimatedStyle(() => ({ transform: [{ scale: escala.value }] }));

  const alPresionar = (e) => {
    if (!reducir && !disabled) escala.set(withSpring(0.97, RESORTE));
    if (onPressIn) onPressIn(e);
  };
  const alSoltar = (e) => {
    escala.set(reducir ? 1 : withSpring(1, RESORTE));
    if (onPressOut) onPressOut(e);
  };

  return (
    <Animated.View style={[contenedorStyle, estiloAnimado]}>
      <Pressable
        {...resto}
        disabled={disabled}
        style={style}
        onPressIn={alPresionar}
        onPressOut={alSoltar}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
