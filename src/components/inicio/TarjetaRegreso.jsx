/**
 * «Bienvenido de vuelta» (Spec 116, RF-2): lo ya conseguido, debajo del saludo de Siguiente acción.
 * Solo logros reales (nunca un cero ni un reproche). «Gracias» la cierra hasta el siguiente regreso.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Boton, EncabezadoSeccion, Tarjeta, Text } from '../base';
import { TOKENS } from '../../theme/tokens';

const C = TOKENS.colors;
const T = TOKENS.typography;
export const TITULO_REGRESO = 'Esto ya lo lograste';

export default function TarjetaRegreso({ logros = [], onGracias }) {
  if (!Array.isArray(logros) || logros.length === 0) return null;
  return (
    <Tarjeta>
      <View role="region" aria-label={TITULO_REGRESO} testID="tarjeta-regreso">
        <EncabezadoSeccion etiqueta={`${TITULO_REGRESO}:`} style={styles.encabezado} />
        {logros.map((logro) => (
          <View key={logro} style={styles.fila}>
            <Feather name="check" size={16} color={C.textSecondary} style={styles.icono} aria-hidden />
            <Text style={styles.logro}>{logro}</Text>
          </View>
        ))}
        <Boton
          variante="fantasma"
          texto="Gracias"
          etiqueta="Gracias, cerrar lo que ya lograste"
          onPress={onGracias}
          style={styles.boton}
        />
      </View>
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  encabezado: { minHeight: 0, marginBottom: TOKENS.spacing.sm },
  fila: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: TOKENS.spacing.xs },
  icono: { marginRight: TOKENS.spacing.sm, marginTop: 2 },
  logro: { ...T.callout, color: C.textPrimary, flexShrink: 1 },
  boton: { alignSelf: 'flex-start', marginTop: TOKENS.spacing.sm },
});
