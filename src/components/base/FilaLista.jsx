/**
 * Spec 286: fila de lista a todo el ancho, sin caja. Icono opcional, título y detalle, valor a la derecha
 * y flecha si se puede tocar. Línea fina debajo salvo `ultima`. Con letra grande (escala efectiva > 1,2)
 * el valor baja debajo del detalle para no pisarse a 320 px.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from './Texto';
import Pulsable from './Pulsable';
import { TOKENS } from '../../theme/tokens';
import { useEscalaEfectiva } from '../../utils/escalaTexto';

const C = TOKENS.colors;
const T = TOKENS.typography;

// Spec 306 (CA-1): `holgada` iguala la fila de IA (`FilaIA` de BotonIA): mismo alto, hueco e icono.
export default function FilaLista({ titulo, detalle, valor, icono, onPress, etiqueta, ultima = false, holgada = false, style, testID }) {
  const valorAbajo = useEscalaEfectiva() > 1.2;
  const hay = (x) => x !== undefined && x !== null && x !== '';
  const nombre = etiqueta ?? [titulo, detalle, valor].filter(hay).join(', ');
  const hayValor = hay(valor);
  const contenido = (
    <>
      {icono ? <Feather name={icono} size={holgada ? 16 : 20} color={C.textSecondary} /> : null}
      <View style={styles.centro}>
        <Text style={styles.titulo}>{titulo}</Text>
        {detalle ? <Text style={styles.detalle}>{detalle}</Text> : null}
        {hayValor && valorAbajo ? <Text testID="fila-lista-valor" style={styles.detalle}>{valor}</Text> : null}
      </View>
      {hayValor && !valorAbajo ? (
        <Text testID="fila-lista-valor" style={styles.valor}>{valor}</Text>
      ) : null}
      {onPress ? <Feather name="chevron-right" size={18} color={C.textMuted} /> : null}
    </>
  );
  if (onPress) {
    return (
      <Pulsable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={nombre}
        onPress={onPress}
        contenedorStyle={style}
        style={({ pressed }) => [styles.fila, holgada && styles.holgada, !ultima && styles.linea, pressed && styles.pulsada]}
      >
        {contenido}
      </Pulsable>
    );
  }
  return (
    <View testID={testID} accessible accessibilityLabel={nombre} style={[styles.fila, holgada && styles.holgada, !ultima && styles.linea, style]}>
      {contenido}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: {
    minHeight: TOKENS.touchTarget.minHeight,
    paddingVertical: TOKENS.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.ms,
  },
  holgada: { paddingVertical: TOKENS.spacing.md, gap: TOKENS.spacing.sm },
  linea: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.borderDefault },
  pulsada: { backgroundColor: C.surfaceInteractive },
  centro: { flex: 1, minWidth: 0 },
  titulo: { ...T.body, color: C.textPrimary },
  detalle: { ...T.callout, color: C.textSecondary },
  valor: {
    ...T.callout,
    color: C.textSecondary,
    flexShrink: 0,
    maxWidth: '50%',
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
  },
});
