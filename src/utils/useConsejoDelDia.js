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
  const [estado, setEstado] = useState({ fecha: null, franja: null, firma: null, consejo: null, sinConexion: false });
  const contextoRef = useRef(contexto);
  // Spec 263 (CA-3): con otros hitos del día se vuelve a pedir y el consejo viejo no se muestra.
  const firma = contexto?.firmaHitos ?? '';

  // Va antes que el efecto que pide, para que lea el contexto más reciente.
  useEffect(() => {
    contextoRef.current = contexto;
  }, [contexto]);

  useEffect(() => {
    if (!habilitado || !fechaHoy) return undefined;
    let activo = true;
    obtenerConsejoDelDia({ fechaHoy, franja, contexto: contextoRef.current }).then((respuesta) => {
      if (!activo) return;
      // Spec 263 (CA-10): sin red, la tarjeta lo dice en vez de desaparecer.
      const sinConexion = Boolean(respuesta?.sinConexion);
      setEstado({ fecha: fechaHoy, franja, firma, consejo: sinConexion ? null : respuesta, sinConexion });
    });
    return () => {
      activo = false;
    };
  }, [habilitado, fechaHoy, franja, firma]);

  const resuelto = estado.fecha === fechaHoy && estado.franja === franja && estado.firma === firma;
  const consejo = resuelto ? estado.consejo : null;
  const sinConexion = resuelto && estado.sinConexion;
  return {
    consejo,
    cargando: Boolean(habilitado && fechaHoy && !resuelto),
    sinConexion,
    vacio: resuelto && !consejo && !sinConexion,
  };
}

export function useConsejoDelDia(args) {
  return useEstadoConsejoDelDia(args).consejo;
}
