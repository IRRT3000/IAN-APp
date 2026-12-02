/**
 * Spec 176 (CA-2, CA-3): hoja al terminar una rutina con lo hecho en esa pasada.
 * Un solo primario («Listo»), sin rachas ni confeti; `ModalAccesible` ya apaga el fundido con «Quitar animaciones».
 */
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import ModalAccesible from '../ModalAccesible';
import { Text } from '../base/Texto';
import Boton from '../base/Boton';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { conNumero } from '../../utils/plural';
import { formatearPesoSerie } from '../../utils/formatoNumero';

const C = TOKENS.colors;
const T = TOKENS.typography;

export default function HojaResumenEntreno({ visible, resumen, onCerrar }) {
  const insets = useSafeInsets();
  if (!resumen) return null;
  const { ejercicios, series, kilos, records } = resumen;
  return (
    <ModalAccesible
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCerrar}
      cerrarConEscape
    >
      <View
        style={[styles.fondo, { paddingTop: insets.top + TOKENS.spacing.md, paddingBottom: insets.bottom + TOKENS.spacing.md }]}
      >
        <View style={styles.tarjeta} testID="hoja-resumen-entreno">
          <Text style={styles.titulo} accessibilityRole="header" aria-level={2}>
            Entreno terminado
          </Text>
          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
            <Text style={styles.dato}>
              {`${conNumero(ejercicios, 'ejercicio', 'ejercicios')} · ${conNumero(series, 'serie', 'series')}`}
            </Text>
            {kilos > 0 ? <Text style={styles.dato}>{`Kilos movidos: ${formatearPesoSerie(kilos)} kg`}</Text> : null}
            <Text style={styles.dato}>
              {records.length > 0 ? `Récords: ${records.join(', ')}` : 'Sin récords esta vez.'}
            </Text>
          </ScrollView>
          <Boton texto="Listo" anchoCompleto onPress={onCerrar} style={styles.botonListo} />
        </View>
      </View>
    </ModalAccesible>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: C.scrim, justifyContent: 'flex-end', paddingHorizontal: TOKENS.spacing.md },
  tarjeta: {
    backgroundColor: C.surface,
    borderColor: C.borderDefault,
    borderWidth: TOKENS.borders.width,
    borderRadius: TOKENS.radii.lg,
    flexShrink: 1,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
    padding: TOKENS.spacing.md,
  },
  titulo: { ...T.title2, color: C.textPrimary, marginBottom: TOKENS.spacing.sm },
  scroll: { flexShrink: 1 },
  dato: { ...T.callout, color: C.textPrimary, marginTop: TOKENS.spacing.xs },
  botonListo: { marginTop: TOKENS.spacing.md },
});
