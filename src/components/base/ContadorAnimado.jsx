/**
 * Número que cuenta hasta su valor nuevo (Spec 075, RF-2): 400 ms con desaceleración, en el hilo de UI.
 * La primera vez cuenta desde 0. Con «reducir movimiento» muestra el valor final sin animar.
 * El texto intermedio no es accesible: quien lo use pone la etiqueta con el valor final.
 */
import React, { useEffect, useState } from 'react';
import { Easing, runOnJS, useAnimatedReaction, useSharedValue, withTiming } from 'react-native-reanimated';
import { Text } from './Texto';
import { usePreferenciaMovimiento } from '../../utils/movimiento';

const DURACION = 400;

export default function ContadorAnimado({ valor, formato = String, style, ...resto }) {
  const { reducir } = usePreferenciaMovimiento();
  const destino = Number(valor) || 0;
  const [mostrado, setMostrado] = useState(reducir ? destino : 0);
  const actual = useSharedValue(reducir ? destino : 0);

  // Con «reducir movimiento» el texto pinta el destino directamente (ver el return), sin estado intermedio.
  useEffect(() => {
    actual.set(reducir ? destino : withTiming(destino, { duration: DURACION, easing: Easing.out(Easing.cubic) }));
  }, [destino, reducir, actual]);

  // Solo se vuelve al hilo JS cuando cambia el entero mostrado (como mucho una vez por fotograma).
  useAnimatedReaction(
    () => Math.round(actual.value),
    (entero, previo) => {
      if (entero !== previo) runOnJS(setMostrado)(entero);
    },
    [actual]
  );

  return (
    <Text style={style} accessibilityLabel={formato(destino)} {...resto}>
      {formato(reducir ? destino : mostrado)}
    </Text>
  );
}
