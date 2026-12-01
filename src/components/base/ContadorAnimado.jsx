/**
 * Número que cuenta hasta su valor nuevo (Spec 075, RF-2): `duracion` ms (400 por defecto) con desaceleración,
 * en el hilo de UI. La primera vez cuenta desde `desde` (0 por defecto; Spec 154: el récord cuenta desde el
 * anterior). Los pasos intermedios se redondean y el final es el valor exacto (72,5 no acaba en 73).
 * Con «reducir movimiento» muestra el valor final sin animar.
 * El texto intermedio no es accesible: quien lo use pone la etiqueta con el valor final.
 */
import React, { useEffect, useState } from 'react';
import { Easing, runOnJS, useAnimatedReaction, useSharedValue, withTiming } from 'react-native-reanimated';
import { Text } from './Texto';
import { usePreferenciaMovimiento } from '../../utils/movimiento';

const DURACION = 400;

export default function ContadorAnimado({ valor, desde = 0, duracion = DURACION, formato = String, style, ...resto }) {
  const { reducir } = usePreferenciaMovimiento();
  const destino = Number(valor) || 0;
  const inicio = Number(desde) || 0;
  const [mostrado, setMostrado] = useState(reducir ? destino : inicio);
  const actual = useSharedValue(reducir ? destino : inicio);

  // Con «reducir movimiento» el texto pinta el destino directamente (ver el return), sin estado intermedio.
  useEffect(() => {
    actual.set(reducir ? destino : withTiming(destino, { duration: duracion, easing: Easing.out(Easing.cubic) }));
  }, [destino, reducir, actual, duracion]);

  // Solo se vuelve al hilo JS cuando cambia el número mostrado (como mucho una vez por fotograma).
  useAnimatedReaction(
    () => (actual.value === destino ? destino : Math.round(actual.value)),
    (numero, previo) => {
      if (numero !== previo) runOnJS(setMostrado)(numero);
    },
    [actual, destino]
  );

  return (
    <Text style={style} accessibilityLabel={formato(destino)} {...resto}>
      {formato(reducir ? destino : mostrado)}
    </Text>
  );
}
