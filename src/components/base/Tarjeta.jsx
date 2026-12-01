/**
 * Tarjeta del sistema de diseño v2 (Spec 038, diseno.md §3). En OLED la elevación es borde, no sombra.
 * Variantes: base, plana (sin caja) y destacada (una por pantalla).
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Pulsable from './Pulsable';
import { TOKENS } from '../../theme/tokens';

export default function Tarjeta({ variante = 'base', onPress, etiqueta, children, style, testID }) {
  const estilo = [styles.comun, styles[variante] ?? styles.base];
  if (typeof onPress === 'function') {
    return (
      <Pulsable
        accessibilityRole="button"
        accessibilityLabel={etiqueta}
        testID={testID}
        onPress={onPress}
        haptico="ligero"
        style={({ pressed }) => [estilo, pressed && variante !== 'plana' && styles.pulsada, style]}
      >
        {children}
      </Pulsable>
    );
  }
  return (
    <View testID={testID} style={[estilo, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  comun: { borderRadius: TOKENS.radii.lg },
  base: {
    backgroundColor: TOKENS.colors.surface,
    borderWidth: TOKENS.borders.width,
    borderColor: TOKENS.colors.borderDefault,
    padding: TOKENS.layout.cardPadding,
  },
  plana: { padding: 0 },
  destacada: {
    backgroundColor: TOKENS.colors.surface,
    borderWidth: TOKENS.borders.width,
    borderColor: TOKENS.colors.borderStrong,
    padding: TOKENS.layout.cardPadding,
  },
  pulsada: { backgroundColor: TOKENS.colors.surfaceElevated },
});
