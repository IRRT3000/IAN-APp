import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Tocable, { OPACIDAD_PRESIONADO } from './base/Tocable';
import { Feather } from '@expo/vector-icons';
import { Text } from './base/Texto';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { obtenerFechaLocal } from '../services/storage';
import { vibrarSeleccionBascula } from '../services/haptics';
import { TOKENS } from '../theme/tokens';
import { etiquetaDiaSelector } from '../utils/etiquetasFecha';
import Pulsable from './base/Pulsable';
import { manejarEspacio } from '../utils/teclaEspacio';
import {
  diaMasRecienteDeSemana,
  diasDeVentana,
  MAX_SEMANAS_ATRAS,
  semanasAtras,
  textoRango,
  textoRangoLeido,
} from '../utils/semanasNavegables';
import { DIAS_SEMANA_CORTO } from '../utils/dateUtilsLocal';

const M = TOKENS.maqueta;
const T = TOKENS.typography;
const MINIMO_TACTIL = TOKENS.touchTarget.minSize;
const ICONO_FLECHA = 20;
const ESPACIO_FLECHA = (MINIMO_TACTIL - ICONO_FLECHA) / 2;
const DIAS_POR_FILA_ESTRECHA = 4;

/**
 * Arreglo inmutable de los 7 días de la ventana (Spec 141: semana de lunes a domingo, `lunesDe(hoy) − 7k`).
 * Aritmética de fecha local pura (RF-1, Directriz 5): nunca se pasa por UTC.
 * @returns {Array<{ fecha: string, inicial: string, diaMes: string, fechaCorta: string, esHoy: boolean,
 *   futuro: boolean }>}
 */
const calcularDiasSemana = (hoy, k = 0) =>
  diasDeVentana(hoy, k).map((fechaStr) => {
    const [anio, mesNum, diaNum] = fechaStr.split('-').map(Number);
    const diaMes = String(diaNum).padStart(2, '0');
    const mes = String(mesNum).padStart(2, '0');
    // Spec 112 (I4): `getDay()` empieza en domingo y la constante en lunes.
    const inicial = DIAS_SEMANA_CORTO[(new Date(anio, mesNum - 1, diaNum).getDay() + 6) % 7];
    return {
      fecha: fechaStr,
      inicial,
      diaMes,
      fechaCorta: `${diaMes}/${mes}`,
      esHoy: fechaStr === hoy,
      // Spec 141: días de la semana actual que aún no llegan (comparación lexicográfica de YYYY-MM-DD).
      futuro: fechaStr > hoy,
    };
  });

// Spec 157 (CA-1): cambiar de día es frecuente; la presión usa el resorte de `Pulsable`, sin rebote (antes ~540 ms).
const RESORTE_CELDA = { damping: 20, stiffness: 300, overshootClamping: true };

/**
 * Celda individual de día semanal memoizada con físicas de resorte en UI Thread (Reanimated 4).
 */
const CeldaDiaSemanal = React.memo(function CeldaDiaSemanal({
  item,
  estaSeleccionado,
  tieneActividad,
  onPress,
  onMedir,
  acento,
  anchoCelda,
}) {
  const scale = useSharedValue(1);

  const handlePressIn = () => {
    scale.value = withSpring(0.94, RESORTE_CELDA);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1.0, RESORTE_CELDA);
  };

  const estiloAnimado = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    vibrarSeleccionBascula();
    onPress(item.fecha);
  };

  // Spec 141: un día futuro va apagado: sin pulsación, vibración ni resorte, y nunca seleccionado.
  const futuro = item.futuro === true;
  const seleccionado = !futuro && estaSeleccionado;
  const conActividad = !futuro && tieneActividad;
  const Control = acento ? Pressable : Tocable;
  const { tinta, tintaSecundaria, tintaSobreAcento } = TOKENS.colors.maqueta;
  const colorInicial = seleccionado ? tintaSobreAcento : futuro ? tintaSecundaria : tinta;
  const colorDia = item.esHoy && !seleccionado ? acento : colorInicial;

  return (
    <Animated.View
      style={[
        acento ? styles.envoltorioMaqueta : styles.envoltorioCelda,
        anchoCelda != null && { flexGrow: 0, flexBasis: anchoCelda },
        estiloAnimado,
      ]}
      onLayout={onMedir ? (e) => onMedir(item.fecha, e) : undefined}
    >
      <Control
        accessibilityRole="radio"
        accessibilityLabel={etiquetaDiaSelector({
          fecha: item.fecha,
          esHoy: item.esHoy,
          tieneActividad: conActividad,
          futuro,
        })}
        aria-checked={seleccionado}
        aria-disabled={futuro}
        disabled={futuro}
        {...(!acento && { estiloDesactivado: false })}
        style={acento
          ? ({ pressed }) => [
              styles.celdaMaqueta,
              seleccionado && { backgroundColor: acento },
              pressed && styles.pulsado,
            ]
          : [styles.celda, seleccionado && styles.celdaSeleccionada]}
        onPressIn={futuro ? undefined : handlePressIn}
        onPressOut={futuro ? undefined : handlePressOut}
        onPress={futuro ? undefined : handlePress}
        onKeyDown={acento && Platform.OS === 'web' && !futuro ? (e) => manejarEspacio(e, handlePress) : undefined}
      >
        <Text
          maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}
          style={acento
            ? [styles.inicialMaqueta, { color: colorInicial }]
            : [styles.textoInicial, seleccionado && styles.textoSeleccionado]}
        >
          {acento && item.inicial === 'Mi' ? 'X' : item.inicial}
        </Text>
        <Text
          maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}
          style={[
            styles.textoDiaMes,
            seleccionado && styles.textoSeleccionado,
            futuro && styles.textoFuturo,
            acento && [styles.diaMaqueta, { color: colorDia }],
          ]}
        >
          {Number(item.diaMes)}
        </Text>
        {acento ? (
          conActividad && <View style={[styles.puntoMaqueta, { backgroundColor: seleccionado ? tintaSobreAcento : acento }]} />
        ) : (
          <>
            <View
              style={[
                styles.puntoActividad,
                conActividad && (seleccionado ? styles.puntoSeleccionado : styles.puntoVisible),
              ]}
            />
            {/* Spec 287: raya bajo hoy. Si está elegido, basta la píldora. */}
            <View style={[styles.indicador, item.esHoy && !seleccionado && styles.indicadorHoy]} />
          </>
        )}
      </Control>
    </Animated.View>
  );
});

/** Spec 098: «Semana anterior», el rango visible y «Semana siguiente». */
function FilaSemanas({ hoy, k, fechas, onSeleccionarFecha, maqueta }) {
  const sinAnterior = k >= MAX_SEMANAS_ATRAS;
  const sinSiguiente = k <= 0;
  const tinta = maqueta?.tinta ?? TOKENS.colors.textPrimary;
  const tintaDesactivada = maqueta?.tintaSecundaria ?? TOKENS.colors.textMuted;
  // Spec 141: al cambiar de semana se elige su día más reciente (hoy en la actual, el domingo en las pasadas).
  const ir = (nuevoK) => onSeleccionarFecha(diaMasRecienteDeSemana(hoy, nuevoK));
  return (
    <View style={[styles.filaSemanas, maqueta && styles.filaSemanasMaqueta]}>
      <Pulsable
        accessibilityRole="button"
        accessibilityLabel="Semana anterior"
        aria-disabled={sinAnterior}
        disabled={sinAnterior}
        haptico="ligero"
        onPress={() => ir(k + 1)}
        style={[styles.flecha, maqueta && styles.flechaAnteriorMaqueta]}
      >
        <Feather
          name="chevron-left"
          size={ICONO_FLECHA}
          color={sinAnterior ? tintaDesactivada : tinta}
        />
      </Pulsable>
      <Text
        accessibilityLabel={textoRangoLeido(fechas, hoy)}
        maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}
        style={[styles.textoRango, maqueta && [styles.textoRangoMaqueta, { color: tinta }]]}
      >
        {textoRango(fechas, hoy)}
      </Text>
      <Pulsable
        accessibilityRole="button"
        accessibilityLabel="Semana siguiente"
        aria-disabled={sinSiguiente}
        disabled={sinSiguiente}
        haptico="ligero"
        onPress={() => ir(k - 1)}
        style={[styles.flecha, maqueta && styles.flechaSiguienteMaqueta]}
      >
        <Feather
          name="chevron-right"
          size={ICONO_FLECHA}
          color={sinSiguiente ? tintaDesactivada : tinta}
        />
      </Pulsable>
    </View>
  );
}

export default function SelectorSemanal({
  fechaSeleccionada,
  onSeleccionarFecha,
  diasConActividad = [],
  navegable = false,
  areaMaqueta,
}) {
  const acento = TOKENS.colors.maqueta.areas[areaMaqueta]?.acento;
  const [anchoDias, setAnchoDias] = useState(0);
  const hoy = obtenerFechaLocal();
  // Spec 098 / 141: la ventana es la semana (lunes a domingo) que contiene la fecha elegida; sin `navegable`,
  // la de hoy.
  const k = navegable ? semanasAtras(fechaSeleccionada, hoy) : 0;
  const dias = useMemo(() => calcularDiasSemana(hoy, k), [hoy, k]);
  const conjuntoActividad = useMemo(
    () => new Set(Array.isArray(diasConActividad) ? diasConActividad : []),
    [diasConActividad]
  );

  // Spec 110 (RF-2, I4): con letra grande o zoom los días no se estrechan por debajo de 40 px; la tira se
  // desplaza y, al cambiar de día o de semana, centra el día elegido (si todo cabe, no se mueve).
  const scrollRef = useRef(null);
  const anchoVistaRef = useRef(0);
  const celdasRef = useRef({});
  const centrar = useCallback((fecha, animado) => {
    const celda = celdasRef.current[fecha];
    const vista = scrollRef.current;
    if (!celda || !vista?.scrollTo || anchoVistaRef.current <= 0) return;
    const x = Math.max(0, celda.x + celda.width / 2 - anchoVistaRef.current / 2);
    vista.scrollTo({ x, y: 0, animated: animado });
  }, []);
  useEffect(() => {
    centrar(fechaSeleccionada, true);
  }, [fechaSeleccionada, k, centrar]);
  const seleccionadaRef = useRef(fechaSeleccionada);
  useEffect(() => {
    seleccionadaRef.current = fechaSeleccionada;
  }, [fechaSeleccionada]);
  const alMedirCelda = useCallback(
    (fecha, e) => {
      const { x, width } = e?.nativeEvent?.layout ?? {};
      if (!Number.isFinite(x) || !Number.isFinite(width)) return;
      celdasRef.current = { ...celdasRef.current, [fecha]: { x, width } };
      if (fecha === seleccionadaRef.current) centrar(fecha, false);
    },
    [centrar]
  );
  const alMedirVista = (e) => {
    anchoVistaRef.current = e?.nativeEvent?.layout?.width ?? 0;
    centrar(seleccionadaRef.current, false);
  };
  const anchoMinimo = dias.length * MINIMO_TACTIL + (dias.length - 1) * M.semana.separacion;
  const anchoCelda = acento && anchoDias > 0 && anchoDias < anchoMinimo
    ? (anchoDias - (DIAS_POR_FILA_ESTRECHA - 1) * M.semana.separacion) / DIAS_POR_FILA_ESTRECHA
    : null;
  const filaDias = (
    <View
      style={[styles.filaDias, acento && [styles.filaDiasMaqueta, !navegable && styles.filaDiasSinRango]]}
      accessibilityRole="radiogroup"
      accessibilityLabel="Día de la semana"
      testID={acento ? 'tira-dias' : undefined}
      onLayout={acento ? (e) => setAnchoDias(e.nativeEvent.layout.width) : undefined}
    >
      {dias.map((item) => (
        <CeldaDiaSemanal
          key={item.fecha}
          item={item}
          estaSeleccionado={item.fecha === fechaSeleccionada}
          tieneActividad={conjuntoActividad.has(item.fecha)}
          onPress={onSeleccionarFecha}
          onMedir={acento ? undefined : alMedirCelda}
          acento={acento}
          anchoCelda={anchoCelda}
        />
      ))}
    </View>
  );

  return (
    <View style={acento ? styles.contenedorMaqueta : styles.contenedor}>
      {navegable ? (
        <FilaSemanas
          hoy={hoy}
          k={k}
          fechas={dias.map((d) => d.fecha)}
          onSeleccionarFecha={onSeleccionarFecha}
          maqueta={acento ? TOKENS.colors.maqueta : undefined}
        />
      ) : null}
      {acento ? filaDias : (
        <ScrollView
          ref={scrollRef}
          testID="tira-dias"
          horizontal
          showsHorizontalScrollIndicator={false}
          onLayout={alMedirVista}
          contentContainerStyle={styles.contenidoTira}
        >
          {filaDias}
        </ScrollView>
      )}
    </View>
  );
}

// Spec 038: tira semanal v2 (diseno.md §3, TiraSemana). Sin tarjeta, sin «22/11» ni «HOY»:
// la etiqueta accesible ya dice la fecha completa y si es hoy.
const styles = StyleSheet.create({
  contenedor: {
    marginBottom: TOKENS.spacing.ms,
  },
  contenedorMaqueta: { marginBottom: M.semana.margenInferior },
  filaSemanas: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: TOKENS.spacing.sm,
    marginBottom: TOKENS.spacing.xs,
  },
  filaSemanasMaqueta: {
    marginTop: M.rango.margenSuperior - ESPACIO_FLECHA,
    marginBottom: Math.max(0, M.semana.margenSuperior - ESPACIO_FLECHA),
  },
  flecha: {
    minWidth: TOKENS.touchTarget.minSize,
    minHeight: TOKENS.touchTarget.minSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: TOKENS.radii.sm,
  },
  flechaAnteriorMaqueta: { alignItems: 'flex-start', paddingLeft: M.rango.margenHorizontal },
  flechaSiguienteMaqueta: { alignItems: 'flex-end', paddingRight: M.rango.margenHorizontal },
  textoRango: {
    ...TOKENS.typography.callout,
    flex: 1,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    color: TOKENS.colors.textSecondary,
  },
  textoRangoMaqueta: { fontWeight: '600' },
  contenidoTira: { flexGrow: 1 },
  filaDias: {
    flexGrow: 1,
    flexDirection: 'row',
    gap: TOKENS.spacing.xs,
  },
  filaDiasMaqueta: { flexWrap: 'wrap', gap: M.semana.separacion },
  filaDiasSinRango: { marginTop: M.semana.margenSuperior },
  envoltorioMaqueta: { flexGrow: 1, flexBasis: 0, minWidth: MINIMO_TACTIL },
  celdaMaqueta: {
    minHeight: MINIMO_TACTIL,
    paddingVertical: M.semana.rellenoVertical,
    borderRadius: M.semana.radio,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inicialMaqueta: { ...T.label, lineHeight: undefined },
  diaMaqueta: { ...T.headline, lineHeight: undefined, marginTop: M.semana.margenDia, letterSpacing: 0 },
  puntoMaqueta: {
    position: 'absolute',
    bottom: TOKENS.spacing.xs,
    width: TOKENS.spacing.xs,
    height: TOKENS.spacing.xs,
    borderRadius: TOKENS.radii.xs,
  },
  pulsado: { opacity: OPACIDAD_PRESIONADO },
  // Spec 110 (I4): reparto igual que antes cuando cabe. Spec 137 (W4): nunca menos de 36 px por día, para que a
  // 320 px con «Más grande» quepan los 7 (7 × 36 + 6 × 4 = 276 ≤ 280 de ancho útil) sin desplazar ni recortar.
  envoltorioCelda: {
    flex: 1,
    minWidth: 36,
  },
  celda: {
    minHeight: 56,
    paddingVertical: 6,
    borderRadius: TOKENS.radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: TOKENS.borders.width,
    borderColor: 'transparent',
  },
  // Spec 302 (CA-5): píldora del día elegido.
  celdaSeleccionada: {
    backgroundColor: TOKENS.colors.accentWhite,
    borderRadius: TOKENS.radii.md,
  },
  textoInicial: {
    ...TOKENS.typography.label,
    color: TOKENS.colors.textMuted,
  },
  textoDiaMes: {
    ...TOKENS.typography.headline,
    fontVariant: ['tabular-nums'],
    color: TOKENS.colors.textPrimary,
  },
  textoSeleccionado: {
    color: TOKENS.colors.textInverse,
  },
  // Spec 141: día de la semana actual que aún no llega.
  textoFuturo: {
    color: TOKENS.colors.textMuted,
  },
  puntoActividad: {
    width: 4,
    height: 4,
    marginTop: 2,
    borderRadius: TOKENS.radii.xs,
    backgroundColor: 'transparent',
  },
  puntoVisible: {
    backgroundColor: TOKENS.colors.textSecondary,
  },
  puntoSeleccionado: {
    backgroundColor: TOKENS.colors.textInverse,
  },
  indicador: {
    height: TOKENS.borders.widthFocus,
    alignSelf: 'stretch',
    marginHorizontal: TOKENS.spacing.sm,
    borderRadius: TOKENS.radii.xs,
    backgroundColor: 'transparent',
  },
  indicadorHoy: {
    backgroundColor: TOKENS.colors.borderStrong,
  },
});
