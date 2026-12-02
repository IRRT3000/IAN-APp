/**
 * Tocable (Spec 163): el `TouchableOpacity` de toda la app con una sola presión.
 * - `activeOpacity` 0.72 por defecto, el mismo valor que el enlace de `EncabezadoSeccion`.
 * - Desactivado: baja a opacidad 0.4 salvo que quien lo usa ya pinte su propio estado (`estiloDesactivado={false}`).
 * - `style` puede ser objeto, arreglo o función: la opacidad se añade al final sin aplanarlo.
 * De react-native y no de gesture-handler: en web, el de gesture-handler envuelve todo en un
 * <button> y, con accessibilityRole, el hijo es otro <button> anidado (HTML inválido).
 * No importa nada de `base/` para no crear ciclos con `base/index.js`.
 */
import React, { forwardRef } from 'react';
import { TouchableOpacity } from 'react-native';

export const OPACIDAD_PRESIONADO = 0.72;
export const OPACIDAD_DESACTIVADO = 0.4;
const ESTILO_DESACTIVADO = { opacity: OPACIDAD_DESACTIVADO };

function conDesactivado(style) {
  if (typeof style === 'function') return (estado) => [style(estado), ESTILO_DESACTIVADO];
  return [style, ESTILO_DESACTIVADO];
}

const Tocable = forwardRef(function Tocable(
  { activeOpacity = OPACIDAD_PRESIONADO, disabled, estiloDesactivado = true, style, ...props },
  ref,
) {
  const estilo = disabled && estiloDesactivado !== false ? conDesactivado(style) : style;
  return <TouchableOpacity ref={ref} activeOpacity={activeOpacity} disabled={disabled} style={estilo} {...props} />;
});

export default Tocable;
