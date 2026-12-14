/**
 * Barra fija «Registrar» de Inicio (Spec 078, rehecha en la Spec 093, RF-1): abre la hoja «Registrar».
 * Va encima de la barra de pestañas, a todo lo ancho y opaca, como el botón fijo de las otras pestañas.
 * Inicio deja abajo un hueco de su altura para que el final del contenido nunca quede detrás.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Pulsable from '../base/Pulsable';
import { Text } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { altoBarraPestanas, useVentanaBaja } from '../../utils/barraPestanas';

const B = TOKENS.maqueta.botones;
export const ALTO_BARRA_REGISTRAR = B.altoPrimario + B.rellenoPieSuperior + B.rellenoPieInferior;

export default function BotonRegistrar({ onPress, onLayout }) {
  const insets = useSafeInsets();
  // Spec 269 (CA-9): con pestañas compactas, la barra queda pegada a ellas y con menos padding.
  const baja = useVentanaBaja();
  const { fondo, areas, tintaSobreAcento } = TOKENS.colors.maqueta;
  return (
    <View
      testID="barra-registrar"
      onLayout={onLayout}
      style={[styles.barra, baja && styles.barraCompacta, { bottom: altoBarraPestanas(insets.bottom, baja), backgroundColor: fondo }]}
    >
      <Pulsable
        accessibilityRole="button"
        accessibilityLabel="Registrar algo"
        haptico="ligero"
        onPress={onPress}
        style={[styles.boton, { backgroundColor: areas.inicio.acento }]}
      >
        <Feather name="plus" size={TOKENS.spacing.md + TOKENS.spacing.xs} color={tintaSobreAcento} />
        <Text style={[styles.texto, { color: tintaSobreAcento }]}>Registrar</Text>
      </Pulsable>
    </View>
  );
}

const styles = StyleSheet.create({
  barra: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 5,
    paddingTop: B.rellenoPieSuperior,
    paddingBottom: B.rellenoPieInferior,
  },
  barraCompacta: { paddingTop: TOKENS.spacing.xs, paddingBottom: TOKENS.spacing.xs },
  boton: {
    minHeight: B.altoPrimario,
    borderRadius: B.radio,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: B.separacionIcono,
  },
  texto: { fontSize: TOKENS.fontSize.base, fontWeight: '600' },
});
