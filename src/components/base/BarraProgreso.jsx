/**
 * Barra de progreso (Spec 038, diseno.md §3). Blanca en curso y verde (accent) al llegar a la meta.
 * Sin anillos: sin SVG son frágiles en web y con letra grande.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { TOKENS } from '../../theme/tokens';

export default function BarraProgreso({ valor = 0, meta = 0, etiquetaAccesible, altura = 6, style }) {
  const v = Math.max(0, Number(valor) || 0);
  const m = Math.max(0, Number(meta) || 0);
  const fraccion = m > 0 ? Math.min(v / m, 1) : 0;
  const cumplida = m > 0 && v >= m;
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
      <View
        style={[
          styles.relleno,
          { width: `${fraccion * 100}%`, backgroundColor: cumplida ? TOKENS.colors.accent : TOKENS.colors.accentWhite },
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
