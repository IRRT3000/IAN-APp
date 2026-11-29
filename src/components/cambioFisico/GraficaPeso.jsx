/**
 * Tarjeta «Evolución del peso» de Físico (Spec 032, RF-2). Gráfica de barras con View, sin dependencias.
 * Spec 081: marca de tendencia por barra, ritmo semanal y fecha estimada de la meta de peso.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import { obtenerFechaLocal } from '../../utils/dateUtilsLocal';
import { formatearKg } from '../../utils/progresoEjercicio';
import { muestrearPuntos, resumenPeso, seriePeso } from '../../utils/evolucionPeso';
import {
  DIAS_DATO_VIEJO,
  DIAS_MINIMOS_FECHA_META,
  diasEntre,
  estimarFechaMeta,
  fechaCortaConAnio,
  formatearRitmo,
  ritmoSemanal,
  serieTendencia,
} from '../../utils/tendenciaPeso';
import { cargarPesoObjetivo } from '../../services/preferenciaPesoObjetivo';
import ModalPesoObjetivo from './ModalPesoObjetivo';
import { Boton } from '../base';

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

/** Línea de tendencia: «Tendencia: 78,4 kg · −0,4 kg por semana» y su lectura accesible. */
export function textoTendencia(tendenciaKg, ritmo) {
  const base = `Tendencia: ${formatearKg(tendenciaKg)} kg`;
  const leidoBase = `Tendencia: ${formatearKg(tendenciaKg)} kilos`;
  if (ritmo === null || ritmo === undefined) return { texto: base, leido: leidoBase };
  if (ritmo === 0 || formatearRitmo(ritmo) === '0') {
    return { texto: `${base} · 0 kg por semana`, leido: `${leidoBase}, sin cambio por semana` };
  }
  const signo = ritmo < 0 ? '−' : '+';
  return {
    texto: `${base} · ${signo}${formatearRitmo(ritmo)} kg por semana`,
    leido: `${leidoBase}, ${ritmo < 0 ? 'bajando' : 'subiendo'} ${formatearRitmo(ritmo)} kilos por semana`,
  };
}

/** Frase de la meta según `estimarFechaMeta` (Spec 081, RF-4). */
export function textoFechaMeta(estimacion, metaKg) {
  if (!estimacion) return '';
  const meta = `${formatearKg(metaKg)} kg`;
  switch (estimacion.estado) {
    case 'alcanzada':
      return `Ya estás en tu meta de ${meta}`;
    case 'fecha':
      return `A este ritmo llegas a ${meta} hacia el ${fechaCortaConAnio(estimacion.fecha)}`;
    case 'lejos':
      return `A este ritmo, tu meta de ${meta} aún queda lejos`;
    case 'sentidoContrario':
      return `Ahora te alejas de tu meta de ${meta}`;
    case 'estable':
      return 'Tu peso está estable';
    default:
      return '';
  }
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
  const [pesoObjetivo, setPesoObjetivo] = useState(null);
  const [modalMeta, setModalMeta] = useState(false);
  const fechaHoy = hoy || obtenerFechaLocal();
  const puntos = useMemo(() => seriePeso(registros, { dias, hoy: fechaHoy }), [registros, dias, fechaHoy]);
  const resumen = useMemo(() => resumenPeso(puntos), [puntos]);
  const rango = RANGOS_PESO.find((r) => r.dias === dias) ?? RANGOS_PESO[1];
  const barras = useMemo(() => muestrearPuntos(puntos, MAX_BARRAS_PESO), [puntos]);

  // Spec 081: la tendencia, el ritmo y la fecha salen siempre de todo el historial (no del rango elegido).
  const tendencia = useMemo(
    () => serieTendencia(seriePeso(registros, { dias: 0, hoy: fechaHoy })),
    [registros, fechaHoy]
  );
  const tendenciaPorFecha = useMemo(() => new Map(tendencia.map((p) => [p.fecha, p])), [tendencia]);
  const ultimoTendencia = tendencia.length > 0 ? tendencia[tendencia.length - 1] : null;
  const diasDesdeUltimo = ultimoTendencia ? diasEntre(ultimoTendencia.fecha, fechaHoy) : 0;
  const datoViejo = diasDesdeUltimo > DIAS_DATO_VIEJO;
  const ritmo = useMemo(() => ritmoSemanal(tendencia), [tendencia]);
  // Spec 105 (D4): sin 14 días entre el primer y el último peso, lo que depende del ritmo (fecha, «lejos»,
  // estable, sentido contrario) no se muestra; «Ya estás en tu meta» no depende del ritmo y sí se muestra.
  const diasHistorial = ultimoTendencia ? diasEntre(tendencia[0].fecha, ultimoTendencia.fecha) : 0;
  const estimacion = useMemo(() => {
    if (!ultimoTendencia || datoViejo) return null;
    const e = estimarFechaMeta({
      tendenciaKg: ultimoTendencia.tendenciaExacta,
      ritmoKgSemana: ritmo,
      pesoObjetivoKg: pesoObjetivo,
      desde: ultimoTendencia.fecha,
      hoy: fechaHoy,
    });
    if (diasHistorial < DIAS_MINIMOS_FECHA_META && e?.estado !== 'alcanzada') return null;
    return e;
  }, [ultimoTendencia, datoViejo, diasHistorial, ritmo, pesoObjetivo, fechaHoy]);
  const lineaTendencia = ultimoTendencia ? textoTendencia(ultimoTendencia.tendenciaKg, datoViejo ? null : ritmo) : null;
  const lineaMeta = textoFechaMeta(estimacion, pesoObjetivo);

  // Escala de las barras: pesos y tendencias visibles juntos (MÍN y MÁX siguen siendo solo pesos).
  const escala = useMemo(() => {
    const valores = barras.flatMap((p) => {
      const t = tendenciaPorFecha.get(p.fecha);
      return t ? [p.pesoKg, t.tendenciaKg] : [p.pesoKg];
    });
    return valores.length > 0 ? { min: Math.min(...valores), max: Math.max(...valores) } : { min: 0, max: 0 };
  }, [barras, tendenciaPorFecha]);

  // Si el usuario guarda antes de que termine la carga, la carga tardía no pisa la meta nueva.
  const metaTocadaRef = useRef(false);
  useEffect(() => {
    let activo = true;
    cargarPesoObjetivo().then((kg) => {
      if (activo && !metaTocadaRef.current) setPesoObjetivo(kg);
    });
    return () => {
      activo = false;
    };
  }, []);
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
      <Text style={styles.etiqueta} accessibilityRole="header" aria-level={2}>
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
            accessibilityLabel={`${textoResumenPeso(resumen, rango.frase)}${
              lineaTendencia ? `. ${lineaTendencia.leido}` : ''
            }`}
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
                      { height: alturaBarra(p.pesoKg, escala.min, escala.max) },
                    ]}
                  />
                  {tendenciaPorFecha.has(p.fecha) ? (
                    <View
                      testID={`tendencia-peso-${indice}`}
                      style={[
                        styles.marcaTendencia,
                        {
                          bottom:
                            alturaBarra(tendenciaPorFecha.get(p.fecha).tendenciaKg, escala.min, escala.max) - 1,
                        },
                      ]}
                    />
                  ) : null}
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

      {lineaTendencia && tendencia.length >= 2 ? (
        <Text style={styles.lineaTendencia} accessibilityLabel={lineaTendencia.leido}>
          {lineaTendencia.texto}
        </Text>
      ) : null}
      {tendencia.length < 2 ? null : datoViejo ? (
        <Text style={styles.lineaMeta}>
          {`Tu último peso es de hace ${diasDesdeUltimo} días. Anota uno nuevo para ver tu ritmo.`}
        </Text>
      ) : lineaMeta ? (
        <Text style={styles.lineaMeta}>{lineaMeta}</Text>
      ) : null}

      <Boton
        variante="secundario"
        tamano="pequeno"
        icono="flag"
        texto={pesoObjetivo === null ? 'Fijar meta de peso' : `Meta: ${formatearKg(pesoObjetivo)} kg`}
        etiqueta={
          pesoObjetivo === null ? 'Fijar meta de peso' : `Meta: ${formatearKg(pesoObjetivo)} kg, cambiar la meta de peso`
        }
        onPress={() => setModalMeta(true)}
        style={styles.botonMeta}
      />
      {modalMeta ? (
        <ModalPesoObjetivo
          visible
          metaActual={pesoObjetivo}
          onCerrar={() => setModalMeta(false)}
          onGuardado={(kg) => {
            metaTocadaRef.current = true;
            setPesoObjetivo(kg);
            setModalMeta(false);
          }}
        />
      ) : null}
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
  marcaTendencia: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
    borderRadius: 1,
    backgroundColor: TOKENS.colors.accent,
  },
  lineaTendencia: { ...TOKENS.typography.callout, color: TOKENS.colors.textPrimary, marginTop: TOKENS.spacing.md },
  lineaMeta: { ...TOKENS.typography.callout, color: TOKENS.colors.textSecondary, marginTop: TOKENS.spacing.xs },
  botonMeta: { alignSelf: 'flex-start', marginTop: TOKENS.spacing.md },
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
