/**
 * Chip seleccionable (Spec 038, diseno.md §3). El grupo que lo contiene lleva rol radiogroup.
 * Spec 110: la etiqueta no se corta; `lineas` (opcional, sin valor por defecto) limita cuántas líneas
 * ocupa, para chips con texto libre largo (p. ej. «Recientes» de Nutrición).
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from './Texto';
import Pulsable from './Pulsable';
import { TOKENS } from '../../theme/tokens';
import { useEscalaEfectiva } from '../../utils/escalaTexto';

const C = TOKENS.colors;

export default function Chip({ etiqueta, etiquetaAccesible, seleccionado = false, onPress, icono, rol = 'radio', style, lineas, onKeyDown }) {
  const colorTexto = seleccionado ? C.textInverse : C.textSecondary;
  // Spec 137 (W5): con letra grande (escala efectiva > 1,2) un relleno vertical para que la segunda línea («Perder
  // grasa y ganar músculo») no toque el borde. Con letra normal, igual que antes (los «Recientes» ya van en dos líneas).
  const conHolgura = useEscalaEfectiva() > 1.2;
  return (
    <Pulsable
      accessibilityRole={rol}
      accessibilityLabel={etiquetaAccesible ?? etiqueta}
      // aria-checked solo tiene sentido en radio y checkbox; en un botón TalkBack leería «no marcado».
      aria-checked={rol === 'radio' || rol === 'checkbox' ? seleccionado : undefined}
      onPress={onPress}
      // Spec 126 (RF-1): una casilla (`rol="checkbox"`) recibe aquí el Espacio de la web.
      onKeyDown={onKeyDown}
      contenedorStyle={style}
      style={({ pressed }) => [
        styles.chip,
        conHolgura && styles.chipHolgado,
        seleccionado ? styles.activo : styles.inactivo,
        pressed && !seleccionado && styles.pulsado,
      ]}
    >
      <View style={styles.fila}>
        {icono ? <Feather name={icono} size={14} color={colorTexto} /> : null}
        {/* Spec 110 (RF-3): sin numberOfLines salvo `lineas`; con letra grande la etiqueta baja de línea. */}
        <Text numberOfLines={lineas} style={[styles.texto, { color: colorTexto }]}>
          {etiqueta}
        </Text>
      </View>
    </Pulsable>
  );
}

const styles = StyleSheet.create({
  chip: {
    // Spec 105c: objetivo táctil de 44 (antes 36 con hitSlop vertical).
    minHeight: TOKENS.touchTarget.minSize,
    paddingHorizontal: TOKENS.spacing.ms,
    borderRadius: TOKENS.radii.md,
    borderWidth: TOKENS.borders.width,
    justifyContent: 'center',
  },
  chipHolgado: { paddingVertical: TOKENS.spacing.xs },
  // Spec 286: sin borde visible (fondo tenue y borde del mismo color; al presionar, ambos en borderDefault).
  inactivo: { backgroundColor: C.surfaceInteractive, borderColor: C.surfaceInteractive },
  activo: { backgroundColor: C.accentWhite, borderColor: C.accentWhite },
  pulsado: { backgroundColor: C.borderDefault, borderColor: C.borderDefault },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: TOKENS.spacing.sm, flexShrink: 1 },
  texto: { ...TOKENS.typography.callout, fontWeight: '600', textAlign: 'center', flexShrink: 1 },
});
