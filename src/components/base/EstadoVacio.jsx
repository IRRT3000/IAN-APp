/**
 * Estado vacío (Spec 038, diseno.md §3): icono, una frase y un botón opcional.
 * Spec 166 (CA-1): bloque alineado a la izquierda con borde discontinuo de 1 px, icono de 20 px junto a la
 * frase (sin círculo) y, si se pide, una vista previa estática de 0 a 3 filas con la forma del dato real.
 * La vista previa y el icono van ocultos al lector: lo que se lee es la frase (CA-4).
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from './Texto';
import Boton from './Boton';
import { TOKENS } from '../../theme/tokens';

const MAX_FILAS = 3;
const ATRIBUTOS_OCULTO = {
  'aria-hidden': true,
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
};

/** Número de filas fantasma entre 0 y 3; cualquier valor no válido cuenta como 0. */
export const filasVistaPrevia = (n) => {
  const v = Math.floor(Number(n));
  return Number.isFinite(v) ? Math.max(0, Math.min(MAX_FILAS, v)) : 0;
};

export default function EstadoVacio({ icono = 'inbox', frase, boton, vistaPrevia = 0, style }) {
  const filas = filasVistaPrevia(vistaPrevia);
  return (
    <View style={[styles.contenedor, style]}>
      <View style={styles.cabecera}>
        <View style={styles.icono} {...ATRIBUTOS_OCULTO}>
          <Feather name={icono} size={20} color={TOKENS.colors.textMuted} />
        </View>
        <Text style={styles.frase}>{frase}</Text>
      </View>
      {filas > 0 ? (
        <View style={styles.vistaPrevia} testID="estado-vacio-vista-previa" {...ATRIBUTOS_OCULTO}>
          {Array.from({ length: filas }, (_, i) => (
            <View key={i} style={styles.filaFantasma} testID="estado-vacio-fila">
              <View style={styles.barraGruesa} />
              <View style={styles.barraFina} />
            </View>
          ))}
        </View>
      ) : null}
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
    borderWidth: TOKENS.borders.width,
    borderStyle: 'dashed',
    borderColor: TOKENS.colors.borderDefault,
    borderRadius: TOKENS.radii.lg,
    padding: TOKENS.spacing.md,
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
  vistaPrevia: { marginTop: TOKENS.spacing.md, gap: TOKENS.spacing.ms },
  filaFantasma: { gap: TOKENS.spacing.sm },
  barraGruesa: {
    height: TOKENS.spacing.ms,
    width: '60%',
    borderRadius: TOKENS.radii.xs,
    backgroundColor: TOKENS.colors.surfaceElevated,
  },
  barraFina: {
    height: TOKENS.spacing.sm,
    width: '35%',
    borderRadius: TOKENS.radii.xs,
    backgroundColor: TOKENS.colors.surfaceElevated,
  },
  boton: { marginTop: TOKENS.spacing.md, alignSelf: 'flex-start' },
});
