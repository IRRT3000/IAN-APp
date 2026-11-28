import React, { useMemo } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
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

const INICIALES_DIA_SEMANA = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

/**
 * Genera de forma inmutable el arreglo de los últimos 7 días con aritmética de fecha local pura (RF-1, Directriz 5).
 * Prohibido el uso de toISOString() o new Date("YYYY-MM-DD").
 * @returns {Array<{ fecha: string, inicial: string, diaMes: string, fechaCorta: string, esHoy: boolean }>}
 */
const calcularDiasSemana = () => {
  const hoy = new Date();
  const fechaHoyStr = obtenerFechaLocal(hoy);

  return Array.from({ length: 7 }, (_, index) => {
    const desplazamiento = 6 - index;
    const fechaItem = new Date(
      hoy.getFullYear(),
      hoy.getMonth(),
      hoy.getDate() - desplazamiento
    );

    const fechaStr = obtenerFechaLocal(fechaItem);
    const diaMes = String(fechaItem.getDate()).padStart(2, '0');
    const mes = String(fechaItem.getMonth() + 1).padStart(2, '0');
    const inicial = INICIALES_DIA_SEMANA[fechaItem.getDay()];

    return {
      fecha: fechaStr,
      inicial,
      diaMes,
      fechaCorta: `${diaMes}/${mes}`,
      esHoy: fechaStr === fechaHoyStr,
    };
  });
};

/**
 * Celda individual de día semanal memoizada con físicas de resorte en UI Thread (Reanimated 4).
 */
const CeldaDiaSemanal = React.memo(function CeldaDiaSemanal({
  item,
  estaSeleccionado,
  tieneActividad,
  onPress,
}) {
  const scale = useSharedValue(1);

  const handlePressIn = () => {
    scale.value = withSpring(0.94, { damping: 15, stiffness: 250 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1.0, { damping: 15, stiffness: 250 });
  };

  const estiloAnimado = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    vibrarSeleccionBascula();
    onPress(item.fecha);
  };

  return (
    <Animated.View style={[styles.envoltorioCelda, estiloAnimado]}>
      <TouchableOpacity
        accessibilityRole="radio" accessibilityLabel={etiquetaDiaSelector({ fecha: item.fecha, esHoy: item.esHoy, tieneActividad })} aria-checked={estaSeleccionado}
        style={[
          styles.celda,
          estaSeleccionado && styles.celdaSeleccionada,
          item.esHoy && !estaSeleccionado && styles.celdaHoy,
        ]}
        activeOpacity={0.85}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
      >
        <Text
          maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}
          style={[styles.textoInicial, estaSeleccionado && styles.textoSeleccionado]}
        >
          {item.inicial}
        </Text>
        <Text
          maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}
          style={[styles.textoDiaMes, estaSeleccionado && styles.textoSeleccionado]}
        >
          {Number(item.diaMes)}
        </Text>
        <View
          style={[
            styles.puntoActividad,
            tieneActividad && (estaSeleccionado ? styles.puntoSeleccionado : styles.puntoVisible),
          ]}
        />
      </TouchableOpacity>
    </Animated.View>
  );
});

export default function SelectorSemanal({
  fechaSeleccionada,
  onSeleccionarFecha,
  diasConActividad = [],
}) {
  const dias = useMemo(() => calcularDiasSemana(), []);
  const conjuntoActividad = useMemo(
    () => new Set(Array.isArray(diasConActividad) ? diasConActividad : []),
    [diasConActividad]
  );

  return (
    <View style={styles.contenedor}>
      <View style={styles.filaDias}>
        {dias.map((item) => {
          const estaSeleccionado = item.fecha === fechaSeleccionada;
          const tieneActividad = conjuntoActividad.has(item.fecha);

          return (
            <CeldaDiaSemanal
              key={item.fecha}
              item={item}
              estaSeleccionado={estaSeleccionado}
              tieneActividad={tieneActividad}
              onPress={onSeleccionarFecha}
            />
          );
        })}
      </View>
    </View>
  );
}

// Spec 038: tira semanal v2 (diseno.md §3, TiraSemana). Sin tarjeta, sin «22/11» ni «HOY»:
// la etiqueta accesible ya dice la fecha completa y si es hoy.
const styles = StyleSheet.create({
  contenedor: {
    marginBottom: TOKENS.spacing.ms,
  },
  filaDias: {
    flexDirection: 'row',
    gap: TOKENS.spacing.xs,
  },
  envoltorioCelda: {
    flex: 1,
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
  celdaSeleccionada: {
    backgroundColor: TOKENS.colors.accentWhite,
    borderColor: TOKENS.colors.accentWhite,
  },
  celdaHoy: {
    borderColor: TOKENS.colors.borderStrong,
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
});
