/**
 * Áreas marcadas en «Qué cuenta en tu día» (Spec 123), compartidas por Inicio, el mapa y Configuración.
 * Hasta que carguen se usan las seis (`cargado: false`), así nada parpadea con menos áreas.
 */
import { useEffect, useState } from 'react';
import { TODAS_LAS_AREAS, cargarAreas, suscribirAreas } from '../services/preferenciaAreas';

export function useAreasActivas() {
  const [areas, setAreas] = useState(null);

  // Suscripción antes de la carga; si llega un aviso primero, la carga (vieja) se descarta.
  useEffect(() => {
    let vigente = true;
    let avisada = false;
    const baja = suscribirAreas((nuevas) => {
      avisada = true;
      if (vigente) setAreas(nuevas);
    });
    cargarAreas().then((valor) => {
      if (vigente && !avisada) setAreas(valor);
    });
    return () => {
      vigente = false;
      baja();
    };
  }, []);

  return { areas: areas ?? TODAS_LAS_AREAS, cargado: areas !== null };
}
