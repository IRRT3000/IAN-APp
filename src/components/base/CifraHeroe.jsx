/**
 * Spec 286: la cifra principal de una pantalla (`metricXL`), su unidad al lado y una línea de contexto
 * debajo. Un solo nodo accesible. Con `cumplida`, la cifra va en salvia con un check. Con `onPress`, botón.
 */
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from './Texto';
import Pulsable from './Pulsable';
import { TOKENS } from '../../theme/tokens';

const C = TOKENS.colors;
const T = TOKENS.typography;

export default function CifraHeroe({ valor, unidad, contexto, cumplida = false, etiquetaAccesible, onPress, style, testID }) {
  const nombre =
    etiquetaAccesible ??
    `${valor ?? ''}${unidad ? ' ' + unidad : ''}${contexto ? ', ' + contexto : ''}${cumplida ? ', meta cumplida' : ''}`;
  const contenido = (
    <>
      <View style={styles.fila}>
        <Text style={[styles.cifra, cumplida && styles.cifraCumplida]}>{valor}</Text>
        {cumplida ? <Feather name="check" size={20} color={C.accent} style={styles.check} /> : null}
        {unidad ? <Text style={styles.unidad}>{unidad}</Text> : null}
      </View>
      {contexto ? <Text style={styles.contexto}>{contexto}</Text> : null}
    </>
  );
  if (onPress) {
    return (
      <Pulsable testID={testID} accessibilityRole="button" accessibilityLabel={nombre} onPress={onPress} contenedorStyle={style}>
        {contenido}
      </Pulsable>
    );
  }
  return (
    // Spec 295 (CA-8): en la web RNW descarta el rol «text»; `role="img"` sí llega al DOM y deja leer la etiqueta.
    <View
      testID={testID}
      accessible
      {...(Platform.OS === 'web' ? { role: 'img' } : { accessibilityRole: 'text' })}
      accessibilityLabel={nombre}
      style={style}
    >
      {contenido}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' },
  cifra: { ...T.metricXL, color: C.textPrimary },
  cifraCumplida: { color: C.accent },
  check: { marginLeft: TOKENS.spacing.xs },
  unidad: { ...T.headline, color: C.textSecondary, marginLeft: TOKENS.spacing.sm },
  contexto: { ...T.callout, color: C.textSecondary, marginTop: TOKENS.spacing.xs },
});
