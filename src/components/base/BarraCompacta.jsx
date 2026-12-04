/**
 * Spec 287: barra fija y baja con el nombre de la pestaña y su acción. Aparece con un fundido corto
 * cuando el título grande sale de la vista; oculta no se puede tocar ni la lee el lector de pantalla.
 */
import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { Text } from './Texto';
import Pulsable from './Pulsable';
import { TOKENS } from '../../theme/tokens';
import { usePreferenciaMovimiento } from '../../utils/movimiento';

const C = TOKENS.colors;

export default function BarraCompacta({ titulo, visible, accion, style }) {
  const { reducir } = usePreferenciaMovimiento();
  const opacidad = useSharedValue(visible ? 1 : 0);
  const estiloAnimado = useAnimatedStyle(() => ({ opacity: opacidad.value }));

  useEffect(() => {
    opacidad.set(reducir ? (visible ? 1 : 0) : withTiming(visible ? 1 : 0, { duration: 180 }));
  }, [visible, reducir, opacidad]);

  return (
    <Animated.View
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
      aria-hidden={!visible}
      style={[styles.barra, estiloAnimado, style]}
    >
      <Text accessibilityRole="header" aria-level={2} numberOfLines={1} style={styles.titulo}>
        {titulo}
      </Text>
      {accion ? (
        <Pulsable
          accessibilityRole="button"
          accessibilityLabel={accion.etiqueta}
          // En la web, el Pressable de RNW pone tabIndex 0 si no se le da otro: oculta, -1 la saca del orden de Tab.
          focusable={visible}
          tabIndex={visible ? 0 : -1}
          onPress={accion.onPress}
          style={({ pressed }) => [styles.accion, pressed && styles.accionPulsada]}
        >
          <Feather name={accion.icono} size={20} color={C.textPrimary} />
        </Pulsable>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  barra: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
    minHeight: TOKENS.touchTarget.barHeight,
    paddingHorizontal: TOKENS.layout.screenMargin,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.canvas,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.borderDefault,
  },
  titulo: { ...TOKENS.typography.headline, color: C.textPrimary, flex: 1 },
  accion: {
    width: TOKENS.touchTarget.iconButtonSize,
    height: TOKENS.touchTarget.iconButtonSize,
    borderRadius: TOKENS.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accionPulsada: { backgroundColor: C.surfaceInteractive },
});
