/**
 * Spec 273b (CA-6 y CA-7): aviso de Live Mode cuando las filas son la sugerencia de «Mi próxima sesión».
 * Sin lógica: Live Mode decide cuándo se ve. Sin `onUsarUltimaVez` (no hay última vez), solo el texto.
 * Spec 275 (CA-7): con `accion` (`{ texto, icono, onPress }`), ese botón en lugar de «Usar lo de la última vez».
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../base/Texto';
import Boton from '../base/Boton';
import { TOKENS } from '../../theme/tokens';

const C = TOKENS.colors;
const T = TOKENS.typography;

export default function AvisoSugerencia({ texto, onUsarUltimaVez = null, accion = null }) {
  return (
    <View style={styles.caja} testID="aviso-sugerencia">
      <Text style={styles.texto}>{texto}</Text>
      {accion ? (
        <Boton variante="secundario" icono={accion.icono} texto={accion.texto} onPress={accion.onPress} style={styles.boton} />
      ) : typeof onUsarUltimaVez === 'function' ? (
        <Boton
          variante="secundario"
          icono="rotate-ccw"
          texto="Usar lo de la última vez"
          onPress={onUsarUltimaVez}
          style={styles.boton}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  caja: {
    alignItems: 'flex-start',
    marginBottom: TOKENS.spacing.md,
    borderLeftWidth: TOKENS.borders.widthFocus,
    borderLeftColor: C.borderStrong,
    paddingLeft: TOKENS.spacing.md,
  },
  texto: { ...T.callout, color: C.textSecondary },
  boton: { marginTop: TOKENS.spacing.sm },
});
