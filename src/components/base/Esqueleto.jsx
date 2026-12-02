/**
 * Esqueleto de carga de las respuestas de IA (Spec 155, CA-1 y CA-3).
 * - Pinta la forma del resultado: barra gruesa (veredicto o título), barras finas (viñetas) y bloque («Próxima vez»).
 * - Un brillo suave recorre cada barra de izquierda a derecha en 1.2 s, en bucle, en el hilo de UI (Reanimated).
 *   Con «Quitar animaciones» (o el sistema) el bucle no arranca y el esqueleto queda estático; se cancela al desmontar.
 * - Oculto al lector (`aria-hidden` + `no-hide-descendants`): quien lo usa anuncia el estado con `anunciar`.
 * `ParteEntrada` (CA-2): entrada por partes del resultado, fade + 8 px hacia arriba en 200 ms (ease-out) con
 * 60 ms entre partes. Sin `animar`, con movimiento reducido o en la web, la parte aparece de una vez.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { TOKENS } from '../../theme/tokens';
import { usePreferenciaMovimiento } from '../../utils/movimiento';

const C = TOKENS.colors;
export const DURACION_BRILLO = 1200;
export const DURACION_PARTE = 200;
export const PASO_PARTE = 60;
const ANCHO_BRILLO = 96;

// Forma de cada resultado: g = barra gruesa, f = barra fina (con su ancho), b = bloque (con `alto` opcional).
// Spec 162: `lista` (3 tarjetas de sesión de Estudio) y `comida` (resultado del análisis de comida).
export const FORMAS_ESQUELETO = {
  analisis: [{ t: 'g' }, { t: 'f', ancho: '92%' }, { t: 'f', ancho: '84%' }, { t: 'f', ancho: '70%' }, { t: 'b' }],
  semana: [{ t: 'f', ancho: '96%' }, { t: 'f', ancho: '88%' }, { t: 'f', ancho: '64%' }, { t: 'b' }],
  consejo: [{ t: 'g', ancho: '60%' }, { t: 'f', ancho: '94%' }, { t: 'f', ancho: '78%' }],
  lista: [{ t: 'b', alto: 72 }, { t: 'b', alto: 72 }, { t: 'b', alto: 72 }],
  comida: [{ t: 'g' }, { t: 'f', ancho: '90%' }, { t: 'f', ancho: '80%' }, { t: 'f', ancho: '60%' }],
};

function Barra({ tipo, ancho, alto, progreso, animar }) {
  const [anchoReal, setAnchoReal] = useState(0);
  const medir = useCallback((e) => setAnchoReal(e.nativeEvent.layout.width), []);
  const estiloBrillo = useAnimatedStyle(() => ({
    transform: [{ translateX: -ANCHO_BRILLO + progreso.value * (anchoReal + ANCHO_BRILLO) }],
  }));
  return (
    <View
      style={[styles[tipo], ancho ? { width: ancho } : null, alto ? { height: alto } : null]}
      onLayout={animar ? medir : undefined}
    >
      {animar && anchoReal > 0 ? <Animated.View style={[styles.brillo, estiloBrillo]} /> : null}
    </View>
  );
}

export default function Esqueleto({ forma = 'analisis', testID = 'esqueleto-ia' }) {
  const { reducir } = usePreferenciaMovimiento();
  const progreso = useSharedValue(0);

  useEffect(() => {
    if (!reducir) {
      progreso.value = 0;
      progreso.value = withRepeat(withTiming(1, { duration: DURACION_BRILLO, easing: Easing.inOut(Easing.quad) }), -1, false);
    } else {
      cancelAnimation(progreso);
      progreso.value = 0;
    }
    return () => cancelAnimation(progreso);
  }, [reducir, progreso]);

  const partes = FORMAS_ESQUELETO[forma] ?? FORMAS_ESQUELETO.analisis;
  return (
    <View
      testID={testID}
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.contenedor}
    >
      {partes.map((p, i) => (
        <Barra key={`${p.t}-${i}`} tipo={p.t} ancho={p.ancho} alto={p.alto} progreso={progreso} animar={!reducir} />
      ))}
    </View>
  );
}

const crearEntradaParte = (indice) =>
  FadeInDown.duration(DURACION_PARTE)
    .delay(Math.max(0, indice) * PASO_PARTE)
    .easing(Easing.out(Easing.quad))
    .withInitialValues({ opacity: 0, transform: [{ translateY: 8 }] });

export function ParteEntrada({ indice = 0, animar = false, style, testID, children }) {
  const { reducir } = usePreferenciaMovimiento();
  // Igual que EntradaSuave: en la web la entrada de Reanimated dejaba los bloques superpuestos.
  if (!animar || reducir || Platform.OS === 'web') {
    return (
      <View style={style} testID={testID}>
        {children}
      </View>
    );
  }
  return (
    <Animated.View entering={crearEntradaParte(indice)} style={style} testID={testID}>
      {children}
    </Animated.View>
  );
}

const barraBase = { backgroundColor: C.surfaceInteractive, overflow: 'hidden' };
const styles = StyleSheet.create({
  contenedor: { gap: TOKENS.spacing.sm, paddingVertical: TOKENS.spacing.xs },
  g: { ...barraBase, height: 24, width: '80%', borderRadius: TOKENS.radii.sm, marginBottom: TOKENS.spacing.xs },
  f: { ...barraBase, height: 12, width: '90%', borderRadius: TOKENS.radii.xs },
  b: { ...barraBase, height: 56, width: '100%', borderRadius: TOKENS.radii.md, marginTop: TOKENS.spacing.xs },
  brillo: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: ANCHO_BRILLO,
    backgroundColor: C.borderDefault,
    opacity: 0.3,
  },
});
