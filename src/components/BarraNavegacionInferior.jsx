import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './base/Texto';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { vibrarSeleccionBascula } from '../services/haptics';
import { useSafeInsets } from '../utils/useSafeInsets';
import { usePreferenciaMovimiento } from '../utils/movimiento';
import { altoBarraPestanas } from '../utils/barraPestanas';
import { TOKENS } from '../theme/tokens';
import { toqueBloqueadoPorCierreModal } from '../utils/ultimoCierreModal';

const C = TOKENS.colors;

export default function BarraNavegacionInferior({
  vistaActiva,
  onCambiarVista,
  contadorHoy = 0,
  contadorComidasHoy = 0,
  contadorFisicoHoy = 0,
  contadorEstudioHoy = 0,
}) {
  const insets = useSafeInsets();

  // 5 Pestañas oficiales con iconografía Feather exclusiva (CERO EMOJIS)
  const PESTANAS = [
    { id: 'bienvenida', etiqueta: 'Inicio', icono: 'home' },
    { id: 'tracker', etiqueta: 'Entrenos', icono: 'activity', contador: contadorHoy },
    { id: 'nutricion', etiqueta: 'Nutrición', icono: 'pie-chart', contador: contadorComidasHoy },
    { id: 'fisico', etiqueta: 'Físico', icono: 'camera', contador: contadorFisicoHoy },
    { id: 'estudio', etiqueta: 'Estudio', icono: 'book-open', contador: contadorEstudioHoy },
  ];

  // Defensa 8: Si la vista activa no es una pestaña (ej. heatmap), se resalta 'bienvenida'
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
      style={[styles.barra, { paddingBottom: altoBarraPestanas(insets.bottom) - TOKENS.touchTarget.barHeight }]}
    >
      {PESTANAS.map((tab) => {
        const esActivo = vistaResaltada === tab.id;
        const tieneContador = tab.contador && tab.contador > 0;
        return (
          <Pressable
            key={tab.id}
            style={({ pressed }) => [styles.botonTab, pressed && styles.botonPulsado]}
            onPress={() => manejarPulsarTab(tab.id)}
            accessibilityRole="tab"
            aria-selected={esActivo}
            accessibilityLabel={`${tab.etiqueta}${tieneContador ? `, ${tab.contador} registros hoy` : ''}`}
          >
            <IndicadorPestana activo={esActivo}>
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
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}
              style={[styles.etiquetaTab, esActivo ? styles.etiquetaActiva : styles.etiquetaInactiva]}
            >
              {tab.etiqueta}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Indicador de la pestaña activa: aparece con opacidad y escala 0.9 → 1 en 160 ms (sin deslizarse). */
function IndicadorPestana({ activo, children }) {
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
    <View style={styles.indicador}>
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
  },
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
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 0.2,
    marginTop: 2,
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
    fontSize: 11,
    lineHeight: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
