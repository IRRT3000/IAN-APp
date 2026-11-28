/**
 * Consejo del día para Inicio (Spec 079). Pide una vez por `fechaHoy` cuando `habilitado`;
 * los cambios de datos durante el día no repiten la llamada. El contexto se lee de un ref
 * (actualizado en un efecto, nunca en el render).
 */
import { useEffect, useRef, useState } from 'react';
import { obtenerConsejoDelDia } from '../services/consejoDiario';

export function useConsejoDelDia({ habilitado, fechaHoy, contexto }) {
  const [estado, setEstado] = useState({ fecha: null, consejo: null });
  const contextoRef = useRef(contexto);

  // Va antes que el efecto que pide, para que lea el contexto más reciente.
  useEffect(() => {
    contextoRef.current = contexto;
  }, [contexto]);

  useEffect(() => {
    if (!habilitado || !fechaHoy) return undefined;
    let activo = true;
    obtenerConsejoDelDia({ fechaHoy, contexto: contextoRef.current }).then((consejo) => {
      if (activo) setEstado({ fecha: fechaHoy, consejo });
    });
    return () => {
      activo = false;
    };
  }, [habilitado, fechaHoy]);

  return estado.fecha === fechaHoy ? estado.consejo : null;
}
