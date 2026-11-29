/**
 * Anillos del día de Inicio (Spec 076, RF-1; Spec 090 suma Ánimo y Sueño): seis anillos, 3 por fila.
 * Cada anillo es un botón que lleva a su área. Con letra grande y pantalla estrecha, 2 por fila.
 */
import React from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AnilloProgreso, Pulsable, Text } from '../base';
import ContadorAnimado from '../base/ContadorAnimado';
import { TOKENS } from '../../theme/tokens';

const C = TOKENS.colors;

export default function AnillosDelDia({ anillos }) {
  const { fontScale, width } = useWindowDimensions();
  // Con letra grande (desde el 130 %) en pantallas estrechas, 2 por fila para que las etiquetas no se corten.
  const dosPorFila = fontScale >= 1.25 && width < 380;
  return (
    <View style={styles.fila}>
      {anillos.map((a) => (
        <View key={a.clave} style={dosPorFila ? styles.celdaMitad : styles.celda}>
          <Pulsable
            accessibilityRole="button"
            accessibilityLabel={a.etiquetaAccesible}
            onPress={a.onPress}
            haptico="ligero"
            style={styles.pulsable}
          >
            <AnilloProgreso valor={a.valor} meta={a.meta} color={a.color} cumplida={a.cumplida}>
              <Feather name={a.icono} size={20} color={C.textSecondary} />
            </AnilloProgreso>
            {typeof a.cifra === 'number' ? (
              <ContadorAnimado valor={a.cifra} formato={a.formato} style={styles.cifra} numberOfLines={1} />
            ) : (
              <Text style={styles.cifra} numberOfLines={1}>
                {a.cifra}
              </Text>
            )}
            <Text style={styles.etiqueta} numberOfLines={1}>
              {a.etiqueta}
            </Text>
          </Pulsable>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', flexWrap: 'wrap', rowGap: TOKENS.spacing.md },
  celda: { flexBasis: '33.33%', flexGrow: 1, minWidth: 0 },
  celdaMitad: { flexBasis: '50%', flexGrow: 1, minWidth: 0 },
  pulsable: { alignItems: 'center', gap: TOKENS.spacing.xs, minHeight: TOKENS.touchTarget.minSize, paddingVertical: TOKENS.spacing.xs },
  cifra: { ...TOKENS.typography.headline, color: C.textPrimary, fontVariant: ['tabular-nums'], marginTop: TOKENS.spacing.xs },
  etiqueta: { ...TOKENS.typography.label, color: C.textMuted },
});
