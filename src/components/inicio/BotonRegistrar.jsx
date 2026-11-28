/**
 * Botón flotante «+» de Inicio (Spec 078, RF-1): abre la hoja «Registrar».
 * Va sobre la barra de pestañas, abajo a la derecha; Inicio deja hueco abajo para no tapar el mes.
 */
import React from 'react';
import { StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Pulsable from '../base/Pulsable';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { altoBarraPestanas } from '../../utils/barraPestanas';

export const TAMANO_BOTON_REGISTRAR = 56;

export default function BotonRegistrar({ onPress }) {
  const insets = useSafeInsets();
  return (
    <Pulsable
      haptico="ligero"
      accessibilityRole="button"
      accessibilityLabel="Registrar algo"
      testID="boton-registrar"
      onPress={onPress}
      contenedorStyle={[styles.posicion, { bottom: altoBarraPestanas(insets.bottom) + TOKENS.spacing.md }]}
      style={styles.boton}
    >
      <Feather name="plus" size={24} color={TOKENS.colors.onAccent} />
    </Pulsable>
  );
}

const styles = StyleSheet.create({
  posicion: {
    position: 'absolute',
    right: 0,
    zIndex: 5,
  },
  boton: {
    width: TAMANO_BOTON_REGISTRAR,
    height: TAMANO_BOTON_REGISTRAR,
    borderRadius: TAMANO_BOTON_REGISTRAR / 2,
    backgroundColor: TOKENS.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
