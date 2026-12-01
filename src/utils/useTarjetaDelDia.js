/**
 * Spec 158 (CA-2): elige la tarjeta del día una vez por visita, cuando los datos están listos, y la congela por
 * fecha local en la memoria de la sesión (`fijarTarjetaDelDia`): volver a Inicio no la cambia.
 * Excepción: si lo guardado era el check-in y ya se registró, la nueva visita vuelve a la prioridad.
 * «Otra» pasa a la siguiente candidata (también se guarda, solo en la sesión).
 */
import { useEffect, useState } from 'react';
import {
  fijarTarjetaDelDia,
  leerTarjetaDelDia,
  ordenTarjetasDelDia,
  siguienteTarjeta,
  tarjetaDelDia,
  tarjetaVisible,
} from './tarjetaDelDia';

/**
 * @param {{ hoy: string, listo: boolean, contexto: Object, disponibles: string[] }} args
 *   `contexto`: lo de `ordenTarjetasDelDia`; `disponibles`: las que se pueden pintar ahora.
 * @returns {{ visible: string|null, hayOtra: boolean, otra: () => void, listo: boolean }}
 */
export function useTarjetaDelDia({ hoy, listo, contexto, disponibles }) {
  const [visita, setVisita] = useState({ hoy: null, id: null });
  // Ajuste durante el render (sin efecto ni parpadeo): la primera vez que todo está listo en esta visita (o día).
  if (listo && visita.hoy !== hoy) {
    const guardada = leerTarjetaDelDia(hoy);
    const caducada = guardada === undefined || (guardada === 'checkin' && !contexto?.checkinPendiente);
    setVisita({ hoy, id: caducada ? tarjetaDelDia(contexto) : guardada });
  }
  const decidida = visita.hoy === hoy;

  useEffect(() => {
    if (visita.hoy) fijarTarjetaDelDia(visita.hoy, visita.id);
  }, [visita]);

  const orden = ordenTarjetasDelDia(contexto);
  // Sin ninguna al decidir, la primera que aparezca después (no hay nada que pueda parpadear).
  const visible = !decidida
    ? null
    : visita.id
      ? tarjetaVisible(visita.id, disponibles)
      : (orden.find((id) => disponibles.includes(id)) ?? null);
  const siguiente = decidida ? siguienteTarjeta(visible, orden) : null;
  return {
    listo: decidida,
    visible,
    hayOtra: siguiente !== null,
    otra: () => {
      if (siguiente !== null) setVisita({ hoy, id: siguiente });
    },
  };
}
