/**
 * Spec 286: línea fina decorativa entre filas o bloques, con sangría opcional. No se anuncia.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { TOKENS } from '../../theme/tokens';

export default function Separador({ sangria, style }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.linea, { marginLeft: sangria ?? 0 }, style]}
    />
  );
}

const styles = StyleSheet.create({
  linea: { height: StyleSheet.hairlineWidth, backgroundColor: TOKENS.colors.borderDefault },
});
