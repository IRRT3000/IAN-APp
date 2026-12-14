import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Pulsable from './Pulsable';
import { Text } from './Texto';
import { TOKENS } from '../../theme/tokens';

const { botones, entrenos, halo, tarjeta, tipografia, vacio } = TOKENS.maqueta;
const rellenoTactilEnlace = (TOKENS.touchTarget.minSize - entrenos.iconoAccion) / 2;

export default function GuiaEstadoVacio({ area, icono, titulo, descripcion, accion, enlace }) {
  const paleta = TOKENS.colors.maqueta;
  const { acento } = paleta.areas[area];
  return (
    <View testID={`guia-vacio-${area}`} style={[styles.tarjeta, { backgroundColor: paleta.tarjeta }]}>
      <View style={styles.halo} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={[StyleSheet.absoluteFill, styles.fondoHalo, { backgroundColor: acento }]} />
        <Feather name={icono} size={halo.icono} color={acento} />
      </View>
      <Text accessibilityRole="header" aria-level={3} style={[styles.titulo, { color: paleta.tinta }]}>{titulo}</Text>
      <Text style={[styles.descripcion, { color: paleta.tintaSecundaria }]}>{descripcion}</Text>
      <Pulsable
        accessibilityRole="button"
        accessibilityLabel={accion.etiqueta ?? accion.texto}
        disabled={accion.deshabilitada}
        haptico={accion.haptico ?? 'ligero'}
        onPress={accion.onPress}
        style={({ pressed }) => [styles.primario, { backgroundColor: acento, opacity: accion.deshabilitada ? 0.5 : pressed ? 0.8 : 1 }]}
      >
        <Feather name={accion.icono} size={entrenos.iconoAccion} color={paleta.tintaSobreAcento} aria-hidden />
        <Text style={[styles.textoPrimario, { color: paleta.tintaSobreAcento }]}>{accion.texto}</Text>
      </Pulsable>
      {enlace ? (
        <Pulsable
          accessibilityRole="button"
          accessibilityLabel={enlace.texto}
          onPress={enlace.onPress}
          contenedorStyle={styles.contenedorEnlace}
          style={({ pressed }) => [styles.enlace, pressed && styles.presionado]}
        >
          <Feather name={enlace.icono} size={entrenos.iconoAccion} color={acento} aria-hidden />
          <Text style={[styles.textoEnlace, { color: acento }]}>{enlace.texto}</Text>
          <Feather name="chevron-right" size={entrenos.iconoAccion} color={acento} aria-hidden />
        </Pulsable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    borderRadius: tarjeta.radio,
    marginTop: tarjeta.separacion,
    paddingVertical: vacio.rellenoVertical,
    paddingHorizontal: vacio.rellenoHorizontal,
  },
  halo: {
    alignSelf: 'center',
    width: halo.diametro,
    height: halo.diametro,
    marginBottom: halo.margenInferior,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fondoHalo: { borderRadius: halo.diametro / 2, opacity: halo.opacidad },
  titulo: {
    fontSize: tipografia.tituloVacio,
    lineHeight: tipografia.tituloVacio * vacio.interlineadoTitulo,
    fontWeight: '700',
    textAlign: 'center',
    includeFontPadding: false,
  },
  descripcion: {
    fontSize: vacio.tamanoTexto,
    lineHeight: vacio.tamanoTexto * vacio.interlineadoTexto,
    fontWeight: '400',
    textAlign: 'center',
    includeFontPadding: false,
    marginTop: vacio.margenTextoSuperior,
    marginBottom: vacio.margenTextoInferior,
  },
  primario: {
    minHeight: botones.altoPrimario,
    paddingHorizontal: TOKENS.spacing.sm,
    borderRadius: botones.radio,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: botones.separacionIcono,
  },
  textoPrimario: { fontSize: TOKENS.fontSize.base, fontWeight: '600', textAlign: 'center', flexShrink: 1 },
  contenedorEnlace: {
    marginTop: vacio.margenEnlace - rellenoTactilEnlace,
    marginBottom: -rellenoTactilEnlace,
    alignSelf: 'center',
    maxWidth: '100%',
  },
  enlace: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: botones.separacionEnlace,
    minHeight: TOKENS.touchTarget.minSize,
    paddingVertical: rellenoTactilEnlace,
  },
  textoEnlace: { fontSize: TOKENS.fontSize.md, fontWeight: '600', textAlign: 'center', flexShrink: 1 },
  presionado: { opacity: 0.8 },
});
