/**
 * Selector «Momento del día» (Spec 071): Desayuno, Comida, Cena o Snack, en la pantalla de guardar.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Chip } from '../base';
import { TIPOS_COMIDA } from '../../utils/momentoComida';
import { vibrarSeleccionBascula } from '../../services/haptics';
import { TOKENS } from '../../theme/tokens';

export default function SelectorMomento({ valor, onCambiar, style }) {
  return (
    <View style={[styles.fila, style]} accessibilityRole="radiogroup" accessibilityLabel="Momento del día">
      {TIPOS_COMIDA.map((tipo) => (
        <Chip
          key={tipo}
          etiqueta={tipo}
          etiquetaAccesible={`Momento del día: ${tipo}`}
          seleccionado={valor === tipo}
          onPress={() => {
            vibrarSeleccionBascula();
            onCambiar?.(tipo);
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm },
});
