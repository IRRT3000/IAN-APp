/**
 * Tarjeta «Evolución del peso» de Físico (Spec 032, RF-2). Gráfica de barras con View, sin dependencias.
 * Spec 081: marca de tendencia por barra, ritmo semanal y fecha estimada de la meta de peso.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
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
import { Boton, Tocable } from '../base';
import { anchoTextoEstimado, escalaCompacta } from '../../utils/anchoTexto';
import { useEscalaEfectiva } from '../../utils/escalaTexto';
import {
  ANCHO_FECHA_EJE,
  HUECO_BARRAS_PESO,
  anchoFechaEje,
  barraLlevaFecha,
  cadaCuantasFechas,
  pasoEtiquetas,
} from '../../utils/ejeFechas';

export const RANGOS_PESO = [
  { dias: 30, titulo: '30 d', nombre: 'Últimos 30 días', frase: 'en los últimos 30 días' },
  { dias: 90, titulo: '90 d', nombre: 'Últimos 90 días', frase: 'en los últimos 90 días' },
  { dias: 365, titulo: '1 año', nombre: 'Último año', frase: 'en el último año' },
  { dias: 0, titulo: 'Todo', nombre: 'Todo el historial', frase: 'en todo el historial' },
];
export const MAX_BARRAS_PESO = 24;
const ALTURA_MAXIMA = 120;
const ALTURA_MINIMA = 12;

/**
 * Spec 173 (CA-2): la escala abarca al menos 4 kg, centrada en los datos, para que medio kilo no parezca
 * un salto enorme (antes 57,5 → 58 iba de la barra mínima a la máxima).
 */
export const RANGO_MIN_ESCALA_KG = 4;
export function escalaConRangoMinimo(min, max) {
  if (max - min >= RANGO_MIN_ESCALA_KG) return { min, max };
  const centro = (min + max) / 2;
  return { min: centro - RANGO_MIN_ESCALA_KG / 2, max: centro + RANGO_MIN_ESCALA_KG / 2 };
}

export const alturaBarra = (peso, minimo, maximo) =>
  maximo === minimo
    ? Math.round((ALTURA_MINIMA + ALTURA_MAXIMA) / 2)
    : Math.round(ALTURA_MINIMA + ((peso - minimo) / (maximo - minimo)) * (ALTURA_MAXIMA - ALTURA_MINIMA));

const fechaCorta = (fecha, conAnio) => {
  const [anio, mes, dia] = String(fecha).split('-');
  return conAnio ? `${dia}/${mes}/${String(anio).slice(2)}` : `${dia}/${mes}`;
};

const HUECO_BARRAS = HUECO_BARRAS_PESO;
const ALTO_LINEA_FECHA = 14;
/** Spec 110 (I5): ancho de la gráfica hasta el primer `onLayout`. */
export const ANCHO_GRAFICA_INICIAL = 300;
// Spec 124: el reparto de fechas del eje vive en `utils/ejeFechas` (lo comparte la gráfica de cada ejercicio).
export { ANCHO_FECHA_EJE, anchoFechaEje, cadaCuantasFechas, pasoEtiquetas };

/**
 * Spec 110: cuántas cajas de una fila de `n` caben (n, 2 o 1) si cada una necesita `minimo` px.
 * Antes de medir (ancho 0) se queda en `n`.
 */
export function columnasQueCaben({ ancho, n = 4, minimo, hueco = TOKENS.spacing.sm } = {}) {
  const a = Number(ancho);
  if (!Number.isFinite(a) || a <= 0) return n;
  return [n, 2, 1].find((c) => (a - hueco * (c - 1)) / c >= minimo) ?? 1;
}

const PADDING_CIFRA = TOKENS.spacing.sm;
const ANCHO_ICONO_CAMBIO = 12 + 4;
/**
 * Spec 110 (RF-4, I5): columnas de las cifras (Actual, Cambio, Mín, Máx): 4 si cabe el título más largo
 * («Cambio» con su icono; Spec 161: `em` de minúsculas) y la cifra más larga; si no, 2×2 (o una por fila en pantallas muy estrechas).
 */
export function columnasCifras({ ancho, escala = 1, valores = [] } = {}) {
  const e = escalaCompacta(escala);
  const titulo =
    anchoTextoEstimado('Cambio', { fontSize: TOKENS.typography.label.fontSize, letterSpacing: TOKENS.typography.label.letterSpacing, escala: e, em: 0.58 }) +
    ANCHO_ICONO_CAMBIO;
  const valor = Math.max(0, ...valores.map((v) => anchoTextoEstimado(v, { fontSize: TOKENS.fontSize.base, letterSpacing: -0.3, escala: e, em: 0.58 })));
  return columnasQueCaben({ ancho, n: 4, minimo: Math.max(titulo, valor) + PADDING_CIFRA * 2 });
}

/** Spec 110 (RF-4): columnas de la fila de rangos (30 d, 90 d, 1 año, Todo). */
export function columnasRangos({ ancho, escala = 1 } = {}) {
  const e = escalaCompacta(escala);
  const texto = Math.max(...RANGOS_PESO.map((r) => anchoTextoEstimado(r.titulo, { fontSize: TOKENS.typography.callout.fontSize, escala: e })));
  return columnasQueCaben({ ancho, n: RANGOS_PESO.length, minimo: texto + TOKENS.spacing.xs * 2 + TOKENS.borders.width * 2 });
}

const estiloColumnas = (columnas) =>
  columnas >= 4 ? null : { flexBasis: columnas === 2 ? '45%' : '100%' };

export { barraLlevaFecha };

export function textoResumenPeso(resumen, frase) {
  if (!resumen) return '';
  if (resumen.cambio === 0) return `Peso ${frase}: se mantiene en ${formatearKg(resumen.final)} kilos`;
  return `Peso ${frase}: de ${formatearKg(resumen.inicial)} a ${formatearKg(resumen.final)} kilos, ${formatearKg(
    Math.abs(resumen.cambio)
  )} ${resumen.cambio < 0 ? 'menos' : 'más'}`;
}

/** Línea de tendencia: «Tendencia: 78,4 kg · −0,4 kg por semana» y su lectura accesible (Spec 190). */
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

// Spec 110 (I5): sin `adjustsFontSizeToFit` (en la web no hace nada); si no caben 4, la fila pasa a 2×2.
function Cifra({ titulo, nombre, valor, estiloColumna }) {
  return (
    <View style={[styles.cifra, estiloColumna]} accessible accessibilityLabel={`${nombre}: ${valor.replace(' kg', ' kilos')}`}>
      <Text style={styles.cifraTitulo} numberOfLines={1} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
        {titulo}
      </Text>
      <Text style={styles.cifraValor} numberOfLines={1} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
        {valor}
      </Text>
    </View>
  );
}

export default function GraficaPeso({ registros, hoy }) {
  const [dias, setDias] = useState(90);
  const [pesoObjetivo, setPesoObjetivo] = useState(null);
  const [modalMeta, setModalMeta] = useState(false);
  // Spec 110 (I5): ancho útil de la tarjeta (el mismo para rangos, cifras y barras).
  const [anchoGrafica, setAnchoGrafica] = useState(ANCHO_GRAFICA_INICIAL);
  const escalaTexto = Math.min(useEscalaEfectiva(), TOKENS.escalaTexto.compacta);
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
    return valores.length > 0 ? escalaConRangoMinimo(Math.min(...valores), Math.max(...valores)) : { min: 0, max: 0 };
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
  // Spec 110 (RF-4): el paso depende del ancho medido y de la escala, para que cada fecha tenga sitio.
  const pasoEtiqueta = cadaCuantasFechas({ puntos: barras, anchoGrafica, escala: escalaTexto, cruzaAnio });
  const ultima = barras.length - 1;
  const lleveFecha = (indice) => barraLlevaFecha(indice, barras.length, pasoEtiqueta);
  const anchoFecha = anchoFechaEje(cruzaAnio, escalaTexto);
  const anchoColumna = barras.length > 0 ? (anchoGrafica - HUECO_BARRAS * (barras.length - 1)) / barras.length : 0;
  const altoFilaFecha = Math.ceil(ALTO_LINEA_FECHA * escalaTexto) + 2;
  // Spec 184: si la fecha cabe en su columna, todas van centradas bajo su barra (también la primera y la última).
  const posicionFecha = (indice) =>
    anchoColumna >= anchoFecha
      ? { left: (anchoColumna - anchoFecha) / 2 }
      : indice === 0
      ? styles.fechaInicial
      : indice === ultima
        ? styles.fechaFinal
        : { left: (anchoColumna - anchoFecha) / 2 };

  const cambio = resumen?.cambio ?? 0;
  const iconoCambio = cambio < 0 ? 'trending-down' : cambio > 0 ? 'trending-up' : 'minus';
  const textoCambio = `${cambio > 0 ? '+' : cambio < 0 ? '−' : ''}${formatearKg(Math.abs(cambio))} kg`;
  const valoresCifras = resumen
    ? [`${formatearKg(resumen.final)} kg`, textoCambio, `${formatearKg(resumen.minimo)} kg`, `${formatearKg(resumen.maximo)} kg`]
    : [];
  const columnaCifra = estiloColumnas(columnasCifras({ ancho: anchoGrafica, escala: escalaTexto, valores: valoresCifras }));
  const columnaRango = estiloColumnas(columnasRangos({ ancho: anchoGrafica, escala: escalaTexto }));
  const alMedirTarjeta = (e) => {
    const ancho = e?.nativeEvent?.layout?.width;
    if (!Number.isFinite(ancho) || ancho <= 0) return;
    const util = Math.max(0, ancho - (TOKENS.spacing.md + TOKENS.borders.width) * 2);
    setAnchoGrafica((previo) => (Math.abs(previo - util) < 0.5 ? previo : util));
  };

  return (
    <View testID="tarjeta-grafica-peso" style={styles.tarjeta} onLayout={alMedirTarjeta}>
      <Text style={styles.etiqueta} accessibilityRole="header" aria-level={2}>
        Evolución del peso
      </Text>

      <View style={styles.selector} accessibilityRole="radiogroup" accessibilityLabel="Rango de la gráfica de peso">
        {RANGOS_PESO.map((r) => {
          const activa = r.dias === dias;
          return (
            <Tocable
              key={r.dias}
              accessibilityRole="radio"
              accessibilityLabel={r.nombre}
              aria-checked={activa}
              style={[styles.opcion, columnaRango, activa && styles.opcionActiva]}
              onPress={() => setDias(r.dias)}
            >
              <Text style={[styles.textoOpcion, activa && styles.textoOpcionActiva]} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
                {r.titulo}
              </Text>
            </Tocable>
          );
        })}
      </View>

      {puntos.length < 2 ? (
        <Text style={styles.ayuda}>
          {puntos.length === 1
            ? `Un registro ${rango.frase}: ${formatearKg(puntos[0].pesoKg)} kg. Registra tu peso otro día para ver la evolución.`
            : 'Registra tu peso otro día para ver la evolución.'}
        </Text>
      ) : (
        <>
          <View style={styles.filaCifras}>
            <Cifra titulo="Actual" nombre="Peso actual" valor={valoresCifras[0]} estiloColumna={columnaCifra} />
            <View
              style={[styles.cifra, columnaCifra]}
              accessible
              accessibilityLabel={
                cambio === 0
                  ? 'Cambio: sin cambio'
                  : `Cambio: ${formatearKg(Math.abs(cambio))} kilos ${cambio < 0 ? 'menos' : 'más'}`
              }
            >
              <View style={styles.filaCambio}>
                <Text style={styles.cifraTitulo} numberOfLines={1} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
                  Cambio
                </Text>
                <Feather name={iconoCambio} size={12} color={TOKENS.colors.textSecondary} style={{ marginLeft: 4 }} />
              </View>
              <Text style={styles.cifraValor} numberOfLines={1} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
                {textoCambio}
              </Text>
            </View>
            <Cifra titulo="Mín" nombre="Mínimo" valor={valoresCifras[2]} estiloColumna={columnaCifra} />
            <Cifra titulo="Máx" nombre="Máximo" valor={valoresCifras[3]} estiloColumna={columnaCifra} />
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
                {/* Spec 110 (I5): la fecha va en posición absoluta, centrada bajo su barra y con ancho fijo
                    (también `maxWidth`: en la web `numberOfLines` pone `max-width: 100%` de la columna). */}
                <View style={[styles.filaFecha, { height: altoFilaFecha }]}>
                  {lleveFecha(indice) ? (
                    <Text
                      style={[styles.fecha, { width: anchoFecha, maxWidth: anchoFecha }, posicionFecha(indice)]}
                      numberOfLines={1}
                      maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}
                    >
                      {fechaCorta(p.fecha, cruzaAnio)}
                    </Text>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
          {/* Spec 190 (CA-3): qué es la raya; el lector ya la tiene en el resumen. */}
          {tendenciaPorFecha.size > 0 ? (
            <View
              style={styles.leyenda}
              aria-hidden
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              <View style={styles.rayaLeyenda} />
              <Text style={styles.textoLeyenda}>Tendencia</Text>
            </View>
          ) : null}
        </>
      )}

      {lineaTendencia && tendencia.length >= 2 ? (
        <>
          <Text style={styles.lineaTendencia} accessibilityLabel={lineaTendencia.leido}>
            {lineaTendencia.texto}
          </Text>
          {/* Spec 210: por qué no coincide con el cambio de la semana. */}
          <Text style={styles.ayudaTendencia}>Tu peso sin los altibajos de cada día: cambia poco a poco.</Text>
        </>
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
  selector: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginBottom: TOKENS.spacing.md },
  // Spec 054: los rangos con el aspecto de base/Chip (solo estilos; se mantienen los roles).
  opcion: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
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
  textoOpcion: { ...TOKENS.typography.callout, fontWeight: '600', color: TOKENS.colors.textSecondary, textAlign: 'center' },
  textoOpcionActiva: { color: TOKENS.colors.textInverse },
  ayuda: { fontSize: TOKENS.fontSize.sm, color: TOKENS.colors.textSecondary },
  filaCifras: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginBottom: TOKENS.spacing.md },
  cifra: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.sm,
  },
  cifraTitulo: { ...TOKENS.typography.metricLabel },
  cifraValor: { ...TOKENS.typography.metricValue, fontSize: TOKENS.fontSize.base, marginTop: TOKENS.spacing.xs },
  filaCambio: { flexDirection: 'row', alignItems: 'center' },
  grafica: { flexDirection: 'row', alignItems: 'flex-end', gap: HUECO_BARRAS },
  columna: { flex: 1, alignItems: 'center' },
  zonaBarra: { height: ALTURA_MAXIMA, justifyContent: 'flex-end', width: '100%' },
  // Spec 184: con pocas barras no se estiran a bloques de media tarjeta; van centradas en su columna.
  barra: { width: '100%', maxWidth: TOKENS.spacing.xxl, alignSelf: 'center', borderRadius: TOKENS.radii.xs, backgroundColor: TOKENS.colors.borderStrong },
  barraActual: { backgroundColor: TOKENS.colors.accentWhite },
  // Spec 184: la marca mide como la barra, no toda la columna.
  marcaTendencia: {
    position: 'absolute',
    width: '100%',
    maxWidth: TOKENS.spacing.xxl,
    alignSelf: 'center',
    height: 2,
    borderRadius: 1,
    backgroundColor: TOKENS.colors.accent,
  },
  leyenda: { flexDirection: 'row', alignItems: 'center', marginTop: TOKENS.spacing.sm },
  rayaLeyenda: { width: TOKENS.spacing.md, height: 2, borderRadius: 1, backgroundColor: TOKENS.colors.accent, marginRight: TOKENS.spacing.xs },
  textoLeyenda: { ...TOKENS.typography.caption, color: TOKENS.colors.textMuted },
  lineaTendencia: { ...TOKENS.typography.callout, color: TOKENS.colors.textPrimary, marginTop: TOKENS.spacing.md },
  ayudaTendencia: { ...TOKENS.typography.caption, color: TOKENS.colors.textSecondary, marginTop: TOKENS.spacing.xs },
  lineaMeta: { ...TOKENS.typography.callout, color: TOKENS.colors.textSecondary, marginTop: TOKENS.spacing.xs },
  botonMeta: { alignSelf: 'flex-start', marginTop: TOKENS.spacing.md },
  filaFecha: { width: '100%', marginTop: TOKENS.spacing.xs },
  fecha: {
    position: 'absolute',
    top: 0,
    fontSize: TOKENS.fontSize.xs,
    lineHeight: ALTO_LINEA_FECHA,
    fontVariant: ['tabular-nums'],
    color: TOKENS.colors.textMuted,
    textAlign: 'center',
  },
  // Las fechas de los extremos crecen hacia dentro para que no se recorten.
  fechaInicial: { left: 0, textAlign: 'left' },
  fechaFinal: { right: 0, textAlign: 'right' },
});
