/**
 * Fila de 2–3 métricas con divisores (Spec 038, diseno.md §3).
 * Con letra grande (fontScale > 1.2) envuelve a dos columnas y quita los divisores.
 */
import React from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Metrica from './Metrica';
import { TOKENS } from '../../theme/tokens';

export default function FilaMetricas({ items = [], conDivisores = true, tamano = 'M', style }) {
  const { fontScale } = useWindowDimensions();
  const compacta = fontScale > 1.2;
  return (
    <View style={[styles.fila, compacta && styles.filaEnvuelta, style]}>
      {items.map((item, idx) => (
        <React.Fragment key={item.clave ?? item.etiqueta}>
          {conDivisores && !compacta && idx > 0 ? <View style={styles.divisor} /> : null}
          <View style={[styles.celda, compacta && styles.celdaMitad]}>
            <Metrica tamano={tamano} {...item} />
            {item.pie ?? null}
          </View>
        </React.Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', gap: TOKENS.spacing.ms },
  filaEnvuelta: { flexWrap: 'wrap', rowGap: TOKENS.spacing.md },
  celda: { flex: 1, minWidth: 0 },
  celdaMitad: { flexBasis: '45%', flexGrow: 1 },
  divisor: { width: TOKENS.borders.width, alignSelf: 'stretch', backgroundColor: TOKENS.colors.borderSubtle },
});
