import React, { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Text } from './base/Texto';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { vibrarSeleccionBascula } from '../services/haptics';
import { useSafeInsets } from '../utils/useSafeInsets';
import { usePreferenciaMovimiento } from '../utils/movimiento';
import {
  ANCHO_MAX_APP,
  ESTILO_ETIQUETA_TAB,
  PADDING_TAB_H,
  altoBarraPestanas,
  anchoIndicadorPestana,
  escalaEtiquetaPestanas,
  useVentanaBaja,
} from '../utils/barraPestanas';
import { useEscalaEfectiva } from '../utils/escalaTexto';
import { TOKENS } from '../theme/tokens';
import { toqueBloqueadoPorCierreModal } from '../utils/ultimoCierreModal';

const C = TOKENS.colors;
// Spec 145: con 3 pestañas o menos, cada una tiene este ancho máximo y van centradas (no se estiran).
const ANCHO_MAX_PESTANA_POCAS = 120;
const SIN_OCULTAS = [];

function BarraNavegacionInferior({
  vistaActiva,
  onCambiarVista,
  ocultas = SIN_OCULTAS,
}) {
  const insets = useSafeInsets();
  // Spec 110: la app no pasa de 540 px de ancho (`contenedorPrincipal`), y la barra tampoco.
  const anchoVentana = Math.min(useWindowDimensions().width, ANCHO_MAX_APP);
  const escala = Math.min(useEscalaEfectiva(), TOKENS.escalaTexto.compacta);
  // Spec 269 (CA-9): en la web con poco alto, pestañas de 44 px solo con icono (el nombre accesible no cambia).
  const baja = useVentanaBaja();
  // Spec 311 (CA-3): en Android la barra subía sobre el teclado; mientras está abierto, no se pinta.
  const [tecladoAbierto, setTecladoAbierto] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const alAbrir = Keyboard.addListener('keyboardDidShow', () => setTecladoAbierto(true));
    const alCerrar = Keyboard.addListener('keyboardDidHide', () => setTecladoAbierto(false));
    return () => {
      alAbrir.remove();
      alCerrar.remove();
    };
  }, []);

  // 5 Pestañas oficiales con iconografía Feather exclusiva (CERO EMOJIS)
  const TODAS = [
    { id: 'bienvenida', etiqueta: 'Inicio', icono: 'home' },
    // Spec 182: sin números de «registros de hoy» (parecían avisos pendientes).
    { id: 'tracker', etiqueta: 'Entrenos', icono: 'activity' },
    { id: 'nutricion', etiqueta: 'Nutrición', icono: 'pie-chart' },
    { id: 'fisico', etiqueta: 'Físico', icono: 'camera' },
    { id: 'estudio', etiqueta: 'Estudio', icono: 'book-open' },
  ];
  // Spec 145: solo las pestañas visibles (Inicio nunca se oculta), en su orden de siempre.
  const listaOcultas = Array.isArray(ocultas) ? ocultas : SIN_OCULTAS;
  const PESTANAS = TODAS.filter((t) => t.id === 'bienvenida' || !listaOcultas.includes(t.id));
  const pocas = PESTANAS.length <= 3;
  // Spec 145: el ancho que de verdad ocupan las pestañas (con pocas, cada una como mucho 120 px).
  const anchoPestanas = pocas ? Math.min(anchoVentana, ANCHO_MAX_PESTANA_POCAS * PESTANAS.length) : anchoVentana;

  // Spec 243 (cambia la D1 de la 110): el nombre siempre se ve, con el tope de escala con el que caben todos.
  // Con el zoom del navegador, el ancho de la ventana en CSS baja y se recalcula.
  const escalaEtiqueta = escalaEtiquetaPestanas({ anchoVentana: anchoPestanas, escala, etiquetas: PESTANAS.map((t) => t.etiqueta) });
  const anchoIndicador = anchoIndicadorPestana(anchoPestanas / PESTANAS.length);

  // Defensa 8: Si la vista activa no es una pestaña visible (ej. heatmap, o una oculta por Spec 145), se resalta 'bienvenida'
  const vistaResaltada = PESTANAS.some((t) => t.id === vistaActiva) ? vistaActiva : 'bienvenida';

  const manejarPulsarTab = (id) => {
    // Spec 107 (RF-3): el toque que cerró un modal no cambia de pestaña al «atravesarlo».
    if (toqueBloqueadoPorCierreModal()) return;
    if (id !== vistaActiva) {
      vibrarSeleccionBascula();
      onCambiarVista(id);
    }
  };

  if (tecladoAbierto) return null;

  return (
    <View
      accessibilityRole="tablist"
      aria-orientation="horizontal"
      style={[styles.barra, pocas && styles.barraPocas, { paddingBottom: altoBarraPestanas(insets.bottom, baja) - (baja ? TOKENS.touchTarget.minSize : TOKENS.touchTarget.barHeight) }]}
    >
      {PESTANAS.map((tab) => {
        const esActivo = vistaResaltada === tab.id;
        return (
          <Pressable
            key={tab.id}
            style={({ pressed }) => [styles.botonTab, baja && styles.botonTabBajo, pocas && styles.botonPocas, pressed && styles.botonPulsado]}
            onPress={() => manejarPulsarTab(tab.id)}
            accessibilityRole="tab"
            aria-selected={esActivo}
            accessibilityLabel={tab.etiqueta}
          >
            <IndicadorPestana activo={esActivo} ancho={anchoIndicador}>
              {/* Spec 074: la pestaña activa lleva el acento salvia. */}
              <Feather name={tab.icono} size={22} color={esActivo ? C.accent : C.textMuted} />
            </IndicadorPestana>
            {baja ? null : (
              <Text
                maxFontSizeMultiplier={escalaEtiqueta}
                numberOfLines={1}
                style={[styles.etiquetaTab, esActivo ? styles.etiquetaActiva : styles.etiquetaInactiva]}
              >
                {tab.etiqueta}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Indicador de la pestaña activa: aparece con opacidad y escala 0.9 → 1 en 160 ms (sin deslizarse). */
function IndicadorPestana({ activo, ancho = 56, children }) {
  const { reducir } = usePreferenciaMovimiento();
  const progreso = useSharedValue(activo ? 1 : 0);
  useEffect(() => {
    const destino = activo ? 1 : 0;
    progreso.set(reducir ? destino : withTiming(destino, { duration: 160, easing: Easing.out(Easing.quad) }));
  }, [activo, reducir, progreso]);
  const estiloFondo = useAnimatedStyle(() => ({
    opacity: progreso.value,
    transform: [{ scale: 0.9 + progreso.value * 0.1 }],
  }));
  return (
    <View testID="indicador-pestana" style={[styles.indicador, { width: ancho }]}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.fondoIndicador, estiloFondo]} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  barra: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 999,
    flexDirection: 'row',
    backgroundColor: C.canvas,
    borderTopWidth: TOKENS.borders.width,
    borderTopColor: C.borderDefault,
  },
  botonTab: {
    flex: 1,
    minHeight: TOKENS.touchTarget.barHeight,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 4,
    paddingHorizontal: PADDING_TAB_H,
  },
  botonTabBajo: { minHeight: TOKENS.touchTarget.minSize, paddingTop: 0 },
  // Spec 145: con pocas pestañas, centradas y con ancho máximo.
  barraPocas: { justifyContent: 'center' },
  botonPocas: { maxWidth: ANCHO_MAX_PESTANA_POCAS },
  botonPulsado: { opacity: 0.72 },
  indicador: {
    width: 56,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fondoIndicador: {
    borderRadius: TOKENS.radii.pill,
    backgroundColor: C.surfaceInteractive,
  },
  etiquetaTab: {
    ...ESTILO_ETIQUETA_TAB,
    marginTop: 2,
    textAlign: 'center',
  },
  etiquetaActiva: { color: C.accent, fontWeight: '700' },
  etiquetaInactiva: { color: C.textMuted },
});

// Spec 128 (RF-2): solo se vuelve a dibujar si cambian la pestaña activa o las ocultas (Spec 145).
export default React.memo(BarraNavegacionInferior);
