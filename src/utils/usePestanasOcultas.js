/**
 * Spec 145: pestañas ocultas de la barra de abajo. Hasta que carguen no se oculta ninguna (se ven las 5).
 * Devuelve una referencia estable (la barra es `React.memo`): sin ocultas, siempre la misma constante.
 */
import { useEffect, useState } from 'react';
import { cargarPestanasOcultas, suscribirPestanas } from '../services/preferenciaPestanas';

export const SIN_OCULTAS = Object.freeze([]);

// Spec 145: una lista vacía se cambia por la constante; así no hay un array nuevo en cada aviso sin ocultas.
const estable = (lista) => (Array.isArray(lista) && lista.length ? lista : SIN_OCULTAS);

export function usePestanasOcultas() {
  const [ocultas, setOcultas] = useState(SIN_OCULTAS);

  // Suscripción antes de la carga; si llega un aviso primero, la carga (vieja) se descarta.
  useEffect(() => {
    let vigente = true;
    let avisada = false;
    const baja = suscribirPestanas((nuevas) => {
      avisada = true;
      if (vigente) setOcultas(estable(nuevas));
    });
    cargarPestanasOcultas().then((valor) => {
      if (vigente && !avisada) setOcultas(estable(valor));
    });
    return () => {
      vigente = false;
      baja();
    };
  }, []);

  return ocultas;
}
