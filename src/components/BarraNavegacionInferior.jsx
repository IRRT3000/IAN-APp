import React, { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Text } from './base/Texto';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { vibrarSeleccionBascula } from '../services/haptics';
import { useSafeInsets } from '../utils/useSafeInsets';
import { usePreferenciaMovimiento } from '../utils/movimiento';
import {
  ALTO_INDICADOR_PESTANA,
  ANCHO_MAX_APP,
  ESTILO_ETIQUETA_TAB,
  altoBarraPestanas,
  anchoIndicadorPestana,
  areaDeVista,
  escalaEtiquetaPestanas,
  rellenoInferiorPestanas,
  useVentanaBaja,
} from '../utils/barraPestanas';
import { useEscalaEfectiva } from '../utils/escalaTexto';
import { TOKENS } from '../theme/tokens';
import { toqueBloqueadoPorCierreModal } from '../utils/ultimoCierreModal';

const P = TOKENS.maqueta.pestanas;
const OPACIDAD_INDICADOR = TOKENS.maqueta.halo.opacidad;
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
  // Spec 269 (CA-9): en la web con poco alto, pestañas de 44 px solo con icono (el nombre accesible no cambia).
  const baja = useVentanaBaja();
  const paddingLeft = baja ? insets.left : Math.max(insets.left, P.rellenoHorizontal);
  const paddingRight = baja ? insets.right : Math.max(insets.right, P.rellenoHorizontal);
  const rellenoHorizontal = paddingLeft + paddingRight;
  const { areas, barraPestanas, pista, tintaSecundaria } = TOKENS.colors.maqueta;
  const escala = Math.min(useEscalaEfectiva(), TOKENS.escalaTexto.compacta);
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
  const anchoPestanas = pocas
    ? Math.min(anchoVentana, ANCHO_MAX_PESTANA_POCAS * PESTANAS.length + rellenoHorizontal)
    : anchoVentana;

  // Spec 243 (cambia la D1 de la 110): el nombre siempre se ve, con el tope de escala con el que caben todos.
  // Con el zoom del navegador, el ancho de la ventana en CSS baja y se recalcula.
  const escalaEtiqueta = escalaEtiquetaPestanas({
    anchoVentana: anchoPestanas,
    escala,
    etiquetas: PESTANAS.map((t) => t.etiqueta),
    rellenoHorizontal,
  });
  const anchoIndicador = anchoIndicadorPestana((anchoPestanas - rellenoHorizontal) / PESTANAS.length);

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
      style={[
        styles.barra,
        pocas && styles.barraPocas,
        {
          height: altoBarraPestanas(insets.bottom, baja),
          paddingTop: baja ? 0 : P.rellenoSuperior,
          paddingBottom: rellenoInferiorPestanas(insets.bottom, baja),
          paddingLeft,
          paddingRight,
          backgroundColor: barraPestanas,
          borderTopColor: pista,
        },
      ]}
    >
      {PESTANAS.map((tab) => {
        const esActivo = vistaResaltada === tab.id;
        const { acento } = areas[areaDeVista(tab.id)];
        const color = esActivo ? acento : tintaSecundaria;
        return (
          <Pressable
            key={tab.id}
            style={({ pressed }) => [styles.botonTab, pocas && styles.botonPocas, pressed && styles.botonPulsado]}
            onPress={() => manejarPulsarTab(tab.id)}
            accessibilityRole="tab"
            aria-selected={esActivo}
            accessibilityLabel={tab.etiqueta}
          >
            <IndicadorPestana activo={esActivo} ancho={anchoIndicador} acento={acento}>
              <Feather name={tab.icono} size={P.icono} color={color} />
            </IndicadorPestana>
            {baja ? null : (
              <Text
                maxFontSizeMultiplier={escalaEtiqueta}
                numberOfLines={1}
                style={[styles.etiquetaTab, esActivo && styles.etiquetaActiva, { color }]}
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

/** Indicador del área activa con el tinte de la maqueta y la transición de la barra. */
function IndicadorPestana({ activo, ancho, acento, children }) {
  const { reducir } = usePreferenciaMovimiento();
  const progreso = useSharedValue(activo ? 1 : 0);
  useEffect(() => {
    const destino = activo ? 1 : 0;
    progreso.set(reducir ? destino : withTiming(destino, { duration: 160, easing: Easing.out(Easing.quad) }));
  }, [activo, reducir, progreso]);
  const estiloFondo = useAnimatedStyle(() => ({
    opacity: progreso.value * OPACIDAD_INDICADOR,
    transform: [{ scale: 0.9 + progreso.value * 0.1 }],
  }));
  return (
    <View testID="indicador-pestana" style={[styles.indicador, { width: ancho }]}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.fondoIndicador, { backgroundColor: acento }, estiloFondo]} />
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
    borderTopWidth: P.bordeSuperior,
  },
  botonTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Spec 145: con pocas pestañas, centradas y con ancho máximo.
  barraPocas: { justifyContent: 'center' },
  botonPocas: { maxWidth: ANCHO_MAX_PESTANA_POCAS },
  botonPulsado: { opacity: 0.72 },
  indicador: {
    height: ALTO_INDICADOR_PESTANA,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fondoIndicador: {
    borderRadius: P.radioIndicador,
  },
  etiquetaTab: {
    ...ESTILO_ETIQUETA_TAB,
    marginTop: P.margenIndicador,
    includeFontPadding: false,
    textAlign: 'center',
  },
  etiquetaActiva: { fontWeight: '700' },
});

// Spec 128 (RF-2): solo se vuelve a dibujar si cambian la pestaña activa o las ocultas (Spec 145).
export default React.memo(BarraNavegacionInferior);
