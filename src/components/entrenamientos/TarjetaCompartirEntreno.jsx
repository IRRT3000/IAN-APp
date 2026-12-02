/**
 * Imagen del entreno del día que se comparte (Spec 085, RF-2). 320 × 400 fijos (4:5): es lo que se captura.
 * Sin datos del perfil. La letra no escala (maxFontSizeMultiplier 1) para que la imagen nunca se desborde.
 * Spec 148: `variante` elige la imagen ('entreno' por defecto, 'analisis' y 'progreso' (Spec 151) en 9:16). Una variante nueva (p. ej.
 * 'progreso') añade su entrada en `VARIANTES_TARJETA` y su rama aquí.
 */
import React, { forwardRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text as TextoBase } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import { formatearPesoSerie } from '../../utils/formatoNumero';
import { NOMBRE_APP, fechaTarjeta, textoRestantes } from '../../utils/tarjetaCompartir';
import TarjetaCompartirAnalisis, { ALTO_TARJETA_ANALISIS, ANCHO_TARJETA_ANALISIS } from './TarjetaCompartirAnalisis';
import TarjetaCompartirProgreso, { ALTO_TARJETA_PROGRESO, ANCHO_TARJETA_PROGRESO } from './TarjetaCompartirProgreso';

export const ANCHO_TARJETA = 320;
export const ALTO_TARJETA = 400;

/** Tamaño de la vista previa (lo que se captura) y de la imagen final de cada variante. */
export const VARIANTES_TARJETA = Object.freeze({
  entreno: { ancho: ANCHO_TARJETA, alto: ALTO_TARJETA, captura: { width: 1080, height: 1350 } }, // 4:5
  analisis: { ancho: ANCHO_TARJETA_ANALISIS, alto: ALTO_TARJETA_ANALISIS, captura: { width: 1080, height: 1920 } }, // 9:16
  // Spec 151: «Inicio → Ahora» de un ejercicio, también 9:16.
  progreso: { ancho: ANCHO_TARJETA_PROGRESO, alto: ALTO_TARJETA_PROGRESO, captura: { width: 1080, height: 1920 } },
});

/** La variante conocida o 'entreno'. */
export const varianteTarjeta = (variante) => (Object.prototype.hasOwnProperty.call(VARIANTES_TARJETA, variante ?? '') ? variante : 'entreno');

const Text = (props) => <TextoBase maxFontSizeMultiplier={1} {...props} />;

/** Resumen para lectores de pantalla: la tarjeta es un solo elemento. */
export function etiquetaTarjeta(fecha, resumen) {
  const partes = [
    `Imagen del entreno del ${fechaTarjeta(fecha)}`,
    `${resumen.ejercicios} ${resumen.ejercicios === 1 ? 'ejercicio' : 'ejercicios'}, ${resumen.series} series, ${formatearPesoSerie(resumen.volumen)} kilos de volumen`,
    ...resumen.filas.map((f) => `${f.nombre}: ${f.detalle.replace(' kg', ' kilos')}${f.record ? ', récord' : ''}`),
    resumen.restantes > 0 ? textoRestantes(resumen.restantes) : null,
  ];
  return partes.filter(Boolean).join('. ');
}

function Cifra({ valor, unidad, etiqueta }) {
  return (
    <View style={styles.cifra}>
      <Text style={styles.cifraValor} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
        {valor}
        {unidad ? <Text style={styles.cifraUnidad}>{` ${unidad}`}</Text> : null}
      </Text>
      <Text style={styles.cifraEtiqueta}>{etiqueta}</Text>
    </View>
  );
}

const TarjetaCompartirEntreno = forwardRef(function TarjetaCompartirEntreno(
  { fecha, resumen, variante, analisis, datosSesion, progreso },
  ref
) {
  if (varianteTarjeta(variante) === 'progreso') {
    return <TarjetaCompartirProgreso ref={ref} progreso={progreso} />;
  }
  if (varianteTarjeta(variante) === 'analisis') {
    return <TarjetaCompartirAnalisis ref={ref} fecha={fecha} analisis={analisis} datosSesion={datosSesion} />;
  }
  return (
    <View
      ref={ref}
      collapsable={false}
      style={styles.tarjeta}
      accessible
      accessibilityRole="image"
      accessibilityLabel={etiquetaTarjeta(fecha, resumen)}
    >
      <View style={styles.cabecera}>
        <Text style={styles.marca}>{NOMBRE_APP}</Text>
        <Text style={styles.etiqueta}>Entreno</Text>
      </View>
      <Text style={styles.fecha} numberOfLines={1}>
        {fechaTarjeta(fecha)}
      </Text>

      <View style={styles.cifras}>
        <Cifra valor={String(resumen.ejercicios)} etiqueta="Ejercicios" />
        <Cifra valor={String(resumen.series)} etiqueta="Series" />
        <Cifra valor={formatearPesoSerie(resumen.volumen)} unidad="kg" etiqueta="Volumen" />
      </View>

      <View style={styles.filas}>
        {resumen.filas.map((f) => (
          <View key={String(f.id)} style={styles.fila}>
            <Text style={styles.nombre} numberOfLines={1}>
              {f.nombre}
            </Text>
            {f.record ? <Feather name="award" size={14} color={C.accent} style={styles.iconoRecord} /> : null}
            <Text style={[styles.detalle, f.record && styles.detalleRecord]} numberOfLines={1}>
              {f.detalle}
            </Text>
          </View>
        ))}
        {resumen.restantes > 0 ? <Text style={styles.restantes}>{textoRestantes(resumen.restantes)}</Text> : null}
      </View>
    </View>
  );
});

export default TarjetaCompartirEntreno;

const C = TOKENS.colors;
const T = TOKENS.typography;
const S = TOKENS.spacing;

const styles = StyleSheet.create({
  tarjeta: {
    width: ANCHO_TARJETA,
    height: ALTO_TARJETA,
    backgroundColor: C.canvas,
    borderRadius: TOKENS.radii.lg,
    borderWidth: 1,
    borderColor: C.borderDefault,
    padding: S.lg,
    overflow: 'hidden',
  },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  marca: { ...T.headline, color: C.accent, letterSpacing: 2 },
  etiqueta: { ...T.label, color: C.textMuted },
  fecha: { ...T.callout, color: C.textSecondary, marginTop: S.xs },
  cifras: { flexDirection: 'row', marginTop: S.lg, gap: S.sm },
  cifra: { flex: 1 },
  cifraValor: { ...T.metricM, color: C.textPrimary },
  cifraUnidad: { ...T.callout, color: C.textSecondary },
  cifraEtiqueta: { ...T.caption, color: C.textMuted, marginTop: S.xs },
  filas: { flex: 1, marginTop: S.lg },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: S.xs,
    borderBottomWidth: 1,
    borderBottomColor: C.borderSubtle,
  },
  nombre: { ...T.callout, color: C.textPrimary, flex: 1, marginRight: S.sm },
  iconoRecord: { marginRight: S.xs },
  detalle: { ...T.callout, color: C.textSecondary, fontVariant: ['tabular-nums'] },
  detalleRecord: { color: C.accent },
  restantes: { ...T.caption, color: C.textMuted, marginTop: S.sm },
});
