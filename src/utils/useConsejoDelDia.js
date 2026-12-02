/**
 * Consejo del día para Inicio (Spec 079). Pide una vez por `fechaHoy` cuando `habilitado`;
 * los cambios de datos durante el día no repiten la llamada. El contexto se lee de un ref
 * (actualizado en un efecto, nunca en el render).
 */
import { useEffect, useRef, useState } from 'react';
import { obtenerConsejoDelDia } from '../services/consejoDiario';

/**
 * Spec 155: además del consejo, `cargando` mientras se pide el del día (para el esqueleto de Inicio).
 * Una respuesta vacía (sin red) termina la carga con `consejo: null`.
 */
export function useEstadoConsejoDelDia({ habilitado, fechaHoy, franja, contexto }) {
  // Spec 254 (CA-2): se vuelve a pedir al cambiar de franja del día.
  const [estado, setEstado] = useState({ fecha: null, franja: null, consejo: null });
  const contextoRef = useRef(contexto);

  // Va antes que el efecto que pide, para que lea el contexto más reciente.
  useEffect(() => {
    contextoRef.current = contexto;
  }, [contexto]);

  useEffect(() => {
    if (!habilitado || !fechaHoy) return undefined;
    let activo = true;
    obtenerConsejoDelDia({ fechaHoy, franja, contexto: contextoRef.current }).then((consejo) => {
      if (activo) setEstado({ fecha: fechaHoy, franja, consejo });
    });
    return () => {
      activo = false;
    };
  }, [habilitado, fechaHoy, franja]);

  const resuelto = estado.fecha === fechaHoy && estado.franja === franja;
  return { consejo: resuelto ? estado.consejo : null, cargando: Boolean(habilitado && fechaHoy && !resuelto) };
}

export function useConsejoDelDia(args) {
  return useEstadoConsejoDelDia(args).consejo;
}
