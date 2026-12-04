/**
 * Barra fija «Registrar» de Inicio (Spec 078, rehecha en la Spec 093, RF-1): abre la hoja «Registrar».
 * Va encima de la barra de pestañas, a todo lo ancho y opaca, como el botón fijo de las otras pestañas.
 * Inicio deja abajo un hueco de su altura para que el final del contenido nunca quede detrás.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Boton from '../base/Boton';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { ALTO_BARRA_ACCION_FIJA, altoBarraPestanas, paddingBarraAccion, useVentanaBaja } from '../../utils/barraPestanas';

/** Alto de la barra: botón grande más su padding vertical (sin contar el borde de 1 px). */
export const ALTO_BARRA_REGISTRAR = ALTO_BARRA_ACCION_FIJA;

export default function BotonRegistrar({ onPress, onLayout }) {
  const insets = useSafeInsets();
  // Spec 269 (CA-9): con pestañas compactas, la barra queda pegada a ellas y con menos padding.
  const baja = useVentanaBaja();
  return (
    <View
      testID="barra-registrar"
      onLayout={onLayout}
      style={[styles.barra, { bottom: altoBarraPestanas(insets.bottom, baja), paddingVertical: paddingBarraAccion(baja) }]}
    >
      <Boton
        variante="primario"
        tamano="grande"
        anchoCompleto
        icono="plus"
        texto="Registrar"
        etiqueta="Registrar algo"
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
