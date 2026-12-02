/**
 * Spec 158 (CA-2): elige la tarjeta del día una vez por visita, cuando los datos están listos, y la congela por
 * fecha local en la memoria de la sesión (`fijarTarjetaDelDia`): volver a Inicio no la cambia.
 * Excepción: si lo guardado era el check-in y ya se registró, la nueva visita vuelve a la prioridad.
 * «Otra» pasa a la siguiente candidata (también se guarda, solo en la sesión). Con la anulación del check-in
 * (se pidió desde el anillo), «Otra» solo la quita y vuelve a la tarjeta elegida del día.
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
 * @param {{ hoy: string, listo: boolean, contexto: Object, disponibles: string[], anulacion?: boolean,
 *   quitarAnulacion?: () => void }} args
 *   `contexto`: lo de `ordenTarjetasDelDia`; `disponibles`: las que se pueden pintar ahora. El check-in solo cuenta
 *   si está pendiente, si hay anulación o si es la elegida de esta visita (registrarlo no la cambia bajo el dedo).
 * @returns {{ visible: string|null, hayOtra: boolean, otra: () => void, listo: boolean }}
 */
export function useTarjetaDelDia({ hoy, listo, contexto, disponibles, anulacion = false, quitarAnulacion }) {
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

  const checkinCuenta = Boolean(contexto?.checkinPendiente) || anulacion || visita.id === 'checkin';
  const pintables = (disponibles || []).filter((id) => id !== 'checkin' || checkinCuenta);
  const orden = ordenTarjetasDelDia(contexto);
  const ordenPintable = orden.filter((id) => pintables.includes(id));
  // Sin ninguna al decidir, la primera que aparezca después (no hay nada que pueda parpadear).
  const visible = !decidida
    ? null
    : visita.id
      ? tarjetaVisible(visita.id, pintables, orden)
      : (ordenPintable[0] ?? null);
  const siguiente = decidida ? siguienteTarjeta(visible, ordenPintable) : null;
  // Con la anulación encima de otra tarjeta, «Otra» vuelve a esa (la elegida del día).
  const vuelveALaDelDia = anulacion && visible !== null && visible !== 'checkin';
  return {
    listo: decidida,
    visible,
    hayOtra: vuelveALaDelDia || siguiente !== null,
    otra: () => {
      if (anulacion) quitarAnulacion?.();
      if (!vuelveALaDelDia && siguiente !== null) setVisita({ hoy, id: siguiente });
    },
  };
}
