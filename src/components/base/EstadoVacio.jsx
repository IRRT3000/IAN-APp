/**
 * Estado vacío (Spec 038, diseno.md §3): icono, una frase y un botón opcional.
 * Spec 166 (CA-1): bloque alineado a la izquierda con borde discontinuo de 1 px, icono de 20 px junto a la
 * frase (sin círculo). Spec 304 (CA-1): sin vista previa de filas fantasma.
 * El icono va oculto al lector: lo que se lee es la frase (CA-4).
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from './Texto';
import Boton from './Boton';
import { TOKENS } from '../../theme/tokens';

const ATRIBUTOS_OCULTO = {
  'aria-hidden': true,
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
};

export default function EstadoVacio({ icono = 'inbox', frase, boton, style }) {
  return (
    <View style={[styles.contenedor, style]}>
      <View style={styles.cabecera}>
        <View style={styles.icono} {...ATRIBUTOS_OCULTO}>
          <Feather name={icono} size={20} color={TOKENS.colors.textMuted} />
        </View>
        <Text style={styles.frase}>{frase}</Text>
      </View>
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
  contenedor: {
    alignItems: 'stretch',
    // Spec 295 (CA-3): sin borde punteado ni radio; solo el aire vertical.
    paddingVertical: TOKENS.spacing.md,
  },
  cabecera: { flexDirection: 'row', alignItems: 'flex-start' },
  // El alto del icono acompaña la primera línea de la frase (lineHeight 24 de `body`).
  icono: { height: TOKENS.typography.body.lineHeight, justifyContent: 'center', marginRight: TOKENS.spacing.ms },
  frase: {
    ...TOKENS.typography.body,
    color: TOKENS.colors.textSecondary,
    flex: 1,
    flexShrink: 1,
  },
  boton: { marginTop: TOKENS.spacing.md, alignSelf: 'flex-start' },
});
