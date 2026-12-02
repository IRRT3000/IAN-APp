import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from './Texto';
import { TOKENS } from '../../theme/tokens';

/**
 * Spec 108 (RF-1): bloque general de error (icono y texto). En la web lleva `role="alert"` y
 * `aria-live="assertive"`, así que el lector lo lee en cuanto aparece. En nativo no lleva el rol: ahí lo
 * anuncia el `anunciarError` que ya hace quien lo usa (B3, sin anuncios dobles).
 * Para que el mismo mensaje se vuelva a anunciar en otro intento, quien lo usa le pasa una `key` nueva.
 */
export default function AvisoError({ mensaje, style, estiloTexto, tamanoIcono = 16, testID }) {
  if (!mensaje) return null;
  // `accessible` agrupa el icono y el texto en un solo elemento con el rol.
  const propsWeb = Platform.OS === 'web' ? { accessible: true, accessibilityRole: 'alert', 'aria-live': 'assertive' } : null;
  return (
    <View style={[styles.banner, style]} testID={testID} {...propsWeb}>
      <Feather
        name="alert-circle"
        size={tamanoIcono}
        color={TOKENS.colors.danger}
        style={styles.icono}
        aria-hidden
        importantForAccessibility="no"
      />
      <Text style={[styles.texto, estiloTexto]}>{mensaje}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.dangerBg,
    borderRadius: TOKENS.radii.sm,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: TOKENS.colors.danger,
  },
  icono: {
    marginRight: 8,
  },
  texto: {
    color: TOKENS.colors.danger,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '600',
    flex: 1,
  },
});
