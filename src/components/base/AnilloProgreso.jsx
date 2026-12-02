/**
 * Anillo de progreso (Spec 076, RF-5) con react-native-svg. Se llena en 600 ms en el hilo de UI
 * (`useAnimatedProps`); con «reducir movimiento» salta al valor. Al cumplir la meta pasa a salvia
 * y muestra un check (no depende solo del color). Sin meta, solo la pista.
 * Spec 104: rol `progressbar` con `aria-valuemin/max/now` y pista en `borderControl` (≥ 3:1).
 * Spec 156 (CA-3): `duracion` (600 la primera vista del día, 300 cuando cambia por un registro) con la misma
 * curva ease-out; `desde` (en las unidades de `valor`) es el valor previo visto: sin él, se llena desde 0.
 * Spec 166 (CA-3): con valor 0 la pista se dibuja punteada (`2 6`) en `borderControl`.
 */
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { TOKENS } from '../../theme/tokens';
import { usePreferenciaMovimiento } from '../../utils/movimiento';

const CirculoAnimado = Animated.createAnimatedComponent(Circle);

export const fraccionAnillo = (valor, meta) => {
  const m = Number(meta) || 0;
  if (m <= 0) return 0;
  return Math.max(0, Math.min(1, (Number(valor) || 0) / m));
};

// Spec 104: dentro de un botón que ya dice valor y meta (Inicio) el anillo va oculto al lector y a axe;
// usado suelto, `etiqueta` le da nombre al progressbar.
export default function AnilloProgreso({ valor = 0, meta = 0, color, tamano = 64, grosor = 6, cumplida: cumplidaExterna, etiqueta, duracion = 600, desde, children }) {
  const { reducir } = usePreferenciaMovimiento();
  const fraccion = fraccionAnillo(valor, meta);
  // Spec 092: `cumplida` desde fuera (p. ej. calorías en rango); sin ella, valor ≥ meta.
  const cumplida =
    typeof cumplidaExterna === 'boolean' ? cumplidaExterna : Number(meta) > 0 && Number(valor) >= Number(meta);
  const radio = (tamano - grosor) / 2;
  const circunferencia = 2 * Math.PI * radio;
  const progreso = useSharedValue(reducir ? fraccion : desde === undefined ? 0 : fraccionAnillo(desde, meta));

  useEffect(() => {
    progreso.set(reducir ? fraccion : withTiming(fraccion, { duration: duracion, easing: Easing.out(Easing.cubic) }));
  }, [fraccion, reducir, progreso, duracion]);

  const propsAnimadas = useAnimatedProps(() => ({
    strokeDashoffset: circunferencia * (1 - progreso.value),
  }));

  const colorTrazo = cumplida ? TOKENS.colors.accent : color || TOKENS.colors.accentWhite;
  // Spec 166 (CA-3): sin dato (valor 0) la pista va punteada y neutra; el salvia queda para «meta cumplida».
  // Si viene de un valor previo > 0 (`desde`), la pista sigue sólida mientras el trazo se vacía.
  // Extremos rectos: con extremos redondeados de `grosor` px los huecos de 6 px se cerrarían.
  const pistaPunteada = fraccion === 0 && !(Number(valor) > 0) && !(Number(desde) > 0);
  return (
    <View
      style={{ width: tamano, height: tamano }}
      testID="anillo-progreso"
      accessibilityRole="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(fraccion * 100)}
      aria-label={etiqueta || undefined}
      aria-hidden={etiqueta ? undefined : true}
    >
      <Svg width={tamano} height={tamano} style={styles.girado}>
        <Circle
          cx={tamano / 2}
          cy={tamano / 2}
          r={radio}
          stroke={TOKENS.colors.borderControl}
          strokeWidth={grosor}
          strokeDasharray={pistaPunteada ? '2 6' : undefined}
          fill="none"
          testID="anillo-pista"
        />
        {/* Sin progreso no se pinta el trazo: con extremos redondeados quedaría un punto. */}
        {Number(meta) > 0 && fraccion > 0 ? (
          <CirculoAnimado
            cx={tamano / 2}
            cy={tamano / 2}
            r={radio}
            stroke={colorTrazo}
            strokeWidth={grosor}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={`${circunferencia} ${circunferencia}`}
            animatedProps={propsAnimadas}
          />
        ) : null}
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.centro]}>
        {cumplida ? <Feather name="check" size={20} color={TOKENS.colors.accent} testID="anillo-cumplido" /> : children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  girado: { transform: [{ rotate: '-90deg' }] },
  centro: { alignItems: 'center', justifyContent: 'center' },
});
