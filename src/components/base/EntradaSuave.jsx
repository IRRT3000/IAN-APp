/**
 * Entrada suave de un bloque (Spec 045, RF-1): la primera vez que se monta una `clave` en la sesión,
 * el contenido aparece con un fundido y 8 pt hacia arriba en 220 ms, con un retraso escalonado de
 * min(indice, 3) × 40 ms. Las siguientes veces aparece sin animación.
 * Con «reducir movimiento», <ConfigMovimientoReducido/> fuerza ReduceMotion en Reanimated.
 */
import React, { useLayoutEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import { usePreferenciaMovimiento } from '../../utils/movimiento';
import { usePestanaVisible } from '../../utils/contextoPestana';

const DURACION = 220;
const PASO_RETRASO = 40;
const INDICE_MAXIMO = 3;

// Claves ya mostradas en esta sesión de la app (vive lo que vive el proceso).
const clavesVistas = new Set();

export const __reiniciarEntradasParaTests = () => {
  clavesVistas.clear();
};

const crearEntrada = (indice) =>
  FadeInDown.duration(DURACION)
    .delay(Math.min(Math.max(0, indice), INDICE_MAXIMO) * PASO_RETRASO)
    .easing(Easing.out(Easing.quad))
    .withInitialValues({ opacity: 0, transform: [{ translateY: 8 }] });

export default function EntradaSuave({ clave, indice = 0, style, children }) {
  // Spec 103: con «Quitar animaciones» (o el sistema) no hay entrada, ni siquiera reducida.
  const { reducir } = usePreferenciaMovimiento();
  // Spec 129 (RF-4): en una pestaña preparada oculta no se decide ni se marca nada; se decide la primera vez que el
  // bloque se ve. Fuera de una pestaña preparada (contexto `true`) se decide en el primer render, como siempre.
  const visible = usePestanaVisible();
  // En web (react-native-web 0.21 + Reanimated 4.7) la animación de entrada dejaba los bloques con
  // `position: absolute` encima unos de otros: se omite y el bloque aparece sin animación.
  const decidir = () =>
    Platform.OS !== 'web' && Boolean(clave) && !clavesVistas.has(clave) && !reducir ? crearEntrada(indice) : false;
  const [decision, setDecision] = useState(() => (visible ? decidir() : null));
  // Primer render visible de un bloque preparado oculto: se decide ahora (ajuste de estado en render).
  if (decision === null && visible) setDecision(decidir());
  // Se marca al verse: un re-render o un remontaje no la vuelve a animar (en web no se marca, como antes).
  useLayoutEffect(() => {
    if (visible && clave && Platform.OS !== 'web') clavesVistas.add(clave);
  }, [visible, clave]);
  const entrada = decision || undefined;
  // Spec 128 (RF-3): sin entrada no hace falta un nodo animado; mismo estilo e hijos.
  if (!entrada) return <View style={style}>{children}</View>;
  return (
    <Animated.View entering={entrada} style={style}>
      {children}
    </Animated.View>
  );
}
