import React from 'react';
import { StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Pulsable from '../base/Pulsable';
import { Text } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';

const { botones } = TOKENS.maqueta;
const T = TOKENS.typography;

export default function BotonNutricion({
  variante = 'secundario', texto, etiqueta = texto, icono, alto, deshabilitado = false,
  style, onPress, ...accesibilidad
}) {
  const paleta = TOKENS.colors.maqueta;
  const primario = variante === 'primario';
  const enlace = variante === 'enlace';
  const fondo = primario ? paleta.areas.nutricion.acento : enlace ? 'transparent' : paleta.botonSecundario;
  const tinta = primario ? paleta.tintaSobreAcento : enlace ? paleta.areas.agua.acento : paleta.tinta;
  return (
    <Pulsable
      {...accesibilidad}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      aria-disabled={deshabilitado}
      disabled={deshabilitado}
      haptico={primario ? 'ligero' : false}
      onPress={deshabilitado ? undefined : onPress}
      contenedorStyle={style}
      style={({ pressed }) => [
        styles.boton,
        enlace && styles.enlace,
        {
          backgroundColor: fondo,
          minHeight: alto ?? (primario ? botones.altoPrimario : enlace ? TOKENS.touchTarget.minSize : botones.altoSecundario),
          opacity: deshabilitado ? 0.5 : pressed ? 0.8 : 1,
        },
      ]}
    >
      {icono ? <Feather name={icono} color={tinta} size={TOKENS.fontSize.lg} /> : null}
      <Text style={[primario ? T.body : T.callout, styles.texto, { color: tinta }]}>{texto}</Text>
    </Pulsable>
  );
}

const styles = StyleSheet.create({
  boton: {
    minWidth: TOKENS.touchTarget.minSize,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: TOKENS.spacing.ms,
    gap: botones.separacionIcono,
    borderRadius: botones.radio,
  },
  enlace: { paddingHorizontal: 0 },
  texto: { fontWeight: '600', textAlign: 'center', flexShrink: 1 },
});
