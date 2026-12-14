/**
 * Barra fija «Anotar peso» de Físico (Spec 290, CA-9), con el patrón de «Registrar» en Inicio (`BotonRegistrar`):
 * encima de la barra de pestañas, a todo lo ancho y opaca. Físico deja abajo un hueco de su altura.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Pulsable, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { altoBarraPestanas, paddingBarraAccion, useVentanaBaja } from '../../utils/barraPestanas';

const B = TOKENS.maqueta.botones;

export default function BarraAnotarPeso({ onPress, deshabilitado = false }) {
  const insets = useSafeInsets();
  // Spec 269 (CA-9): con pestañas compactas, la barra queda pegada a ellas y con menos padding.
  const baja = useVentanaBaja();
  const { maqueta, accentDisabled, textMuted } = TOKENS.colors;
  const tinta = deshabilitado ? textMuted : maqueta.tintaSobreAcento;
  return (
    <View
      testID="barra-anotar-peso"
      style={[styles.barra, { bottom: altoBarraPestanas(insets.bottom, baja), paddingVertical: paddingBarraAccion(baja) }]}
    >
      <Pulsable
        accessibilityRole="button"
        accessibilityLabel="Anotar peso sin fotos"
        disabled={deshabilitado}
        haptico="ligero"
        onPress={deshabilitado ? undefined : onPress}
        style={({ pressed }) => [
          styles.boton,
          {
            backgroundColor: deshabilitado ? accentDisabled : maqueta.areas.fisico.acento,
            borderColor: pressed && !deshabilitado ? tinta : 'transparent',
          },
        ]}
      >
        <Feather name="plus" size={TOKENS.fontSize.base} color={tinta} />
        <Text style={[styles.texto, { color: tinta }]}>Anotar peso</Text>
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
    paddingVertical: TOKENS.spacing.md,
    backgroundColor: TOKENS.colors.canvas,
    borderTopWidth: TOKENS.borders.width,
    borderTopColor: TOKENS.colors.borderSubtle,
  },
  boton: {
    minHeight: B.altoPrimario,
    borderRadius: B.radio,
    borderWidth: TOKENS.borders.width,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: B.separacionIcono,
    paddingHorizontal: TOKENS.spacing.md,
  },
  texto: { ...TOKENS.typography.headline, fontSize: TOKENS.fontSize.base, flexShrink: 1, textAlign: 'center' },
});
