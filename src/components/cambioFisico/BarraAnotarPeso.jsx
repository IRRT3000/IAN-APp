/**
 * Barra fija «Anotar peso» de Físico (Spec 290, CA-9), con el patrón de «Registrar» en Inicio (`BotonRegistrar`):
 * encima de la barra de pestañas, a todo lo ancho y opaca. Físico deja abajo un hueco de su altura.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Boton from '../base/Boton';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { altoBarraPestanas, paddingBarraAccion, useVentanaBaja } from '../../utils/barraPestanas';

export default function BarraAnotarPeso({ onPress, deshabilitado = false }) {
  const insets = useSafeInsets();
  // Spec 269 (CA-9): con pestañas compactas, la barra queda pegada a ellas y con menos padding.
  const baja = useVentanaBaja();
  return (
    <View
      testID="barra-anotar-peso"
      style={[styles.barra, { bottom: altoBarraPestanas(insets.bottom, baja), paddingVertical: paddingBarraAccion(baja) }]}
    >
      <Boton
        variante="primario"
        tamano="grande"
        anchoCompleto
        icono="plus"
        texto="Anotar peso"
        etiqueta="Anotar peso sin fotos"
        deshabilitado={deshabilitado}
        onPress={onPress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  barra: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 5,
    paddingVertical: TOKENS.spacing.md,
    backgroundColor: TOKENS.colors.canvas,
    borderTopWidth: TOKENS.borders.width,
    borderTopColor: TOKENS.colors.borderSubtle,
  },
});
