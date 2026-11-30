/**
 * Leyenda del mapa de calor (Spec 104, RF-5): cinco muestras con su texto («Nada» … «Completo») y la
 * línea de las áreas del día. Una sola instancia para Inicio y «Tu año». Para el lector es un solo
 * elemento, con los mismos «nivel N» que dicen las celdas. Con letra grande, las muestras pasan de fila.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../base/Texto';
import { PALETA_NIVELES_VASO, textoAreasDelDia } from '../../utils/waterGlassEngine';
import { TOKENS } from '../../theme/tokens';

const NIVELES = [0, 1, 2, 3, 4];

// Spec 123 (RF-3): `areas` (opcional) son las áreas marcadas; sin ella, las seis, como antes.
export const nombreLeyendaNiveles = (areas) =>
  `Leyenda del mapa: ${NIVELES.map((n) => `nivel ${n}, ${PALETA_NIVELES_VASO[n].leyenda.toLowerCase()}`).join('; ')}. ${textoAreasDelDia(areas)}`;

export default function LeyendaNiveles({ style, areas }) {
  return (
    <View
      style={[styles.contenedor, style]}
      accessible
      role="img"
      accessibilityLabel={nombreLeyendaNiveles(areas)}
      testID="leyenda-niveles"
    >
      <View style={styles.filaMuestras}>
        {NIVELES.map((n) => (
          <View key={`leyenda-${n}`} style={styles.muestra}>
            <View
              testID={`leyenda-cuadro-${n}`}
              style={[styles.cuadro, { backgroundColor: PALETA_NIVELES_VASO[n].fondo, borderColor: PALETA_NIVELES_VASO[n].borde }]}
            />
            <Text style={styles.textoNivel}>{PALETA_NIVELES_VASO[n].leyenda}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.textoAreas}>{textoAreasDelDia(areas)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { alignItems: 'center', gap: TOKENS.spacing.sm },
  filaMuestras: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: TOKENS.spacing.md,
    rowGap: TOKENS.spacing.sm,
  },
  muestra: { alignItems: 'center', gap: TOKENS.spacing.xs },
  cuadro: { width: 16, height: 16, borderRadius: TOKENS.radii.xs, borderWidth: 1 },
  textoNivel: { ...TOKENS.typography.caption, color: TOKENS.colors.textSecondary },
  textoAreas: { ...TOKENS.typography.caption, color: TOKENS.colors.textSecondary, textAlign: 'center' },
});
