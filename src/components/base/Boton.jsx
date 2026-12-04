/**
 * Botón del sistema de diseño v2 (Spec 038, diseno.md §3). Un solo primario por pantalla.
 * Spec 105g: sin `texto` y con `icono` es un botón cuadrado de solo icono (el nombre va en `etiqueta`).
 * Spec 167 (CA-3): `iconoNodo` (un elemento con props `tamano` y `color`, p. ej. `DestelloIA`) sustituye al
 * icono Feather; si no fija tamaño ni color, toma los del botón.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from './Texto';
import Pulsable from './Pulsable';
import { TOKENS } from '../../theme/tokens';
import { useEscalaEfectiva } from '../../utils/escalaTexto';

const C = TOKENS.colors;
const T = TOKENS.typography;

const TAMANOS = {
  grande: { altura: TOKENS.touchTarget.ctaHeight, padding: 20, icono: 18, texto: T.headline, slop: 0 },
  mediano: { altura: TOKENS.touchTarget.minSize, padding: 16, icono: 16, texto: { ...T.callout, fontWeight: '600' }, slop: 0 },
  pequeno: { altura: 36, padding: 12, icono: 16, texto: { ...T.callout, fontWeight: '600' }, slop: 4 },
};

const VARIANTES = {
  // Spec 074: la acción principal lleva el único acento (salvia).
  primario: { fondo: C.accent, fondoPulsado: C.accentPressed, texto: C.onAccent, borde: C.accent },
  // Spec 286: sin borde visible (fondo tenue y borde del mismo color; al presionar, ambos en borderDefault).
  secundario: { fondo: C.surfaceInteractive, fondoPulsado: C.borderDefault, texto: C.textPrimary, borde: C.surfaceInteractive, bordePulsado: C.borderDefault },
  fantasma: { fondo: 'transparent', fondoPulsado: C.surfaceElevated, texto: C.textPrimary, borde: 'transparent' },
  peligro: { fondo: C.dangerBg, fondoPulsado: C.surfaceInteractive, texto: C.danger, borde: C.dangerBg },
};

export default function Boton({
  variante = 'primario',
  tamano = 'mediano',
  icono,
  iconoNodo,
  texto,
  etiqueta,
  onPress,
  deshabilitado = false,
  anchoCompleto = false,
  style,
}) {
  const t = TAMANOS[tamano] ?? TAMANOS.mediano;
  const v = VARIANTES[variante] ?? VARIANTES.primario;
  const colorTexto = deshabilitado ? C.textMuted : v.texto;
  // Spec 303 (CA-1): solo el primario deshabilitado lleva relleno; secundario conserva su fondo y el resto queda sin fondo.
  const fondoDeshabilitado =
    v === VARIANTES.primario ? C.accentDisabled : v === VARIANTES.secundario ? v.fondo : 'transparent';
  const soloIcono = Boolean(icono || iconoNodo) && !texto;
  // Spec 137 (W5): con letra grande (escala efectiva > 1,2) el texto puede ocupar dos líneas, centradas, en lugar de
  // salirse del botón («Escanear código de barras» a 320 px). Con letra normal, una línea como siempre.
  const dosLineas = useEscalaEfectiva() > 1.2;
  return (
    <Pulsable
      accessibilityRole="button"
      accessibilityLabel={etiqueta ?? texto}
      aria-disabled={deshabilitado}
      disabled={deshabilitado}
      haptico={variante === 'primario' ? 'ligero' : false}
      onPress={deshabilitado ? undefined : onPress}
      hitSlop={t.slop ? { top: t.slop, bottom: t.slop, left: 0, right: 0 } : undefined}
      contenedorStyle={[anchoCompleto && styles.anchoCompleto, style]}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: t.altura,
          paddingHorizontal: soloIcono ? 0 : t.padding,
          ...(soloIcono ? { width: t.altura } : null),
          backgroundColor: deshabilitado ? fondoDeshabilitado : pressed ? v.fondoPulsado : v.fondo,
          borderColor: deshabilitado ? fondoDeshabilitado : pressed ? (v.bordePulsado ?? v.borde) : v.borde,
        },
      ]}
    >
      <View style={styles.fila}>
        {React.isValidElement(iconoNodo)
          ? React.cloneElement(iconoNodo, {
              tamano: iconoNodo.props.tamano ?? t.icono,
              color: iconoNodo.props.color ?? colorTexto,
            })
          : icono
            ? <Feather name={icono} size={t.icono} color={colorTexto} />
            : null}
        {soloIcono ? null : (
          <Text
            numberOfLines={dosLineas ? 2 : 1}
            style={[t.texto, styles.texto, dosLineas && styles.textoCentrado, { color: colorTexto }]}
          >
            {texto}
          </Text>
        )}
      </View>
    </Pulsable>
  );
}

const styles = StyleSheet.create({
  anchoCompleto: { alignSelf: 'stretch' },
  base: {
    borderRadius: TOKENS.radii.md,
    borderWidth: TOKENS.borders.width,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Spec 137 (W5): la fila no pasa del ancho del botón; el texto se encoge dentro.
  fila: { flexDirection: 'row', alignItems: 'center', gap: TOKENS.spacing.sm, maxWidth: '100%' },
  texto: { flexShrink: 1 },
  textoCentrado: { textAlign: 'center' },
});
