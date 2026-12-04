/**
 * Selector «Momento del día» (Spec 071): Desayuno, Comida, Snack o Cena, en la pantalla de guardar.
 * Spec 312 (CA-6): mismo orden que la lista del día (`ORDEN_MOMENTO_DIA`).
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Chip } from '../base';
import { ORDEN_MOMENTO_DIA } from '../../utils/momentoComida';
import { vibrarSeleccionBascula } from '../../services/haptics';
import { TOKENS } from '../../theme/tokens';

export default function SelectorMomento({ valor, onCambiar, style }) {
  return (
    <View style={[styles.fila, style]} accessibilityRole="radiogroup" accessibilityLabel="Momento del día">
      {ORDEN_MOMENTO_DIA.map((tipo) => (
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
