/**
 * Barra fija «Anotar comida» de Nutrición (Spec 293, CA-7), con el patrón de `cambioFisico/BarraAnotarPeso`:
 * encima de la barra de pestañas, a todo lo ancho y opaca. Al lado, el botón «Buscar» (lupa con texto, Spec 312).
 * Nutrición deja abajo un hueco de su altura (`ALTO_BARRA_ACCION_FIJA`).
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Boton from '../base/Boton';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { altoBarraPestanas, paddingBarraAccion, useVentanaBaja } from '../../utils/barraPestanas';

export default function BarraAnotarComida({ onAnotar, onBuscar, deshabilitado = false, onLayout }) {
  const insets = useSafeInsets();
  // Spec 269 (CA-9): con pestañas compactas, la barra queda pegada a ellas y con menos padding.
  const baja = useVentanaBaja();
  return (
    <View
      testID="barra-anotar-comida"
      onLayout={onLayout}
      style={[styles.barra, { bottom: altoBarraPestanas(insets.bottom, baja), paddingVertical: paddingBarraAccion(baja) }]}
    >
      <Boton
        variante="primario"
        tamano="grande"
        icono="camera"
        texto="Anotar comida"
        etiqueta="Anotar comida"
        deshabilitado={deshabilitado}
        onPress={onAnotar}
        style={styles.principal}
      />
      <Boton
        variante="secundario"
        tamano="mediano"
        icono="search"
        texto="Buscar" // Spec 312 (CA-3): la lupa lleva texto visible
        etiqueta="Buscar plato en la lista de platos comunes"
        deshabilitado={deshabilitado}
        onPress={onBuscar}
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.sm,
    paddingVertical: TOKENS.spacing.md,
    backgroundColor: TOKENS.colors.canvas,
    borderTopWidth: TOKENS.borders.width,
    borderTopColor: TOKENS.colors.borderSubtle,
  },
  principal: { flex: 1 },
});
