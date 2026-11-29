/**
 * Botón cuadrado de 44 pt con un icono para sumar o restar un paso (Specs 084 y 088).
 */
import React from 'react';
import { StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Pulsable from './Pulsable';
import { TOKENS } from '../../theme/tokens';

export default function BotonPaso({ icono, etiqueta, deshabilitado, onPress }) {
  return (
    <Pulsable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      aria-disabled={deshabilitado || undefined}
      disabled={deshabilitado}
      haptico="ligero"
      onPress={onPress}
      style={[styles.paso, deshabilitado && styles.pasoDeshabilitado]}
    >
      <Feather name={icono} size={16} color={deshabilitado ? TOKENS.colors.textMuted : TOKENS.colors.textPrimary} />
    </Pulsable>
  );
}

const styles = StyleSheet.create({
  paso: {
    width: TOKENS.touchTarget.minSize,
    height: TOKENS.touchTarget.minSize,
    borderRadius: TOKENS.radii.md,
    borderWidth: TOKENS.borders.width,
    borderColor: TOKENS.colors.borderStrong,
    backgroundColor: TOKENS.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pasoDeshabilitado: { opacity: 0.5 },
});
