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

/**
 * `volver` ({ etiqueta, onPress }) pone un botón de volver a la izquierda del título (pantallas internas).
 */
export default function EncabezadoPantalla({ titulo, subtitulo, accion, volver, grande = false, sinInsetSuperior = false, style }) {
  const insets = useSafeInsets();
  return (
    <View style={[styles.contenedor, { paddingTop: (sinInsetSuperior ? 0 : insets.top) + TOKENS.spacing.ms }, style]}>
      {volver ? (
        <Pulsable
          accessibilityRole="button"
          accessibilityLabel={volver.etiqueta}
          onPress={volver.onPress}
          contenedorStyle={styles.volverContenedor}
          style={({ pressed }) => [styles.accion, pressed && styles.accionPulsada]}
        >
          <Feather name="arrow-left" size={20} color={C.textPrimary} />
        </Pulsable>
      ) : null}
      <View style={styles.columna}>
        <Text
          accessibilityRole="header" aria-level={1}
          numberOfLines={2}
          style={[grande ? TOKENS.typography.display : TOKENS.typography.title1, styles.titulo]}
        >
          {titulo}
        </Text>
        {subtitulo ? <Text style={styles.subtitulo}>{subtitulo}</Text> : null}
      </View>
      {accion ? (
        <Pulsable
          accessibilityRole="button"
          accessibilityLabel={accion.etiqueta}
          onPress={accion.onPress}
          contenedorStyle={styles.accionContenedor}
          style={({ pressed }) => [styles.accion, pressed && styles.accionPulsada]}
        >
          <Feather name={accion.icono} size={20} color={C.textPrimary} />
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
  columna: { flex: 1 },
  titulo: { color: C.textPrimary },
  subtitulo: { ...TOKENS.typography.callout, color: C.textSecondary, marginTop: 4 },
  accionContenedor: { marginLeft: TOKENS.spacing.ms },
  // Spec 054: el botón de volver se alinea con la primera línea del título.
  volverContenedor: { marginRight: TOKENS.spacing.ms, alignSelf: 'flex-start' },
  accion: {
    width: TOKENS.touchTarget.iconButtonSize,
    height: TOKENS.touchTarget.iconButtonSize,
    borderRadius: TOKENS.radii.md,
    backgroundColor: C.surfaceElevated,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderDefault,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accionPulsada: { backgroundColor: C.surfaceInteractive },
});
