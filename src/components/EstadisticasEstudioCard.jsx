/**
 * Tarjeta «Estadísticas» de Estudio (Spec 033, RF-3): esta semana, racha, media y reparto por materia.
 * Usa todo el historial; gráfica de barras con View, sin dependencias.
 */
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './base/Texto';
import { TOKENS } from '../theme/tokens';
import { Feather } from '@expo/vector-icons';
import { rachaDias } from '../utils/rachas';
import { leidoComodines, textoComodines } from '../utils/textosRacha';
import {
  formatearDuracion,
  formatearDuracionLarga,
  mediaSemanal,
  minutosPorMateria,
  minutosPorSemana,
  sesionValida,
} from '../utils/estadisticasEstudio';

const SEMANAS = 8;
const MAX_MATERIAS = 5;
const ALTURA_MAXIMA = 96;

const fechaCorta = (fecha) => `${fecha.slice(8, 10)}/${fecha.slice(5, 7)}`;
const textoDias = (n) => (n === 1 ? '1 día' : `${n} días`);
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
      <Text style={styles.cifraDetalle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
        {detalle}
      </Text>
    </View>
  );
}

function EstadisticasEstudioCard({ sesiones, obtenerMateriaPorId, fechaHoy }) {
  const semanas = useMemo(() => minutosPorSemana(sesiones, fechaHoy, SEMANAS), [sesiones, fechaHoy]);
  const materias = useMemo(() => minutosPorMateria(sesiones, fechaHoy, 30), [sesiones, fechaHoy]);
  const racha = useMemo(
    () => rachaDias((Array.isArray(sesiones) ? sesiones : []).filter((x) => sesionValida(x, fechaHoy)).map((x) => x.fecha), fechaHoy, { comodines: true }),
    [sesiones, fechaHoy]
  );

  // Sin ninguna sesión válida en el historial, la tarjeta no aparece.
  if (racha.ultimaFecha === null) return null;

  const estaSemana = semanas[semanas.length - 1]?.minutos ?? 0;
  const mejorSemana = Math.max(0, ...semanas.map((s) => s.minutos));
  const media = mediaSemanal(semanas);
  const visibles = materias.slice(0, MAX_MATERIAS);
  const maxMateria = visibles[0]?.minutos || 1;
  const resumen = `Estudio por semana en las últimas ${SEMANAS} semanas: esta semana ${formatearDuracionLarga(
    estaSemana
  )}, la mejor ${formatearDuracionLarga(mejorSemana)}`;

  return (
    <View style={styles.tarjeta}>
      <Text style={styles.etiqueta} accessibilityRole="header">
        ESTADÍSTICAS
      </Text>

      <View style={styles.filaCifras}>
        <Cifra
          titulo="ESTA SEMANA"
          valor={formatearDuracion(estaSemana)}
          detalle="lun a dom"
          etiqueta={`Esta semana: ${formatearDuracionLarga(estaSemana)}`}
        />
        <Cifra
          titulo="RACHA"
          valor={textoDias(racha.actual)}
          detalle={`Mejor: ${racha.mejor}`}
          etiqueta={`Racha: ${textoDias(racha.actual)} ${racha.actual === 1 ? "seguido" : "seguidos"}. Mejor racha: ${textoDias(racha.mejor)}`}
        />
        <Cifra
          titulo="MEDIA"
          valor={formatearDuracion(media)}
          detalle="por semana"
          etiqueta={`Media: ${formatearDuracionLarga(media)} por semana`}
        />
      </View>

      {racha.comodines > 0 ? (
        <View style={styles.filaComodin} accessible accessibilityLabel={leidoComodines(racha.comodines, 'estudias')}>
          <Feather name="shield" size={14} color={TOKENS.colors.textSecondary} style={styles.iconoComodin} />
          <Text style={styles.textoComodin}>{`${textoComodines(racha.comodines)} guardado${racha.comodines === 1 ? '' : 's'}: si un día no estudias, tu racha sigue.`}</Text>
        </View>
      ) : null}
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
        <>
          <Text style={styles.subtitulo}>ÚLTIMOS 30 DÍAS</Text>
          {visibles.map((m) => {
            const nombre = obtenerMateriaPorId(m.materiaId)?.nombre || 'Sin materia';
            return (
              <View
                key={m.materiaId}
                style={styles.filaMateria}
                accessible
                accessibilityLabel={`${nombre}: ${formatearDuracionLarga(m.minutos)}, ${textoSesiones(m.sesiones)}`}
              >
                <View style={styles.cabeceraMateria}>
                  <Text style={styles.nombreMateria} numberOfLines={2}>
                    {nombre}
                  </Text>
                  <Text style={styles.duracionMateria} numberOfLines={1}>
                    {formatearDuracion(m.minutos)}
                  </Text>
                </View>
                <View style={styles.pistaMateria}>
                  <View style={[styles.barraMateria, { width: `${Math.max(2, Math.round((m.minutos / maxMateria) * 100))}%` }]} />
                </View>
              </View>
            );
          })}
          {materias.length > MAX_MATERIAS ? (
            <Text style={styles.nota}>
              {materias.length - MAX_MATERIAS === 1 ? 'y 1 materia más' : `y ${materias.length - MAX_MATERIAS} materias más`}
            </Text>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

export default React.memo(EstadisticasEstudioCard);

const styles = StyleSheet.create({
  filaComodin: { flexDirection: 'row', alignItems: 'center', marginBottom: TOKENS.spacing.sm },
  iconoComodin: { marginRight: TOKENS.spacing.xs },
  textoComodin: { ...TOKENS.typography.callout, color: TOKENS.colors.textSecondary, flexShrink: 1 },
  tarjeta: {
    backgroundColor: TOKENS.colors.surface,
    borderColor: TOKENS.colors.borderDefault,
    borderWidth: 1,
    borderRadius: TOKENS.radii.lg,
    padding: TOKENS.spacing.md,
    marginTop: TOKENS.spacing.md,
  },
  etiqueta: { ...TOKENS.typography.labelCategory, marginBottom: TOKENS.spacing.sm },
  filaCifras: { flexDirection: 'row', gap: TOKENS.spacing.sm, marginBottom: TOKENS.spacing.md },
  cifra: {
    flex: 1,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.sm,
  },
  cifraTitulo: { ...TOKENS.typography.metricLabel },
  cifraValor: { ...TOKENS.typography.metricValue, fontSize: 16, marginTop: TOKENS.spacing.xs },
  cifraDetalle: { fontSize: 11, color: TOKENS.colors.textMuted, marginTop: 2 },
  grafica: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginBottom: TOKENS.spacing.md },
  columna: { flex: 1, alignItems: 'center' },
  zonaBarra: { height: ALTURA_MAXIMA, justifyContent: 'flex-end', width: '100%' },
  barra: { width: '100%', borderRadius: TOKENS.radii.xs, backgroundColor: TOKENS.colors.borderStrong },
  barraActual: { backgroundColor: TOKENS.colors.accentWhite },
  fecha: { fontSize: 11, color: TOKENS.colors.textMuted, marginTop: TOKENS.spacing.xs, width: 48, textAlign: 'center' },
  // La última fecha crece hacia dentro para no salirse de la tarjeta.
  fechaFinal: { alignSelf: 'flex-end', textAlign: 'right' },
  subtitulo: { ...TOKENS.typography.labelCategory, marginBottom: TOKENS.spacing.sm },
  filaMateria: { marginBottom: TOKENS.spacing.sm },
  cabeceraMateria: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4, gap: TOKENS.spacing.sm },
  nombreMateria: { flex: 1, fontSize: 13, fontWeight: '600', color: TOKENS.colors.textPrimary },
  duracionMateria: { fontSize: 13, color: TOKENS.colors.textSecondary },
  pistaMateria: { height: 6, borderRadius: 3, backgroundColor: TOKENS.colors.surfaceElevated, overflow: 'hidden' },
  barraMateria: { height: 6, borderRadius: 3, backgroundColor: TOKENS.colors.accentWhite },
  nota: { fontSize: 11, color: TOKENS.colors.textMuted },
});
