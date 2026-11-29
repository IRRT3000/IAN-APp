/**
 * Chip seleccionable (Spec 038, diseno.md §3). El grupo que lo contiene lleva rol radiogroup.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from './Texto';
import Pulsable from './Pulsable';
import { TOKENS } from '../../theme/tokens';

const C = TOKENS.colors;

export default function Chip({ etiqueta, etiquetaAccesible, seleccionado = false, onPress, icono, rol = 'radio', style }) {
  const colorTexto = seleccionado ? C.textInverse : C.textSecondary;
  return (
    <Pulsable
      accessibilityRole={rol}
      accessibilityLabel={etiquetaAccesible ?? etiqueta}
      // aria-checked solo tiene sentido en radio y checkbox; en un botón TalkBack leería «no marcado».
      aria-checked={rol === 'radio' || rol === 'checkbox' ? seleccionado : undefined}
      onPress={onPress}
      contenedorStyle={style}
      style={({ pressed }) => [
        styles.chip,
        seleccionado ? styles.activo : styles.inactivo,
        pressed && !seleccionado && styles.pulsado,
      ]}
    >
      <View style={styles.fila}>
        {icono ? <Feather name={icono} size={14} color={colorTexto} /> : null}
        <Text numberOfLines={1} style={[styles.texto, { color: colorTexto }]}>
          {etiqueta}
        </Text>
      </View>
    </Pulsable>
  );
}

const styles = StyleSheet.create({
  chip: {
    // Spec 105c: objetivo táctil de 44 (antes 36 con hitSlop vertical).
    minHeight: TOKENS.touchTarget.minSize,
    paddingHorizontal: TOKENS.spacing.ms,
    borderRadius: TOKENS.radii.md,
    borderWidth: TOKENS.borders.width,
    justifyContent: 'center',
  },
  inactivo: { backgroundColor: C.surfaceElevated, borderColor: C.borderStrong },
  activo: { backgroundColor: C.accentWhite, borderColor: C.accentWhite },
  pulsado: { backgroundColor: C.surfaceInteractive },
  fila: { flexDirection: 'row', alignItems: 'center', gap: TOKENS.spacing.sm },
  texto: { ...TOKENS.typography.callout, fontWeight: '600' },
});
