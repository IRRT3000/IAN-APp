/**
 * Tarjeta «Evolución del peso» de Físico (Spec 032, RF-2). Gráfica de barras con View, sin dependencias.
 */
import React, { useMemo, useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import { obtenerFechaLocal } from '../../utils/dateUtilsLocal';
import { formatearKg } from '../../utils/progresoEjercicio';
import { muestrearPuntos, resumenPeso, seriePeso } from '../../utils/evolucionPeso';

export const RANGOS_PESO = [
  { dias: 30, titulo: '30 d', nombre: 'Últimos 30 días', frase: 'en los últimos 30 días' },
  { dias: 90, titulo: '90 d', nombre: 'Últimos 90 días', frase: 'en los últimos 90 días' },
  { dias: 365, titulo: '1 año', nombre: 'Último año', frase: 'en el último año' },
  { dias: 0, titulo: 'Todo', nombre: 'Todo el historial', frase: 'en todo el historial' },
];
export const MAX_BARRAS_PESO = 24;
const ALTURA_MAXIMA = 120;
const ALTURA_MINIMA = 12;

export const alturaBarra = (peso, minimo, maximo) =>
  maximo === minimo
    ? Math.round((ALTURA_MINIMA + ALTURA_MAXIMA) / 2)
    : Math.round(ALTURA_MINIMA + ((peso - minimo) / (maximo - minimo)) * (ALTURA_MAXIMA - ALTURA_MINIMA));

const fechaCorta = (fecha, conAnio) => {
  const [anio, mes, dia] = String(fecha).split('-');
  return conAnio ? `${dia}/${mes}/${String(anio).slice(2)}` : `${dia}/${mes}`;
};

/** Cada cuántas barras va una fecha: con muchas barras, solo en algunas para que no se pisen. */
export const pasoEtiquetas = (total, cruzaAnio) => (total > 6 ? Math.ceil(total / (cruzaAnio ? 3 : 5)) : 1);

/** La primera siempre lleva fecha; las demás cuentan desde la última y nunca a menos de un paso de la primera. */
export const barraLlevaFecha = (indice, total, paso) =>
  indice === 0 || ((total - 1 - indice) % paso === 0 && indice >= paso);

export function textoResumenPeso(resumen, frase) {
  if (!resumen) return '';
  if (resumen.cambio === 0) return `Peso ${frase}: se mantiene en ${formatearKg(resumen.final)} kilos`;
  return `Peso ${frase}: de ${formatearKg(resumen.inicial)} a ${formatearKg(resumen.final)} kilos, ${formatearKg(
    Math.abs(resumen.cambio)
  )} ${resumen.cambio < 0 ? 'menos' : 'más'}`;
}

function Cifra({ titulo, nombre, valor }) {
  return (
    <View style={styles.cifra} accessible accessibilityLabel={`${nombre}: ${valor.replace(' kg', ' kilos')}`}>
      <Text style={styles.cifraTitulo} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
        {titulo}
      </Text>
      <Text
        style={styles.cifraValor}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}
      >
        {valor}
      </Text>
    </View>
  );
}

export default function GraficaPeso({ registros, hoy }) {
  const [dias, setDias] = useState(90);
  const fechaHoy = hoy || obtenerFechaLocal();
  const puntos = useMemo(() => seriePeso(registros, { dias, hoy: fechaHoy }), [registros, dias, fechaHoy]);
  const resumen = useMemo(() => resumenPeso(puntos), [puntos]);
  const rango = RANGOS_PESO.find((r) => r.dias === dias) ?? RANGOS_PESO[1];
  const barras = useMemo(() => muestrearPuntos(puntos, MAX_BARRAS_PESO), [puntos]);
  const cruzaAnio = barras.length > 0 && barras[0].fecha.slice(0, 4) !== barras[barras.length - 1].fecha.slice(0, 4);
  // Con muchas barras, la fecha solo va en algunas (siempre la primera y la última).
  const pasoEtiqueta = pasoEtiquetas(barras.length, cruzaAnio);
  const ultima = barras.length - 1;
  const lleveFecha = (indice) => barraLlevaFecha(indice, barras.length, pasoEtiqueta);

  const cambio = resumen?.cambio ?? 0;
  const iconoCambio = cambio < 0 ? 'trending-down' : cambio > 0 ? 'trending-up' : 'minus';
  const textoCambio = `${cambio > 0 ? '+' : cambio < 0 ? '−' : ''}${formatearKg(Math.abs(cambio))} kg`;

  return (
    <View style={styles.tarjeta}>
      <Text style={styles.etiqueta} accessibilityRole="header">
        EVOLUCIÓN DEL PESO
      </Text>

      <View style={styles.selector} accessibilityRole="radiogroup" accessibilityLabel="Rango de la gráfica de peso">
        {RANGOS_PESO.map((r) => {
          const activa = r.dias === dias;
          return (
            <TouchableOpacity
              key={r.dias}
              accessibilityRole="radio"
              accessibilityLabel={r.nombre}
              aria-checked={activa}
              style={[styles.opcion, activa && styles.opcionActiva]}
              onPress={() => setDias(r.dias)}
            >
              <Text style={[styles.textoOpcion, activa && styles.textoOpcionActiva]} numberOfLines={1}>
                {r.titulo}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {puntos.length < 2 ? (
        <Text style={styles.ayuda}>
          {puntos.length === 1
            ? `${formatearKg(puntos[0].pesoKg)} kg registrados ${rango.frase}. Registra tu peso otro día para ver la evolución.`
            : 'Registra tu peso otro día para ver la evolución.'}
        </Text>
      ) : (
        <>
          <View style={styles.filaCifras}>
            <Cifra titulo="ACTUAL" nombre="Peso actual" valor={`${formatearKg(resumen.final)} kg`} />
            <View
              style={styles.cifra}
              accessible
              accessibilityLabel={
                cambio === 0
                  ? 'Cambio: sin cambio'
                  : `Cambio: ${formatearKg(Math.abs(cambio))} kilos ${cambio < 0 ? 'menos' : 'más'}`
              }
            >
              <View style={styles.filaCambio}>
                <Text style={styles.cifraTitulo} numberOfLines={1} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
                  CAMBIO
                </Text>
                <Feather name={iconoCambio} size={12} color={TOKENS.colors.textSecondary} style={{ marginLeft: 4 }} />
              </View>
              <Text
                style={styles.cifraValor}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}
              >
                {textoCambio}
              </Text>
            </View>
            <Cifra titulo="MÍN" nombre="Mínimo" valor={`${formatearKg(resumen.minimo)} kg`} />
            <Cifra titulo="MÁX" nombre="Máximo" valor={`${formatearKg(resumen.maximo)} kg`} />
          </View>

          <View
            testID="grafica-peso"
            style={styles.grafica}
            accessible
            accessibilityRole="image"
            accessibilityLabel={textoResumenPeso(resumen, rango.frase)}
          >
            {barras.map((p, indice) => (
              <View
                key={p.fecha}
                style={styles.columna}
                aria-hidden
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
              >
                <View style={styles.zonaBarra}>
                  <View
                    testID={`barra-peso-${indice}`}
                    style={[
                      styles.barra,
                      indice === ultima && styles.barraActual,
                      { height: alturaBarra(p.pesoKg, resumen.minimo, resumen.maximo) },
                    ]}
                  />
                </View>
                <Text
                  style={[
                    styles.fecha,
                    indice === 0 && styles.fechaInicial,
                    indice === ultima && styles.fechaFinal,
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}
                >
                  {lleveFecha(indice) ? fechaCorta(p.fecha, cruzaAnio) : ' '}
                </Text>
              </View>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: TOKENS.colors.surface,
    borderColor: TOKENS.colors.borderDefault,
    borderWidth: 1,
    borderRadius: TOKENS.radii.lg,
    padding: TOKENS.spacing.md,
    marginBottom: TOKENS.layout.cardGap, // Spec 054: mismo hueco que el resto de tarjetas
  },
  etiqueta: { ...TOKENS.typography.labelCategory, marginBottom: TOKENS.spacing.sm },
  selector: { flexDirection: 'row', gap: TOKENS.spacing.sm, marginBottom: TOKENS.spacing.md },
  // Spec 054: los rangos con el aspecto de base/Chip (solo estilos; se mantienen los roles).
  opcion: {
    flex: 1,
    minHeight: TOKENS.touchTarget.minSize,
    borderRadius: TOKENS.radii.md,
    borderWidth: TOKENS.borders.width,
    borderColor: TOKENS.colors.borderStrong,
    backgroundColor: TOKENS.colors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: TOKENS.spacing.xs,
  },
  opcionActiva: { backgroundColor: TOKENS.colors.accentWhite, borderColor: TOKENS.colors.accentWhite },
  textoOpcion: { ...TOKENS.typography.callout, fontWeight: '600', color: TOKENS.colors.textSecondary },
  textoOpcionActiva: { color: TOKENS.colors.textInverse },
  ayuda: { fontSize: 13, color: TOKENS.colors.textSecondary },
  filaCifras: { flexDirection: 'row', gap: TOKENS.spacing.sm, marginBottom: TOKENS.spacing.md },
  cifra: {
    flex: 1,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.sm,
  },
  cifraTitulo: { ...TOKENS.typography.metricLabel },
  cifraValor: { ...TOKENS.typography.metricValue, fontSize: 16, marginTop: TOKENS.spacing.xs },
  filaCambio: { flexDirection: 'row', alignItems: 'center' },
  grafica: { flexDirection: 'row', alignItems: 'flex-end', gap: 3 },
  columna: { flex: 1, alignItems: 'center' },
  zonaBarra: { height: ALTURA_MAXIMA, justifyContent: 'flex-end', width: '100%' },
  barra: { width: '100%', borderRadius: TOKENS.radii.xs, backgroundColor: TOKENS.colors.borderStrong },
  barraActual: { backgroundColor: TOKENS.colors.accentWhite },
  fecha: {
    fontSize: 11,
    color: TOKENS.colors.textMuted,
    marginTop: TOKENS.spacing.xs,
    width: 72,
    textAlign: 'center',
  },
  // Las fechas de los extremos crecen hacia dentro para que no se recorten.
  fechaInicial: { alignSelf: 'flex-start', textAlign: 'left' },
  fechaFinal: { alignSelf: 'flex-end', textAlign: 'right' },
});
