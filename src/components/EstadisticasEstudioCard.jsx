/**
 * Tarjeta «Estadísticas» de Estudio (Spec 033, RF-3): esta semana, media y reparto por materia.
 * Usa todo el historial; gráfica de barras con View, sin dependencias.
 * Spec 291 (CA-6): sin caja exterior ni cajas en las cifras; «Últimos 30 días» en filas nombre + tiempo.
 */
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './base/Texto';
import EncabezadoSeccion from './base/EncabezadoSeccion';
import Seccion from './base/Seccion';
import { TOKENS } from '../theme/tokens';
import {
  formatearDuracion,
  formatearDuracionLarga,
  inicioSemana,
  mediaSemanal,
  primeraSemanaConDatos,
  minutosPorMateria,
  minutosPorSemana,
  sesionValida,
} from '../utils/estadisticasEstudio';
import { esFechaValida } from '../utils/dateUtilsLocal';
import { sumarDias } from '../utils/tendenciaPeso';
import { etiquetaFecha } from '../utils/etiquetasFecha';

const SEMANAS = 8;
const MAX_MATERIAS = 5;
const ALTURA_MAXIMA = 96;

const fechaCorta = (fecha) => `${fecha.slice(8, 10)}/${fecha.slice(5, 7)}`;
const textoSesiones = (n) => (n === 1 ? '1 sesión' : `${n} sesiones`);

function Cifra({ titulo, valor, detalle, etiqueta }) {
  return (
    <View style={styles.cifra} accessible accessibilityLabel={etiqueta}>
      <Text style={styles.cifraTitulo} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
        {titulo}
      </Text>
      <Text style={styles.cifraValor} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
        {valor}
      </Text>
      {detalle ? (
        <Text style={styles.cifraDetalle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
          {detalle}
        </Text>
      ) : null}
    </View>
  );
}

function EstadisticasEstudioCard({ sesiones, obtenerMateriaPorId, fechaHoy, fechaReferencia = fechaHoy }) {
  // Spec 098: las 8 semanas terminan en la semana (lunes a domingo) del día elegido, nunca después de hoy.
  const ancla = useMemo(() => {
    if (!esFechaValida(fechaReferencia) || fechaReferencia > fechaHoy) return fechaHoy;
    const domingo = sumarDias(inicioSemana(fechaReferencia), 6);
    return domingo < fechaHoy ? domingo : fechaHoy;
  }, [fechaReferencia, fechaHoy]);
  const esSemanaActual = inicioSemana(ancla) === inicioSemana(fechaHoy);
  const semanas = useMemo(() => minutosPorSemana(sesiones, ancla, SEMANAS), [sesiones, ancla]);
  const materias = useMemo(() => minutosPorMateria(sesiones, fechaHoy, 30), [sesiones, fechaHoy]);
  const hayHistorial = useMemo(
    () => (Array.isArray(sesiones) ? sesiones : []).some((x) => sesionValida(x, fechaHoy)),
    [sesiones, fechaHoy]
  );

  const primeraDesde = useMemo(() => primeraSemanaConDatos(sesiones, fechaHoy), [sesiones, fechaHoy]);

  // Sin ninguna sesión válida en el historial, la tarjeta no aparece.
  if (!hayHistorial) return null;

  const estaSemana = semanas[semanas.length - 1]?.minutos ?? 0;
  const mejorSemana = Math.max(0, ...semanas.map((s) => s.minutos));
  // Spec 107 (RF-9): la media cuenta desde la semana del primer registro (sin él, la tarjeta no sale).
  const media = primeraDesde ? mediaSemanal(semanas, { desde: primeraDesde }) : 0;
  const visibles = materias.slice(0, MAX_MATERIAS);
  const lunes = inicioSemana(ancla);
  const lunesLeido = etiquetaFecha(lunes, { conAnio: lunes.slice(0, 4) !== String(fechaHoy).slice(0, 4) });
  const tituloSemana = esSemanaActual ? 'Esta semana' : `Sem. del ${fechaCorta(lunes)}`;
  const etiquetaSemana = esSemanaActual
    ? `Esta semana: ${formatearDuracionLarga(estaSemana)}`
    : `Semana del ${lunesLeido}: ${formatearDuracionLarga(estaSemana)}`;
  const resumen = esSemanaActual
    ? `Estudio por semana en las últimas ${SEMANAS} semanas: esta semana ${formatearDuracionLarga(
        estaSemana
      )}, la mejor ${formatearDuracionLarga(mejorSemana)}`
    : `Estudio por semana en las ${SEMANAS} semanas hasta la del ${lunesLeido}: esa semana ${formatearDuracionLarga(
        estaSemana
      )}, la mejor ${formatearDuracionLarga(mejorSemana)}`;

  return (
    <View style={styles.contenedor}>
      <EncabezadoSeccion etiqueta="Estadísticas" />

      <View style={styles.filaCifras}>
        <Cifra
          titulo={tituloSemana}
          valor={formatearDuracion(estaSemana)}
          etiqueta={etiquetaSemana}
        />
        <Cifra
          titulo="Media semanal"
          valor={formatearDuracion(media)}
          etiqueta={`Media: ${formatearDuracionLarga(media)} por semana`}
        />
      </View>

      <View style={styles.grafica} accessible accessibilityRole="image" accessibilityLabel={resumen}>
        {semanas.map((s, indice) => {
          const actual = indice === semanas.length - 1;
          const altura = s.minutos > 0 && mejorSemana > 0 ? Math.max(4, Math.round((s.minutos / mejorSemana) * ALTURA_MAXIMA)) : 0;
          return (
            <View
              key={s.inicio}
              style={styles.columna}
              aria-hidden
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              <View style={styles.zonaBarra}>
                {/* Spec 306 (CA-8): la semana elegida (la última de la serie) lleva su valor encima de la barra. */}
                {actual ? (
                  <Text
                    testID="valor-semana-elegida"
                    style={styles.valorBarra}
                    numberOfLines={1}
                    maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}
                  >
                    {formatearDuracion(s.minutos)}
                  </Text>
                ) : null}
                <View testID={`barra-semana-${indice}`} style={[styles.barra, actual && styles.barraActual, { height: altura }]} />
              </View>
              <Text
                style={[styles.fecha, actual && styles.fechaFinal]}
                numberOfLines={1}
                maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}
              >
                {(semanas.length - 1 - indice) % 2 === 0 ? fechaCorta(s.inicio) : ' '}
              </Text>
            </View>
          );
        })}
      </View>

      {visibles.length > 0 ? (
        <Seccion titulo="Últimos 30 días">
          {visibles.map((m) => {
            const nombre = obtenerMateriaPorId(m.materiaId)?.nombre || 'Sin materia';
            return (
              <View
                key={m.materiaId}
                style={styles.filaMateria}
                accessible
                accessibilityLabel={`${nombre}: ${formatearDuracionLarga(m.minutos)}, ${textoSesiones(m.sesiones)}`}
              >
                <Text style={styles.nombreMateria} numberOfLines={2}>
                  {nombre}
                </Text>
                <Text style={styles.duracionMateria} numberOfLines={1}>
                  {formatearDuracion(m.minutos)}
                </Text>
              </View>
            );
          })}
          {materias.length > MAX_MATERIAS ? (
            <Text style={styles.nota}>
              {materias.length - MAX_MATERIAS === 1 ? 'y 1 materia más' : `y ${materias.length - MAX_MATERIAS} materias más`}
            </Text>
          ) : null}
        </Seccion>
      ) : null}
    </View>
  );
}

export default React.memo(EstadisticasEstudioCard);

const styles = StyleSheet.create({
  // Spec 291: tras la sección «Con IA», el mismo hueco que entre secciones.
  contenedor: { marginTop: TOKENS.layout.sectionGap },
  filaCifras: { flexDirection: 'row', gap: TOKENS.spacing.md, marginBottom: TOKENS.spacing.md },
  cifra: { flex: 1 },
  cifraTitulo: { ...TOKENS.typography.metricLabel },
  cifraValor: { ...TOKENS.typography.metricValue, fontSize: TOKENS.fontSize.base, marginTop: TOKENS.spacing.xs },
  cifraDetalle: { fontSize: TOKENS.fontSize.xs, color: TOKENS.colors.textMuted, marginTop: TOKENS.spacing.xs },
  grafica: { flexDirection: 'row', alignItems: 'flex-end', gap: TOKENS.spacing.xs, marginBottom: TOKENS.spacing.md },
  columna: { flex: 1, alignItems: 'center' },
  // Spec 306 (CA-8): línea base fina en todas las semanas y hueco arriba para el valor de la semana elegida.
  zonaBarra: {
    height: ALTURA_MAXIMA + TOKENS.typography.caption.lineHeight + TOKENS.spacing.xs,
    justifyContent: 'flex-end',
    width: '100%',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: TOKENS.colors.borderDefault,
  },
  barra: {
    width: '100%',
    maxWidth: TOKENS.spacing.lg,
    alignSelf: 'center',
    borderRadius: TOKENS.radii.xs,
    backgroundColor: TOKENS.colors.borderStrong,
  },
  // Más ancho que la columna: crece hacia dentro, como la última fecha.
  valorBarra: {
    fontSize: TOKENS.fontSize.xs,
    lineHeight: TOKENS.typography.caption.lineHeight,
    color: TOKENS.colors.textSecondary,
    fontVariant: ['tabular-nums'],
    width: TOKENS.spacing.xxl * 2,
    alignSelf: 'flex-end',
    textAlign: 'right',
    marginBottom: TOKENS.spacing.xs,
  },
  barraActual: { backgroundColor: TOKENS.colors.accentWhite },
  fecha: { fontSize: TOKENS.fontSize.xs, color: TOKENS.colors.textMuted, marginTop: TOKENS.spacing.xs, width: TOKENS.spacing.xxl, textAlign: 'center' },
  // La última fecha crece hacia dentro para no salirse de la tarjeta.
  fechaFinal: { alignSelf: 'flex-end', textAlign: 'right' },
  filaMateria: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.sm,
    minHeight: TOKENS.touchTarget.minSize,
    paddingVertical: TOKENS.spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: TOKENS.colors.borderDefault,
  },
  nombreMateria: { flex: 1, ...TOKENS.typography.body, color: TOKENS.colors.textPrimary },
  duracionMateria: { ...TOKENS.typography.callout, color: TOKENS.colors.textSecondary, fontVariant: ['tabular-nums'] },
  nota: { fontSize: TOKENS.fontSize.xs, color: TOKENS.colors.textMuted },
});
