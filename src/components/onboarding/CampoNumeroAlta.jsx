/**
 * Campo numérico tecleable del alta (Spec 095, RF-3).
 * Guarda el texto en local y emite el número (o `null` si está vacío). Los +/− de apoyo los pone
 * el paso alrededor del campo, con sus etiquetas de siempre.
 * Se sincroniza cuando el valor cambia desde fuera (un +/−, la carga del perfil) y no coincide con
 * lo escrito, así que «82,» no se pisa mientras se escribe. No corrige en silencio: un valor fuera
 * de rango se avisa al pulsar «Continuar» y, en estatura y pesos, también al salir del campo (`onBlur`, Spec 305).
 */
import React, { useState } from 'react';
import { TextInput } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import { entradaConUnidad, limpiarDecimal, numeroEstricto, traeUnidad } from '../../utils/entradaNumerica';
import { styles } from './estilos';

const aTexto = (valor, decimales) => {
  if (typeof valor !== 'number' || !Number.isFinite(valor)) return '';
  const factor = 10 ** decimales;
  return String(Math.round(valor * factor) / factor).replace('.', ',');
};

const aValor = (texto) => {
  if (!texto) return null;
  const n = numeroEstricto(texto);
  return Number.isFinite(n) ? n : null;
};

/** Placeholder de cada parte de una fecha tecleada (Spec 112, RF-6). */
export const PLACEHOLDER_FECHA = Object.freeze({ dia: 'dd', mes: 'mm', anio: 'aaaa' });

export default function CampoNumeroAlta({
  valor,
  onCambiar,
  decimales = 0,
  maxLength,
  accessibilityLabel,
  invalido = false,
  refEntrada,
  grande = false,
  // Spec 112 (RF-6): «dd», «mm» y «aaaa» en las fechas; «—» en estatura y peso.
  placeholder = '—',
  // Spec 159: true en peso y estatura (entiende «72,5 kg», «175 cm»); las fechas no.
  unidad = false,
  // Spec 144: `alCompletar` se llama al llegar a `maxLength` cifras escribiendo (no al borrar).
  alCompletar,
  // Spec 144: con `aceptaFechaCompleta`, 8 cifras seguidas («15031963») se reparten en día, mes y año.
  aceptaFechaCompleta = false,
  alPegarFecha,
  // Spec 305 (CA-3): opcional, al salir del campo.
  onBlur,
}) {
  const [texto, setTexto] = useState(() => aTexto(valor, decimales));
  const [valorVisto, setValorVisto] = useState(valor);

  // Ajuste de estado durante el render (patrón de React para derivar de una prop).
  if (valor !== valorVisto) {
    setValorVisto(valor);
    if (aValor(texto) !== valor) setTexto(aTexto(valor, decimales));
  }

  const alEscribir = (crudo) => {
    // Spec 159: en peso y estatura, «72.5kg» o «175 cm» pegado o dictado se entiende entero (nunca «725»); si no se
    // entiende, el campo se queda como estaba. Sin letras, el filtro de siempre tecla a tecla.
    if (unidad && traeUnidad(crudo)) {
      const interpretado = entradaConUnidad(String(crudo).replace(/\s*cm\.?$/i, ''), 'peso', { decimales });
      if (interpretado === null || interpretado.startsWith('-')) return;
      const recortado = maxLength ? interpretado.slice(0, maxLength) : interpretado;
      setTexto(recortado);
      onCambiar?.(aValor(recortado));
      return;
    }
    let limpio =
      decimales > 0 ? limpiarDecimal(crudo, { decimales }) : String(crudo ?? '').replace(/\D/g, '');
    // Spec 144: fecha completa tecleada o pegada en el día → se reparte desde el texto (ceros incluidos).
    if (aceptaFechaCompleta && limpio.length === 8) {
      const dia = Number(limpio.slice(0, 2));
      const mes = Number(limpio.slice(2, 4));
      const anio = Number(limpio.slice(4, 8));
      setTexto(limpio.slice(0, 2));
      alPegarFecha?.(dia, mes, anio);
      return;
    }
    // Spec 144: el TextInput admite 8 cifras para la fecha completa; el resto se recorta a `maxLength`.
    if (aceptaFechaCompleta && Number.isInteger(maxLength) && limpio.length > maxLength) {
      limpio = limpio.slice(0, maxLength);
    }
    const textoPrevio = texto;
    setTexto(limpio.replace('.', ','));
    onCambiar?.(aValor(limpio));
    // Spec 144: salta al campo siguiente solo al crecer hasta `maxLength` (borrar no salta hacia atrás).
    if (Number.isInteger(maxLength) && limpio.length >= maxLength && limpio.length > textoPrevio.length) {
      alCompletar?.();
    }
  };

  return (
    <TextInput
      ref={refEntrada}
      accessibilityLabel={accessibilityLabel}
      aria-invalid={invalido || undefined}
      value={texto}
      onChangeText={alEscribir}
      onBlur={onBlur}
      keyboardType={decimales > 0 ? 'decimal-pad' : 'number-pad'}
      maxLength={unidad ? 10 : aceptaFechaCompleta ? 8 : maxLength}
      placeholder={placeholder}
      placeholderTextColor={TOKENS.colors.textMuted}
      returnKeyType="done"
      selectTextOnFocus
      style={[styles.campoNumero, grande && styles.campoNumeroGrande, invalido && styles.campoNumeroInvalido]}
    />
  );
}
