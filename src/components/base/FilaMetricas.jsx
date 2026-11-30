/**
 * Fila de 2–3 métricas con divisores (Spec 038, diseno.md §3).
 * Con letra grande (escala > 1,2) envuelve a dos columnas y quita los divisores.
 * `columnas={2}` (Spec 068): rejilla fija de 2 columnas sin divisores; solo pasa a una columna
 * si la letra es de 1,3 o más (Spec 137) y la ventana mide menos de 340 dp. En ese modo no aplica la regla anterior.
 * Spec 105g: la escala es la efectiva (letra del sistema × tamaño de texto de la app, `useEscalaEfectiva`),
 * no solo `fontScale`, para que con «Más grande» las etiquetas no se corten.
 */
import React from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { useEscalaEfectiva } from '../../utils/escalaTexto';
import Metrica from './Metrica';
import { TOKENS } from '../../theme/tokens';

export default function FilaMetricas({ items = [], conDivisores = true, tamano = 'M', columnas, style }) {
  const { width } = useWindowDimensions();
  const escala = useEscalaEfectiva();
  if (columnas === 2) {
    // Spec 137 (W5): «Más grande» (1,3) también cuenta; a 320 px «Empiezas» no cabía en media tarjeta.
    const unaColumna = escala >= 1.3 && width < 340;
    return (
      <View style={[styles.rejilla, style]}>
        {items.map((item) => (
          <View key={item.clave ?? item.etiqueta} style={unaColumna ? styles.celdaCompleta : styles.celdaRejilla}>
            <Metrica tamano={tamano} {...item} />
            {item.pie ?? null}
          </View>
        ))}
      </View>
    );
  }
  // Revisión 105g: bajo 360 de ancho, tres columnas parten «EJERCICIOS» a mitad de palabra.
  const compacta = escala > 1.2 || width < 360;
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
  rejilla: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: TOKENS.layout.cardGap,
    rowGap: TOKENS.spacing.md,
  },
  celdaRejilla: { flexBasis: '47%', flexGrow: 1, minWidth: 0 },
  celdaCompleta: { flexBasis: '100%', minWidth: 0 },
  divisor: { width: TOKENS.borders.width, alignSelf: 'stretch', backgroundColor: TOKENS.colors.borderSubtle },
});
