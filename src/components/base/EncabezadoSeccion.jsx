/**
 * Encabezado de sección (Spec 038, diseno.md §3): etiqueta en mayúsculas y una acción opcional.
 * Spec 105c: la acción tiene rol `button`; en RNW un `link` sin `href` no responde a Enter.
 */
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Texto';
import { TOKENS } from '../../theme/tokens';

export default function EncabezadoSeccion({ etiqueta, etiquetaAccesible, accion, style }) {
  return (
    <View style={[styles.fila, style]}>
      <Text accessibilityRole="header" aria-level={2} accessibilityLabel={etiquetaAccesible} style={styles.etiqueta} numberOfLines={2}>
        {etiqueta}
      </Text>
      {accion ? (
        <Pressable
          accessibilityRole="button"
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
