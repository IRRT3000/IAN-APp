import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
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
  pestanasSoloIcono,
} from '../utils/barraPestanas';
import { useEscalaEfectiva } from '../utils/escalaTexto';
import { TOKENS } from '../theme/tokens';
import { toqueBloqueadoPorCierreModal } from '../utils/ultimoCierreModal';
import { conNumero } from '../utils/plural';

const C = TOKENS.colors;
// Spec 145: con 3 pestañas o menos, cada una tiene este ancho máximo y van centradas (no se estiran).
const ANCHO_MAX_PESTANA_POCAS = 120;
const SIN_OCULTAS = [];

function BarraNavegacionInferior({
  vistaActiva,
  onCambiarVista,
  contadorHoy = 0,
  contadorComidasHoy = 0,
  contadorFisicoHoy = 0,
  contadorEstudioHoy = 0,
  ocultas = SIN_OCULTAS,
}) {
  const insets = useSafeInsets();
  // Spec 110: la app no pasa de 540 px de ancho (`contenedorPrincipal`), y la barra tampoco.
  const anchoVentana = Math.min(useWindowDimensions().width, ANCHO_MAX_APP);
  const escala = Math.min(useEscalaEfectiva(), TOKENS.escalaTexto.compacta);

  // 5 Pestañas oficiales con iconografía Feather exclusiva (CERO EMOJIS)
  const TODAS = [
    { id: 'bienvenida', etiqueta: 'Inicio', icono: 'home' },
    { id: 'tracker', etiqueta: 'Entrenos', icono: 'activity', contador: contadorHoy },
    { id: 'nutricion', etiqueta: 'Nutrición', icono: 'pie-chart', contador: contadorComidasHoy },
    { id: 'fisico', etiqueta: 'Físico', icono: 'camera', contador: contadorFisicoHoy },
    { id: 'estudio', etiqueta: 'Estudio', icono: 'book-open', contador: contadorEstudioHoy },
  ];
  // Spec 145: solo las pestañas visibles (Inicio nunca se oculta), en su orden de siempre.
  const listaOcultas = Array.isArray(ocultas) ? ocultas : SIN_OCULTAS;
  const PESTANAS = TODAS.filter((t) => t.id === 'bienvenida' || !listaOcultas.includes(t.id));
  const pocas = PESTANAS.length <= 3;
  // Spec 145: el ancho que de verdad ocupan las pestañas (con pocas, cada una como mucho 120 px).
  const anchoPestanas = pocas ? Math.min(anchoVentana, ANCHO_MAX_PESTANA_POCAS * PESTANAS.length) : anchoVentana;

  // Spec 110 (RF-1): si alguna etiqueta no cabe en su pestaña, todas van solo con icono (el nombre
  // accesible no cambia). Con el zoom del navegador, el ancho de la ventana en CSS baja y se recalcula.
  const soloIcono = pestanasSoloIcono({ anchoVentana: anchoPestanas, escala, etiquetas: PESTANAS.map((t) => t.etiqueta) });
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

  return (
    <View
      accessibilityRole="tablist"
      aria-orientation="horizontal"
      style={[styles.barra, pocas && styles.barraPocas, { paddingBottom: altoBarraPestanas(insets.bottom) - TOKENS.touchTarget.barHeight }]}
    >
      {PESTANAS.map((tab) => {
        const esActivo = vistaResaltada === tab.id;
        const tieneContador = tab.contador && tab.contador > 0;
        return (
          <Pressable
            key={tab.id}
            style={({ pressed }) => [styles.botonTab, pocas && styles.botonPocas, soloIcono && styles.botonSoloIcono, pressed && styles.botonPulsado]}
            onPress={() => manejarPulsarTab(tab.id)}
            accessibilityRole="tab"
            aria-selected={esActivo}
            accessibilityLabel={`${tab.etiqueta}${tieneContador ? `, ${conNumero(tab.contador, 'registro', 'registros')} hoy` : ''}`}
          >
            <IndicadorPestana activo={esActivo} ancho={anchoIndicador}>
              {/* Spec 074: la pestaña activa lleva el acento salvia. */}
              <Feather name={tab.icono} size={22} color={esActivo ? C.accent : C.textMuted} />
              {tieneContador ? (
                <View style={styles.badgeContador}>
                  <Text style={styles.textoBadge} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
                    {tab.contador > 9 ? '9+' : tab.contador}
                  </Text>
                </View>
              ) : null}
            </IndicadorPestana>
            {soloIcono ? null : (
              <Text
                maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}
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
  // Spec 145: con pocas pestañas, centradas y con ancho máximo.
  barraPocas: { justifyContent: 'center' },
  botonPocas: { maxWidth: ANCHO_MAX_PESTANA_POCAS },
  // Spec 110: sin etiqueta, el icono queda centrado en la pestaña.
  botonSoloIcono: { paddingTop: 0 },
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
  badgeContador: {
    position: 'absolute',
    top: 0,
    right: 8,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: TOKENS.radii.pill,
    backgroundColor: C.badgeBg,
    borderWidth: 2,
    borderColor: C.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoBadge: {
    color: C.badgeText,
    fontSize: TOKENS.fontSize.xs,
    lineHeight: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});

// Spec 128 (RF-2): solo se vuelve a dibujar si cambian la pestaña activa, los contadores o las ocultas (Spec 145).
export default React.memo(BarraNavegacionInferior);
