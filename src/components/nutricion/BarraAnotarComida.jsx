/**
 * Barra fija «Anotar comida» de Nutrición (Spec 293, CA-7), con el patrón de `cambioFisico/BarraAnotarPeso`:
 * Encima de las pestañas, con «Buscar» al lado de la acción principal.
 * Nutrición deja abajo un hueco de su altura (`ALTO_BARRA_ACCION_FIJA`).
 */
import React from 'react';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import BotonNutricion from './BotonNutricion';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { altoBarraPestanas, paddingBarraAccion, useVentanaBaja } from '../../utils/barraPestanas';

const { botones, pantalla } = TOKENS.maqueta;

export default function BarraAnotarComida({ onAnotar, onBuscar, deshabilitado = false, onLayout, maqueta = false }) {
  const insets = useSafeInsets();
  // Spec 269 (CA-9): con pestañas compactas, la barra queda pegada a ellas y con menos padding.
  const baja = useVentanaBaja();
  const { height } = useWindowDimensions();
  return (
    <View
      testID="barra-anotar-comida"
      onLayout={onLayout}
      style={[
        styles.barra,
        { bottom: altoBarraPestanas(insets.bottom, baja), backgroundColor: TOKENS.colors.maqueta.fondo },
        maqueta && styles.barraMaqueta,
        maqueta && Platform.OS === 'web' && height <= botones.altoVentanaPieNutricion && styles.barraMaquetaAjustada,
        baja && { paddingVertical: paddingBarraAccion(true) },
      ]}
    >
      {onAnotar ? <BotonNutricion
        variante="primario"
        icono="camera"
        texto="Anotar comida"
        etiqueta="Anotar comida"
        deshabilitado={deshabilitado}
        onPress={onAnotar}
        style={styles.principal}
      /> : null}
      <BotonNutricion
        variante="secundario"
        alto={botones.altoPrimario}
        icono="search"
        texto={maqueta ? undefined : 'Buscar'}
        etiqueta="Buscar plato en la lista de platos comunes"
        deshabilitado={deshabilitado}
        onPress={onBuscar}
        style={maqueta ? styles.buscarMaqueta : !onAnotar ? styles.buscarSolo : undefined}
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
    flexWrap: 'wrap',
    alignItems: 'stretch',
    gap: botones.separacionAcciones,
    paddingHorizontal: pantalla.margenHorizontal,
    paddingTop: botones.rellenoPieSuperior,
    paddingBottom: botones.rellenoPieInferior,
  },
  principal: { flexGrow: 1, flexBasis: 'auto', maxWidth: '100%' },
  barraMaqueta: { paddingHorizontal: 0 },
  barraMaquetaAjustada: { paddingTop: 0, paddingBottom: TOKENS.spacing.xs },
  buscarMaqueta: { width: botones.anchoBuscar },
  buscarSolo: { marginLeft: 'auto' },
});
