/**
 * Ícono de información (Spec 152, CA-4): las notas técnicas largas dejan de estar a la vista y se leen al tocar.
 * Un botón «i» (objetivo táctil ≥ 44, rol botón, «Más información» o la etiqueta que se pase) abre una hoja con el
 * texto completo: el texto no se elimina. La hoja sigue el patrón de `HojaGlosario` (ModalAccesible, título de
 * nivel 2, cerrar con la X, «Entendido» o Atrás).
 */
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import ModalAccesible from '../ModalAccesible';
import Pulsable from './Pulsable';
import Boton from './Boton';
import { Text } from './Texto';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';

export const ETIQUETA_INFO = 'Más información';

export default function BotonInfo({ texto, etiqueta = ETIQUETA_INFO, titulo = ETIQUETA_INFO, style, testID }) {
  const [abierta, setAbierta] = useState(false);
  const insets = useSafeInsets();
  const cerrar = () => setAbierta(false);
  return (
    <>
      <Pulsable
        accessibilityRole="button"
        accessibilityLabel={etiqueta}
        testID={testID}
        onPress={() => setAbierta(true)}
        style={[styles.boton, style]}
      >
        <Feather name="info" size={18} color={TOKENS.colors.textSecondary} />
      </Pulsable>
      <ModalAccesible visible={abierta} transparent animationType="fade" statusBarTranslucent onRequestClose={cerrar}>
        <View style={[styles.fondo, { paddingTop: insets.top + TOKENS.spacing.md, paddingBottom: insets.bottom + TOKENS.spacing.md }]}>
          <View style={styles.tarjeta}>
            <View style={styles.cabecera}>
              <Text style={styles.titulo} accessibilityRole="header" aria-level={2}>
                {titulo}
              </Text>
              <Pulsable accessibilityRole="button" accessibilityLabel={`Cerrar «${titulo}»`} onPress={cerrar} style={styles.boton}>
                <Feather name="x" size={20} color={TOKENS.colors.textSecondary} />
              </Pulsable>
            </View>
            <Text style={styles.texto}>{texto}</Text>
            <Boton variante="secundario" texto="Entendido" anchoCompleto onPress={cerrar} style={styles.entendido} />
          </View>
        </View>
      </ModalAccesible>
    </>
  );
}

const C = TOKENS.colors;
const T = TOKENS.typography;

const styles = StyleSheet.create({
  boton: {
    width: TOKENS.touchTarget.minSize,
    height: TOKENS.touchTarget.minSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fondo: { flex: 1, backgroundColor: C.scrim, justifyContent: 'center', paddingHorizontal: TOKENS.spacing.md },
  tarjeta: {
    backgroundColor: C.surface,
    borderColor: C.borderDefault,
    borderWidth: TOKENS.borders.width,
    borderRadius: TOKENS.radii.lg,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
    padding: TOKENS.spacing.md,
  },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: TOKENS.spacing.sm },
  titulo: { ...T.title2, color: C.textPrimary, flexShrink: 1 },
  texto: { ...T.body, color: C.textSecondary },
  entendido: { marginTop: TOKENS.spacing.md },
});
