/**
 * Ingredientes de una comida con ajuste de gramos (Spec 084, RF-4). Presentacional: `onCambiar(listaNueva, listaAnterior)`.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Pulsable, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { GRAMOS_MAX, GRAMOS_MIN, PASO_GRAMOS, cifrasDe, escalarIngrediente } from '../../utils/ingredientes';

function BotonPaso({ icono, etiqueta, deshabilitado, onPress }) {
  return (
    <Pulsable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      aria-disabled={deshabilitado || undefined}
      disabled={deshabilitado}
      haptico="ligero"
      onPress={onPress}
      style={[styles.paso, deshabilitado && styles.pasoDeshabilitado]}
    >
      <Feather name={icono} size={16} color={deshabilitado ? TOKENS.colors.textMuted : TOKENS.colors.textPrimary} />
    </Pulsable>
  );
}

export default function ListaIngredientes({ ingredientes, onCambiar, style }) {
  if (!Array.isArray(ingredientes) || ingredientes.length === 0) return null;

  const cambiar = (indice, delta) => {
    const nueva = ingredientes.map((ing, i) => (i === indice ? escalarIngrediente(ing, ing.gramos + delta) : ing));
    onCambiar?.(nueva, ingredientes);
  };

  return (
    <View style={style}>
      <Text style={styles.titulo} accessibilityRole="header">
        INGREDIENTES (AJUSTA LOS GRAMOS)
      </Text>
      {ingredientes.map((ing, indice) => {
        const kcal = Math.round(cifrasDe(ing).calorias);
        return (
          <View key={ing.id} style={styles.fila}>
            <View style={styles.textos} accessible accessibilityLabel={`${ing.nombre}: ${ing.gramos} gramos, ${kcal} kilocalorías`}>
              <Text style={styles.nombre} numberOfLines={2}>
                {ing.nombre}
              </Text>
              <Text style={styles.detalle}>{`${ing.gramos} g · ${kcal} kcal`}</Text>
            </View>
            <BotonPaso
              icono="minus"
              etiqueta={`Quitar ${PASO_GRAMOS} gramos de ${ing.nombre}`}
              deshabilitado={ing.gramos <= GRAMOS_MIN}
              onPress={() => cambiar(indice, -PASO_GRAMOS)}
            />
            <BotonPaso
              icono="plus"
              etiqueta={`Sumar ${PASO_GRAMOS} gramos de ${ing.nombre}`}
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
  paso: {
    width: TOKENS.touchTarget.minSize,
    height: TOKENS.touchTarget.minSize,
    borderRadius: TOKENS.radii.md,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderStrong,
    backgroundColor: C.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pasoDeshabilitado: { opacity: 0.5 },
});
