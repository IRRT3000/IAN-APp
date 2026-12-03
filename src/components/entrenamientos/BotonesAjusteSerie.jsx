/**
 * Botones ± de una serie de la sesión en vivo (Spec 120, RF-2): «−2,5 kg»/«+2,5 kg» en el peso y «−1 rep»/«+1 rep»
 * en las reps. Cada uno mide al menos 44 de alto y su nombre accesible dice qué hace y a qué serie.
 * En nativo van en la barra de encima del teclado; en la web, debajo de la serie del campo enfocado (Spec 234).
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Boton from '../base/Boton';
import { TOKENS } from '../../theme/tokens';

const NBSP = ' ';

/** Textos de los dos botones según el campo. Spec 275 (CA-10): en una serie en segundos, «±5 s». */
export function textosAjuste(campo, serie, { segundos = false } = {}) {
  const unidad = campo === 'peso' ? `2,5${NBSP}kg` : segundos ? `5${NBSP}s` : `1${NBSP}rep`;
  // Spec 108: el nombre empieza por el texto visible (mismo NBSP y signo menos U+2212).
  return {
    menos: { texto: `−${unidad}`, etiqueta: `−${unidad}: restar a la serie ${serie}` },
    mas: { texto: `+${unidad}`, etiqueta: `+${unidad}: sumar a la serie ${serie}` },
  };
}

export default function BotonesAjusteSerie({ campo, serie, segundos = false, onAjustar, estirar = false, style, testID }) {
  if (!campo || !serie) return null;
  const { menos, mas } = textosAjuste(campo, serie, { segundos });
  return (
    <View style={[styles.fila, style]} testID={testID}>
      <Boton
        variante="secundario"
        texto={menos.texto}
        etiqueta={menos.etiqueta}
        onPress={() => onAjustar?.(-1)}
        style={estirar ? styles.estirado : null}
      />
      <Boton
        variante="secundario"
        texto={mas.texto}
        etiqueta={mas.etiqueta}
        onPress={() => onAjustar?.(1)}
        style={estirar ? styles.estirado : null}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: TOKENS.spacing.sm },
  estirado: { flex: 1 },
});
