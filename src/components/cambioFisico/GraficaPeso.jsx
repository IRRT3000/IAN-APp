/**
 * Peso de Físico sin caja (Spec 290, CA-1 a CA-5; Spec 306, CA-7): último peso con su línea de tendencia, gráfica de línea SVG, rangos, cifras del
 * periodo y frase de ritmo. Spec 081: tendencia, ritmo semanal y fecha estimada de la meta de peso.
 */
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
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
  diasDelRitmo,
  formatearRitmo,
  ritmoSemanal,
  serieTendencia,
} from '../../utils/tendenciaPeso';
import { CifraHeroe, Tocable } from '../base';
import { fechaCortaEje } from '../../utils/ejeFechas';

export const RANGOS_PESO = [
  { dias: 30, titulo: '30 d', nombre: 'Últimos 30 días', frase: 'en los últimos 30 días' },
  { dias: 90, titulo: '90 d', nombre: 'Últimos 90 días', frase: 'en los últimos 90 días' },
  { dias: 365, titulo: '1 año', nombre: 'Último año', frase: 'en el último año' },
  { dias: 0, titulo: 'Todo', nombre: 'Todo el historial', frase: 'en todo el historial' },
];
export const MAX_PUNTOS_PESO = 24;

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

/**
 * Spec 310 (CA-1): redondea hacia fuera la escala de `escalaConRangoMinimo` con un paso de 0,5, 1, 2 o 5 kg
 * según el rango, y da 3 marcas (mínimo, medio y máximo); el medio cae en un múltiplo del paso.
 */
export function ejeRedondo(min, max) {
  const base = escalaConRangoMinimo(min, max);
  const rango = base.max - base.min;
  const paso = rango <= 2 ? 0.5 : rango <= 6 ? 1 : rango <= 15 ? 2 : 5;
  const abajo = Math.floor(base.min / paso + 1e-9) * paso;
  let arriba = Math.ceil(base.max / paso - 1e-9) * paso;
  if (Math.round((arriba - abajo) / paso) % 2 !== 0) arriba += paso;
  return { min: abajo, max: arriba, marcas: [abajo, (abajo + arriba) / 2, arriba] };
}

/** Spec 110 (I5): ancho de la gráfica hasta el primer `onLayout`. */
export const ANCHO_GRAFICA_INICIAL = 300;
const ALTO_GRAFICA = TOKENS.layout.graficaAlto;
// Hueco alrededor del dibujo para que el punto final no se recorte.
const MARGEN_GRAFICA = TOKENS.spacing.sm;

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

/**
 * Spec 290 (CA-5): «Bajas 0,4 kg por semana.», «Subes …» o «Te mantienes estable.», y detrás la frase de la meta
 * con su punto. Sin ritmo, solo la meta (o nada).
 */
export function fraseRitmo(ritmo, textoMeta, diasRitmo = null) {
  let ritmoTexto = '';
  if (ritmo !== null && ritmo !== undefined) {
    // Spec 307 (CA-6d): con los días del ritmo, se nombra el periodo para no contradecir el cambio del rango.
    const periodo = typeof diasRitmo === 'number' && diasRitmo > 0 ? ` en los últimos ${diasRitmo} días` : '';
    if (ritmo === 0 || formatearRitmo(ritmo) === '0') ritmoTexto = 'Te mantienes estable.';
    else ritmoTexto = `${ritmo < 0 ? 'Bajas' : 'Subes'} ${formatearRitmo(ritmo)} kg por semana${periodo}.`;
  }
  const meta = textoMeta ? `${textoMeta}.` : '';
  return [ritmoTexto, meta].filter(Boolean).join(' ');
}

// Spec 290 (CA-4): cifra del periodo sin fondo ni borde; se lee agrupada.
function Cifra({ titulo, valor, etiqueta, icono }) {
  return (
    <View style={styles.cifra} accessible accessibilityLabel={etiqueta ?? `${titulo}: ${valor.replace(' kg', ' kilos')}`}>
      <View style={styles.filaCifraTitulo}>
        <Text style={styles.cifraTitulo} numberOfLines={1} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
          {titulo}
        </Text>
        {icono ? <Feather name={icono} size={12} color={TOKENS.colors.textSecondary} style={styles.iconoCifra} /> : null}
      </View>
      <Text style={styles.cifraValor} numberOfLines={1} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
        {valor}
      </Text>
    </View>
  );
}

export default function GraficaPeso({ registros, hoy, pesoObjetivo = null }) {
  const [dias, setDias] = useState(90);
  // Spec 110 (I5): ancho medido del bloque (el de la gráfica).
  const [anchoGrafica, setAnchoGrafica] = useState(ANCHO_GRAFICA_INICIAL);
  // Spec 306 (CA-7): ancho medido de la columna del eje (máximo y mínimo), que se resta al de la línea.
  const [anchoEje, setAnchoEje] = useState(0);
  const fechaHoy = hoy || obtenerFechaLocal();
  const puntos = useMemo(() => seriePeso(registros, { dias, hoy: fechaHoy }), [registros, dias, fechaHoy]);
  const resumen = useMemo(() => resumenPeso(puntos), [puntos]);
  const rango = RANGOS_PESO.find((r) => r.dias === dias) ?? RANGOS_PESO[1];
  const muestras = useMemo(() => muestrearPuntos(puntos, MAX_PUNTOS_PESO), [puntos]);

  // Spec 081: la tendencia, el ritmo y la fecha salen siempre de todo el historial (no del rango elegido).
  const serieTotal = useMemo(() => seriePeso(registros, { dias: 0, hoy: fechaHoy }), [registros, fechaHoy]);
  const tendencia = useMemo(() => serieTendencia(serieTotal), [serieTotal]);
  const tendenciaPorFecha = useMemo(() => new Map(tendencia.map((p) => [p.fecha, p])), [tendencia]);
  const ultimoTendencia = tendencia.length > 0 ? tendencia[tendencia.length - 1] : null;
  const diasDesdeUltimo = ultimoTendencia ? diasEntre(ultimoTendencia.fecha, fechaHoy) : 0;
  const datoViejo = diasDesdeUltimo > DIAS_DATO_VIEJO;
  const ritmo = useMemo(() => ritmoSemanal(tendencia), [tendencia]);
  const diasRitmo = useMemo(() => diasDelRitmo(tendencia), [tendencia]);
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
  // Spec 290 (CA-5): con `estable`, «Te mantienes estable.» ya lo dice; no se repite «Tu peso está estable».
  const lineaMeta = estimacion?.estado === 'estable' ? '' : textoFechaMeta(estimacion, pesoObjetivo);
  const frase = datoViejo
    ? `Tu último peso es de hace ${diasDesdeUltimo} días. Anota uno nuevo para ver tu ritmo.`
    : fraseRitmo(ritmo, lineaMeta, diasRitmo);

  // Escala de la gráfica: pesos y tendencias visibles juntos (MÍN y MÁX siguen siendo solo pesos).
  const escala = useMemo(() => {
    const valores = muestras.flatMap((p) => {
      const t = tendenciaPorFecha.get(p.fecha);
      return t ? [p.pesoKg, t.tendenciaKg] : [p.pesoKg];
    });
    return valores.length > 0 ? ejeRedondo(Math.min(...valores), Math.max(...valores)) : { min: 0, max: 0, marcas: [] };
  }, [muestras, tendenciaPorFecha]);

  const alMedir = (e) => {
    const ancho = e?.nativeEvent?.layout?.width;
    if (!Number.isFinite(ancho) || ancho <= 0) return;
    setAnchoGrafica((previo) => (Math.abs(previo - ancho) < 0.5 ? previo : ancho));
  };

  if (serieTotal.length === 0) return null;

  // Spec 290 (CA-1): la cifra decide con todo el historial, no con el rango.
  const ultimoPeso = serieTotal[serieTotal.length - 1];
  const fechaUltimo = fechaCortaConAnio(ultimoPeso.fecha);
  const fechaUltimoCorta =
    ultimoPeso.fecha.slice(0, 4) === fechaHoy.slice(0, 4) ? fechaUltimo.slice(0, fechaUltimo.lastIndexOf(' ')) : fechaUltimo;
  const conTendencia = serieTotal.length >= 2;
  // Spec 306 (CA-7): la cifra grande es el último peso anotado; la tendencia va en la línea de debajo.
  const heroe = conTendencia
    ? {
        valor: formatearKg(ultimoPeso.pesoKg),
        unidad: 'kg',
        contexto: ultimoPeso.fecha === fechaHoy ? 'Hoy' : fechaUltimoCorta,
      }
    : { valor: formatearKg(ultimoPeso.pesoKg), unidad: 'kg', contexto: 'Anota otro día para ver tu tendencia' };

  const cambio = resumen?.cambio ?? 0;
  const iconoCambio = cambio < 0 ? 'trending-down' : cambio > 0 ? 'trending-up' : 'minus';
  const textoCambio = `${cambio > 0 ? '+' : cambio < 0 ? '−' : ''}${formatearKg(Math.abs(cambio))} kg`;

  const n = muestras.length;
  const anchoSvg = Math.max(0, anchoGrafica - anchoEje);
  const anchoDibujo = Math.max(0, anchoSvg - MARGEN_GRAFICA * 2);
  const altoDibujo = ALTO_GRAFICA - MARGEN_GRAFICA * 2;
  const rangoKg = escala.max - escala.min || 1;
  const xDe = (i) => MARGEN_GRAFICA + (n > 1 ? (i * anchoDibujo) / (n - 1) : anchoDibujo / 2);
  const yDe = (v) => MARGEN_GRAFICA + (1 - (v - escala.min) / rangoKg) * altoDibujo;
  const conTendenciaEn = muestras.map((p, i) => ({ i, t: tendenciaPorFecha.get(p.fecha) })).filter((x) => x.t);
  const ultimaTendencia = conTendenciaEn.length > 0 ? conTendenciaEn[conTendenciaEn.length - 1] : null;
  // Spec 306 (CA-7): fechas de inicio y fin bajo la gráfica, y máximo y mínimo de la escala a la izquierda.
  const fechaInicio = puntos.length >= 2 ? fechaCortaEje(puntos[0].fecha) : '';
  const fechaFin = puntos.length >= 2 ? fechaCortaEje(puntos[puntos.length - 1].fecha) : '';
  // Spec 310 (CA-1): fecha intermedia (la muestra central); con 2 muestras no hay.
  const fechaMedia = n >= 3 ? fechaCortaEje(muestras[Math.floor((n - 1) / 2)].fecha) : '';
  const textoEje = `Escala de ${formatearKg(escala.min)} a ${formatearKg(escala.max)} kilos, del ${fechaInicio} al ${fechaFin}`;
  const alMedirEje = (e) => {
    const ancho = e?.nativeEvent?.layout?.width;
    if (!Number.isFinite(ancho) || ancho < 0) return;
    setAnchoEje((previo) => (Math.abs(previo - ancho) < 0.5 ? previo : ancho));
  };

  return (
    <View testID="bloque-peso" onLayout={alMedir}>
      <CifraHeroe testID="hero-fisico" valor={heroe.valor} unidad={heroe.unidad} contexto={heroe.contexto} />
      {conTendencia && lineaTendencia ? (
        <Text testID="linea-tendencia" style={styles.lineaTendencia} accessibilityLabel={lineaTendencia.leido}>
          {lineaTendencia.texto}
        </Text>
      ) : null}

      {conTendencia ? (
        <>
          {puntos.length < 2 ? (
            <Text style={styles.ayuda}>Pocos pesos en este periodo. Elige un periodo más largo.</Text>
          ) : (
            <View
              testID="grafica-peso"
              style={styles.grafica}
              accessible
              accessibilityRole="image"
              accessibilityLabel={`${textoResumenPeso(resumen, rango.frase)}. ${textoEje}${lineaTendencia ? `. ${lineaTendencia.leido}` : ''}`}
            >
              <View style={styles.filaGrafica}>
                <View testID="eje-peso" style={styles.eje} onLayout={alMedirEje}>
                  {[...escala.marcas].reverse().map((marca) => (
                    <Text key={marca} style={styles.textoEje} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
                      {`${formatearKg(marca)} kg`}
                    </Text>
                  ))}
                </View>
                <Svg width={anchoSvg} height={ALTO_GRAFICA} aria-hidden>
                  <Polyline
                    testID="linea-peso-real"
                    points={muestras.map((p, i) => `${xDe(i)},${yDe(p.pesoKg)}`).join(' ')}
                    fill="none"
                    stroke={TOKENS.colors.textPrimary}
                    strokeWidth={TOKENS.borders.widthFocus}
                    strokeLinejoin="round"
                  />
                  {/* Spec 310 (CA-1): un punto por pesaje; la tendencia, más fina y discontinua. */}
                  {muestras.map((p, i) => (
                    <Circle
                      key={`${p.fecha}-${i}`}
                      testID="punto-pesaje"
                      cx={xDe(i)}
                      cy={yDe(p.pesoKg)}
                      r={TOKENS.spacing.xs}
                      fill={TOKENS.colors.textPrimary}
                    />
                  ))}
                  {conTendenciaEn.length > 1 ? (
                    <Polyline
                      testID="linea-peso-tendencia"
                      points={conTendenciaEn.map(({ i, t }) => `${xDe(i)},${yDe(t.tendenciaKg)}`).join(' ')}
                      fill="none"
                      stroke={TOKENS.colors.textSecondary}
                      strokeWidth={TOKENS.borders.width}
                      strokeDasharray={`${TOKENS.spacing.xs} ${TOKENS.spacing.xs}`}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  ) : null}
                  {ultimaTendencia ? (
                    <Circle
                      testID="punto-peso-final"
                      cx={xDe(ultimaTendencia.i)}
                      cy={yDe(ultimaTendencia.t.tendenciaKg)}
                      r={TOKENS.spacing.xs}
                      fill={TOKENS.colors.textSecondary}
                    />
                  ) : null}
                </Svg>
              </View>
              <View style={[styles.filaFechas, { marginLeft: anchoEje }]}>
                <Text style={styles.textoEje} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
                  {fechaInicio}
                </Text>
                {fechaMedia ? (
                  <Text style={styles.textoEje} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
                    {fechaMedia}
                  </Text>
                ) : null}
                <Text style={styles.textoEje} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
                  {fechaFin}
                </Text>
              </View>
              {/* Spec 312 (CA-8g): leyenda corta bajo la gráfica. */}
              <View testID="leyenda-peso" style={[styles.leyenda, { marginLeft: anchoEje }]} aria-hidden>
                <Text style={styles.textoEje} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
                  — Pesajes
                </Text>
                {conTendenciaEn.length > 1 ? (
                  <Text style={styles.textoEje} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
                    ‐ ‐ Tendencia
                  </Text>
                ) : null}
              </View>
            </View>
          )}

          {/* Spec 290 (CA-3): rangos como texto a la derecha (Spec 306: las fechas pasan bajo la gráfica). */}
          <View style={styles.filaRangos}>
            <View style={styles.selector} accessibilityRole="radiogroup" accessibilityLabel="Rango de la gráfica de peso">
              {RANGOS_PESO.map((r) => {
                const activa = r.dias === dias;
                return (
                  <Tocable
                    key={r.dias}
                    accessibilityRole="radio"
                    accessibilityLabel={r.nombre}
                    aria-checked={activa}
                    style={styles.opcion}
                    onPress={() => setDias(r.dias)}
                  >
                    <Text style={[styles.textoOpcion, activa && styles.textoOpcionActiva]} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
                      {r.titulo}
                    </Text>
                    <View testID={activa ? 'indicador-rango' : undefined} style={[styles.indicador, activa && styles.indicadorActivo]} />
                  </Tocable>
                );
              })}
            </View>
          </View>

          {puntos.length >= 2 ? (
            <View style={styles.filaCifras}>
              <Cifra
                titulo="Cambio"
                valor={textoCambio}
                icono={iconoCambio}
                etiqueta={cambio === 0 ? 'Cambio: sin cambio' : `Cambio: ${formatearKg(Math.abs(cambio))} kilos ${cambio < 0 ? 'menos' : 'más'}`}
              />
              <Cifra titulo="Mínimo" valor={`${formatearKg(resumen.minimo)} kg`} />
              <Cifra titulo="Máximo" valor={`${formatearKg(resumen.maximo)} kg`} />
            </View>
          ) : null}

          {frase ? (
            <Text testID="frase-ritmo" style={styles.frase}>
              {frase}
            </Text>
          ) : null}
          {/* Spec 210: por qué no coincide con el cambio de la semana. */}
          <Text style={styles.ayudaTendencia}>Tu peso sin los altibajos de cada día: cambia poco a poco.</Text>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  ayuda: { ...TOKENS.typography.callout, color: TOKENS.colors.textSecondary, marginTop: TOKENS.spacing.md },
  lineaTendencia: { ...TOKENS.typography.callout, color: TOKENS.colors.textSecondary, marginTop: TOKENS.spacing.xs },
  grafica: { marginTop: TOKENS.spacing.md },
  filaGrafica: { flexDirection: 'row', height: ALTO_GRAFICA },
  eje: { justifyContent: 'space-between', paddingVertical: TOKENS.spacing.xs, paddingRight: TOKENS.spacing.xs },
  filaFechas: { flexDirection: 'row', justifyContent: 'space-between' },
  leyenda: { flexDirection: 'row', gap: TOKENS.spacing.md, marginTop: TOKENS.spacing.xs },
  textoEje: { fontSize: TOKENS.fontSize.xs, color: TOKENS.colors.textMuted, fontVariant: ['tabular-nums'] },
  filaRangos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: TOKENS.spacing.sm,
    marginTop: TOKENS.spacing.sm,
  },
  selector: { flexDirection: 'row', marginLeft: 'auto', gap: TOKENS.spacing.sm },
  opcion: {
    minHeight: TOKENS.touchTarget.minSize,
    minWidth: TOKENS.touchTarget.minSize,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: TOKENS.spacing.xs,
  },
  textoOpcion: { ...TOKENS.typography.callout, fontWeight: '600', color: TOKENS.colors.textSecondary, textAlign: 'center' },
  textoOpcionActiva: { color: TOKENS.colors.textPrimary },
  indicador: { alignSelf: 'stretch', height: TOKENS.borders.widthFocus, marginTop: TOKENS.spacing.xs },
  indicadorActivo: { backgroundColor: TOKENS.colors.accent },
  filaCifras: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.md, marginTop: TOKENS.spacing.md },
  cifra: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: TOKENS.touchTarget.minHeight * 2 },
  filaCifraTitulo: { flexDirection: 'row', alignItems: 'center' },
  cifraTitulo: { ...TOKENS.typography.metricLabel },
  iconoCifra: { marginLeft: TOKENS.spacing.xs },
  cifraValor: { ...TOKENS.typography.metricValue, fontSize: TOKENS.fontSize.base, marginTop: TOKENS.spacing.xs },
  frase: {
    ...TOKENS.typography.callout,
    color: TOKENS.colors.textSecondary,
    borderLeftWidth: TOKENS.borders.widthFocus,
    borderLeftColor: TOKENS.colors.borderStrong,
    paddingLeft: TOKENS.spacing.md,
    marginTop: TOKENS.spacing.md,
  },
  ayudaTendencia: { ...TOKENS.typography.caption, color: TOKENS.colors.textSecondary, marginTop: TOKENS.spacing.xs },
});
