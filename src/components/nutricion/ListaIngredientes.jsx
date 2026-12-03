/**
 * Ingredientes de una comida con ajuste de gramos (Spec 084, RF-4). Presentacional: `onCambiar(listaNueva, listaAnterior)`.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BotonPaso, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import {
  GRAMOS_MAX,
  GRAMOS_MIN,
  PASO_GRAMOS,
  cifrasDe,
  escalarIngrediente,
  nombreUnidad,
  unidadDe,
} from '../../utils/ingredientes';

export default function ListaIngredientes({ ingredientes, onCambiar, style }) {
  if (!Array.isArray(ingredientes) || ingredientes.length === 0) return null;

  const cambiar = (indice, delta) => {
    const nueva = ingredientes.map((ing, i) => (i === indice ? escalarIngrediente(ing, ing.gramos + delta) : ing));
    onCambiar?.(nueva, ingredientes);
  };

  return (
    <View style={style}>
      <Text style={styles.titulo} accessibilityRole="header" aria-level={2}>
        {ingredientes.some((ing) => unidadDe(ing) === 'ml')
          ? 'Ingredientes (ajusta las cantidades)'
          : 'Ingredientes (ajusta los gramos)'}
      </Text>
      {ingredientes.map((ing, indice) => {
        const kcal = Math.round(cifrasDe(ing).calorias);
        return (
          <View key={ing.id} style={styles.fila}>
            <View style={styles.textos} accessible accessibilityLabel={`${ing.nombre}: ${ing.gramos} ${nombreUnidad(ing)}, ${kcal} kilocalorías`}>
              <Text style={styles.nombre} numberOfLines={2}>
                {ing.nombre}
              </Text>
              <Text style={styles.detalle}>{`${ing.gramos} ${unidadDe(ing)} · ${kcal} kcal`}</Text>
            </View>
            <BotonPaso
              icono="minus"
              etiqueta={`Quitar ${PASO_GRAMOS} ${nombreUnidad(ing)} de ${ing.nombre}`}
              deshabilitado={ing.gramos <= GRAMOS_MIN}
              onPress={() => cambiar(indice, -PASO_GRAMOS)}
            />
            <BotonPaso
              icono="plus"
              etiqueta={`Sumar ${PASO_GRAMOS} ${nombreUnidad(ing)} de ${ing.nombre}`}
              deshabilitado={ing.gramos >= GRAMOS_MAX}
              onPress={() => cambiar(indice, PASO_GRAMOS)}
            />
          </View>
        );
      })}
    </View>
  );
}

const C = TOKENS.colors;
const T = TOKENS.typography;

const styles = StyleSheet.create({
  titulo: { ...T.label, color: C.textMuted, marginBottom: TOKENS.spacing.sm },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.sm,
    paddingVertical: TOKENS.spacing.xs,
    borderBottomWidth: TOKENS.borders.width,
    borderBottomColor: C.borderDefault,
  },
  textos: { flex: 1 },
  nombre: { ...T.callout, color: C.textPrimary },
  detalle: { ...T.callout, color: C.textSecondary, fontVariant: ['tabular-nums'] },
});
