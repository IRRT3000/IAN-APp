/**
 * Estado vacío (Spec 038, diseno.md §3): icono, una frase y un botón opcional. Sin caja propia.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from './Texto';
import Boton from './Boton';
import { TOKENS } from '../../theme/tokens';

export default function EstadoVacio({ icono = 'inbox', frase, boton, style }) {
  return (
    <View style={[styles.contenedor, style]}>
      <View style={styles.circulo} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Feather name={icono} size={28} color={TOKENS.colors.textMuted} />
      </View>
      <Text style={styles.frase}>{frase}</Text>
      {boton ? (
        <Boton
          variante="secundario"
          tamano="mediano"
          icono={boton.icono}
          texto={boton.texto}
          onPress={boton.onPress}
          style={styles.boton}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { alignItems: 'center', paddingVertical: TOKENS.spacing.xl },
  circulo: {
    width: 56,
    height: 56,
    borderRadius: TOKENS.radii.pill,
    backgroundColor: TOKENS.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  frase: {
    ...TOKENS.typography.body,
    color: TOKENS.colors.textSecondary,
    textAlign: 'center',
    maxWidth: 280,
    marginTop: TOKENS.spacing.md,
  },
  boton: { marginTop: TOKENS.spacing.md },
});
