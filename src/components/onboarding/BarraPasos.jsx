/**
 * Barra de progreso segmentada del asistente (Spec 069).
 * Antes eran 6 segmentos fijos; ahora el número de pasos depende del flujo (11 o 12, o los del modo metas).
 * Cada segmento anima su propio valor con el mismo resorte de antes; con «reducir movimiento» cambia sin resorte.
 */
import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useSharedValue, withSpring } from 'react-native-reanimated';
import { SPRING_SNAPPY, useSegmentProgressStyle } from './base';
import { usePreferenciaMovimiento } from '../../utils/movimiento';
import { styles } from './estilos';

function SegmentoPaso({ activo, reducir }) {
  const valor = useSharedValue(activo ? 1 : 0);
  useEffect(() => {
    valor.value = reducir ? (activo ? 1 : 0) : withSpring(activo ? 1 : 0, SPRING_SNAPPY);
  }, [activo, reducir, valor]);
  const estilo = useSegmentProgressStyle(valor);
  return <Animated.View style={[styles.progressSegment, estilo]} />;
}

export default function BarraPasos({ total, actual }) {
  const { reducir } = usePreferenciaMovimiento();
  return (
    <View style={styles.progressSegmentsRow}>
      {Array.from({ length: total }, (_, i) => (
        <SegmentoPaso key={i} activo={i < actual} reducir={reducir} />
      ))}
    </View>
  );
}
