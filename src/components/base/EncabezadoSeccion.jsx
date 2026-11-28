/**
 * Encabezado de sección (Spec 038, diseno.md §3): etiqueta en mayúsculas y un enlace opcional.
 */
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Texto';
import { TOKENS } from '../../theme/tokens';

export default function EncabezadoSeccion({ etiqueta, accion, style }) {
  return (
    <View style={[styles.fila, style]}>
      <Text accessibilityRole="header" style={styles.etiqueta} numberOfLines={1}>
        {etiqueta}
      </Text>
      {accion ? (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={accion.etiqueta ?? accion.texto}
          onPress={accion.onPress}
          hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
          style={({ pressed }) => [styles.enlace, pressed && styles.enlacePulsado]}
        >
          <Text style={styles.textoEnlace}>{accion.texto}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: TOKENS.touchTarget.minSize,
    marginBottom: TOKENS.spacing.sm,
  },
  etiqueta: { ...TOKENS.typography.label, color: TOKENS.colors.textMuted, flexShrink: 1 },
  enlace: { minHeight: TOKENS.touchTarget.minSize, justifyContent: 'center', marginLeft: TOKENS.spacing.ms },
  enlacePulsado: { opacity: 0.72 },
  textoEnlace: { ...TOKENS.typography.callout, fontWeight: '600', color: TOKENS.colors.textPrimary },
});
