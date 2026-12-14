/**
 * Encabezado de pestaña (Spec 038, diseno.md §3): título grande, subtítulo (fecha legible) y una acción.
 * `sinInsetSuperior` para vistas que ya aplican el inset superior en su contenedor.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from './Texto';
import Pulsable from './Pulsable';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';

const C = TOKENS.colors;
const M = TOKENS.maqueta;

/**
 * `volver` ({ etiqueta, onPress }) pone un botón de volver a la izquierda del título (pantallas internas).
 * `areaMaqueta` activa la cabecera de la maqueta en las pestañas que ya usan esa paleta.
 */
export default function EncabezadoPantalla({ titulo, subtitulo, accion, volver, sinInsetSuperior = false, areaMaqueta, style }) {
  const insets = useSafeInsets();
  const maqueta = C.maqueta.areas[areaMaqueta] ? C.maqueta : null;
  const paddingTop = maqueta
    ? Math.max(insets.top, M.pantalla.margenSuperior) - (sinInsetSuperior ? insets.top : 0)
    : (sinInsetSuperior ? 0 : insets.top) + TOKENS.spacing.ms;
  const tinta = maqueta?.tinta ?? C.textPrimary;
  return (
    <View style={[styles.contenedor, maqueta && styles.contenedorMaqueta, { paddingTop }, style]}>
      {volver ? (
        <Pulsable
          accessibilityRole="button"
          accessibilityLabel={volver.etiqueta}
          onPress={volver.onPress}
          contenedorStyle={styles.volverContenedor}
          style={({ pressed }) => [styles.accion, pressed && styles.accionPulsada]}
        >
          <Feather name="arrow-left" size={20} color={tinta} />
        </Pulsable>
      ) : null}
      <View style={styles.columna}>
        <Text
          accessibilityRole="header" aria-level={1}
          numberOfLines={2}
          style={[TOKENS.typography.title1, styles.titulo, maqueta && [styles.tituloMaqueta, { color: tinta }]]}
        >
          {titulo}
        </Text>
        {subtitulo ? (
          <Text style={[styles.subtitulo, maqueta && [styles.subtituloMaqueta, { color: maqueta.tintaSecundaria }]]}>
            {subtitulo}
          </Text>
        ) : null}
      </View>
      {accion ? (
        <Pulsable
          accessibilityRole="button"
          accessibilityLabel={accion.etiqueta}
          onPress={accion.onPress}
          contenedorStyle={styles.accionContenedor}
          style={({ pressed }) => [styles.accion, maqueta && styles.ajustesMaqueta, pressed && styles.accionPulsada]}
        >
          <Feather name={accion.icono} size={maqueta ? M.pantalla.iconoAjustes : 20} color={tinta} />
        </Pulsable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingBottom: TOKENS.spacing.md,
  },
  contenedorMaqueta: { alignItems: 'center', paddingBottom: 0 },
  columna: { flex: 1 },
  titulo: { color: C.textPrimary },
  tituloMaqueta: {
    fontSize: M.tipografia.titulo,
    lineHeight: M.tipografia.titulo * 1.05,
    letterSpacing: 0,
  },
  subtitulo: { ...TOKENS.typography.callout, color: C.textSecondary, marginTop: 4 },
  subtituloMaqueta: { lineHeight: undefined, marginTop: M.pantalla.margenFecha },
  accionContenedor: { marginLeft: TOKENS.spacing.ms },
  // Spec 054: el botón de volver se alinea con la primera línea del título.
  volverContenedor: { marginRight: TOKENS.spacing.ms, alignSelf: 'flex-start' },
  accion: {
    width: TOKENS.touchTarget.iconButtonSize,
    height: TOKENS.touchTarget.iconButtonSize,
    borderRadius: TOKENS.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ajustesMaqueta: { alignItems: 'flex-end', paddingRight: M.pantalla.margenAjustes },
  accionPulsada: { backgroundColor: C.surfaceInteractive },
});
