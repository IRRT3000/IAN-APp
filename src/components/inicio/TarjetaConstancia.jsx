/**
 * «Tu constancia» de Inicio (Spec 150): mapa compacto de las últimas 8 semanas (7 filas × 8 columnas, de lunes a
 * domingo) y en grande los días activos de los últimos 14 (Spec 099: solo se cuentan días, nunca consecutivos).
 * Tocarla abre el mapa de calor completo.
 * - CA-1: activo con el tono alto de `PALETA_NIVELES_VASO` (nivel 4) e inactivo con el fondo de celda (nivel 0).
 * - CA-2: con 0 días activos, un estado de inicio motivador con el botón de registrar (sin mapa vacío).
 * - CA-4: la tarjeta lleva un resumen para lector de pantalla; el mapa se oculta a la accesibilidad.
 * Spec 156: solo si el valor cambió desde la última vez que se vio (memoria de la sesión), la celda de hoy se
 * rellena (escala 0.6 → 1 y color, 250 ms, slow-in/slow-out) y la cifra cuenta hasta el nuevo valor (300 ms).
 * Al abrir Inicio sin cambios, en la primera vista del día o con «Quitar animaciones», todo sale en su valor final.
 * Spec 294 (CA-3): sin caja; la zona que abre el mapa es un `Pulsable` con el mismo rol, nombre y `testID`.
 */
import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { EncabezadoSeccion, Pulsable, Text } from '../base';
import ContadorAnimado from '../base/ContadorAnimado';
import { usePreferenciaMovimiento } from '../../utils/movimiento';
import { claveDelDia, useUltimoValorVisto } from '../../utils/ultimoValorVisto';
import { TOKENS } from '../../theme/tokens';
import { PALETA_NIVELES_VASO } from '../../utils/waterGlassEngine';
import {
  SEMANAS_CONSTANCIA,
  celdasConstancia,
  diasActivosEnCeldas,
  resumenAccesibleConstancia,
  textoDiasActivosSemanas,
  textoDiasActivosVentana,
  textoVentanaCorta,
  ventanaActividad,
} from '../../utils/constancia';

const C = TOKENS.colors;
const T = TOKENS.typography;
export const TITULO_CONSTANCIA = 'Constancia';
export const TEXTO_CONSTANCIA_VACIA = 'Tu primer día activo empieza aquí';

const ACTIVO = PALETA_NIVELES_VASO[4];
const INACTIVO = PALETA_NIVELES_VASO[0];
const LADO_CELDA = 14;
const HUECO = 4;

export const MOVIMIENTO_CONSTANCIA = Object.freeze({ celdaMs: 250, escalaInicial: 0.6, cifraMs: 300 });
const M = MOVIMIENTO_CONSTANCIA;

// Spec 156 (CA-1): la celda de hoy pasa de inactiva a activa con slow-in/slow-out en el hilo de UI.
function CeldaHoyAnimada() {
  const { reducir } = usePreferenciaMovimiento();
  const progreso = useSharedValue(reducir ? 1 : 0);
  useEffect(() => {
    progreso.set(reducir ? 1 : withTiming(1, { duration: M.celdaMs, easing: Easing.inOut(Easing.cubic) }));
  }, [reducir, progreso]);
  const estilo = useAnimatedStyle(() => ({
    transform: [{ scale: M.escalaInicial + (1 - M.escalaInicial) * progreso.value }],
    backgroundColor: interpolateColor(progreso.value, [0, 1], [INACTIVO.fondo, ACTIVO.fondo]),
    borderColor: interpolateColor(progreso.value, [0, 1], [INACTIVO.borde, ACTIVO.borde]),
  }));
  return <Animated.View testID="celda-hoy-animada" style={[styles.celda, estilo]} />;
}

/**
 * @param {React.ReactNode} [props.pie] - Spec 158: la meta semanal fusionada; va fuera de la zona que abre el mapa.
 */
export default function TarjetaConstancia({ fechas = [], hoy, primera = null, listo = true, onAbrir, pie = null }) {
  const celdas = useMemo(() => celdasConstancia(fechas, hoy, SEMANAS_CONSTANCIA), [fechas, hoy]);
  const cifraVentana = useMemo(() => textoDiasActivosVentana(fechas, hoy, primera), [fechas, hoy, primera]);
  const resumen = useMemo(() => resumenAccesibleConstancia(fechas, hoy, primera), [fechas, hoy, primera]);
  const ventana = useMemo(() => ventanaActividad({ fechas, hoy, primera }), [fechas, hoy, primera]);
  const activos = ventana?.activos ?? 0;
  const hoyActivo = celdas.some((c) => c.fecha === hoy && c.activo);
  // Spec 156 (CA-2): se compara con lo último que se vio hoy; la primera vista del día no anima.
  // Sin agua/check-in cargados (`listo` falso) no compara ni guarda y pinta lo último visto hoy.
  const vistaCifra = useUltimoValorVisto(claveDelDia('constancia-activos', hoy), activos, listo);
  const vistaHoy = useUltimoValorVisto(claveDelDia('constancia-hoy', hoy), hoyActivo, listo);
  const activosMostrados = vistaCifra.valor;
  const animarCeldaHoy = hoyActivo && vistaHoy.tipo === 'cambio' && vistaHoy.previo === false;
  const cifraDesde = vistaCifra.tipo === 'cambio' && typeof vistaCifra.previo === 'number' ? vistaCifra.previo : activosMostrados;
  if (celdas.length === 0) return null;
  const diasActivos = diasActivosEnCeldas(celdas);
  const hayActividad = diasActivos > 0;

  if (!hayActividad) {
    return (
      <View testID="tarjeta-constancia">
        <View role="region" aria-label={TITULO_CONSTANCIA}>
          <EncabezadoSeccion etiqueta={TITULO_CONSTANCIA} style={styles.encabezado} />
          {/* Spec 164 (CA-1): sin botón propio; la acción principal es el «Registrar» fijo de abajo. */}
          <Text style={styles.vacio}>{TEXTO_CONSTANCIA_VACIA}</Text>
        </View>
        {pie}
      </View>
    );
  }

  // Columnas = semanas (de la más antigua a la actual); filas = lunes a domingo.
  const semanas = Array.from({ length: SEMANAS_CONSTANCIA }, (_, i) => celdas.slice(i * 7, i * 7 + 7));
  const abrir = typeof onAbrir === 'function' ? onAbrir : undefined;

  const contenidoZona = (
    <View
      accessible={!abrir}
      accessibilityLabel={abrir ? undefined : `${TITULO_CONSTANCIA}. ${resumen}`}
      style={styles.fila}
    >
      <View style={styles.textos}>
        <EncabezadoSeccion etiqueta={TITULO_CONSTANCIA} style={styles.encabezado} />
        {cifraVentana ? (
          <>
            <ContadorAnimado
              valor={activosMostrados}
              desde={cifraDesde}
              duracion={M.cifraMs}
              formato={(n) => `${n}${cifraVentana.slice(String(activos).length)}`}
              style={styles.cifra}
              testID="dias-activos-constancia"
            />
            {/* Spec 196 (CA-1): de qué días habla la cifra, para no chocar con la meta de la semana. */}
            <Text style={styles.ventana}>{textoVentanaCorta(ventana)}</Text>
          </>
        ) : (
          // Spec 182: sin la línea de 8 semanas (repetía la cifra); solo sale como cifra si en 14 días no hubo nada.
          <Text style={styles.cifra}>{textoDiasActivosSemanas(diasActivos)}</Text>
        )}
      </View>
      <View
        style={styles.mapa}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        aria-hidden
        testID="mapa-constancia"
      >
        {semanas.map((semana) => (
          <View key={semana[0].fecha} style={styles.columna}>
            {semana.map((c) =>
              animarCeldaHoy && c.fecha === hoy ? (
                <CeldaHoyAnimada key={c.fecha} />
              ) : (
                <View
                  key={c.fecha}
                  style={[
                    styles.celda,
                    c.futuro
                      ? styles.celdaFutura
                      : (c.fecha === hoy ? vistaHoy.valor : c.activo)
                        ? { backgroundColor: ACTIVO.fondo, borderColor: ACTIVO.borde }
                        : { backgroundColor: INACTIVO.fondo, borderColor: INACTIVO.borde },
                  ]}
                />
              )
            )}
          </View>
        ))}
      </View>
    </View>
  );
  const zona = abrir ? (
    <Pulsable
      testID="tarjeta-constancia"
      accessibilityRole="button"
      accessibilityLabel={`${TITULO_CONSTANCIA}. ${resumen}. Abrir el mapa de calor`}
      haptico="ligero"
      onPress={abrir}
      style={styles.zona}
    >
      {contenidoZona}
    </Pulsable>
  ) : (
    <View testID="tarjeta-constancia" style={styles.zona}>
      {contenidoZona}
    </View>
  );
  if (!pie) return zona;
  // Spec 158: solo la parte de arriba abre el mapa (sin botones anidados); la meta semanal va debajo.
  return (
    <View>
      {zona}
      {pie}
    </View>
  );
}

const styles = StyleSheet.create({
  zona: { minHeight: TOKENS.touchTarget.minHeight, justifyContent: 'center' },
  encabezado: { marginBottom: TOKENS.spacing.sm },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: TOKENS.spacing.md },
  textos: { flexShrink: 1 },
  cifra: { ...T.metricM, color: C.textPrimary },
  ventana: { ...T.caption, color: C.textMuted },
  vacio: { ...T.body, color: C.textPrimary },
  mapa: { flexDirection: 'row', gap: HUECO },
  columna: { gap: HUECO },
  celda: { width: LADO_CELDA, height: LADO_CELDA, borderRadius: 3, borderWidth: 1 },
  celdaFutura: { backgroundColor: 'transparent', borderColor: 'transparent' },
});
