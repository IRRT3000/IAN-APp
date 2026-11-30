/**
 * Actividad por día a partir del resumen del mapa de calor (Spec 082, RF-4). Puro.
 */
import { esFechaValida } from './dateUtilsLocal';
import { diasEntre } from './tendenciaPeso';

/** Un día cuenta si tiene entreno, comida, agua, estudio, ánimo o sueño (Spec 090). Un descanso o una foto sola no cuentan. */
export function hayActividad(dia) {
  if (!dia || typeof dia !== 'object') return false;
  const entrenos = Array.isArray(dia.entrenamientos) ? dia.entrenamientos.length : 0;
  return (
    entrenos > 0 ||
    (Number(dia.comidasCount) || 0) > 0 ||
    (Number(dia.aguaMl) || 0) > 0 ||
    (Number(dia.minutosEstudio) || 0) > 0 ||
    // Spec 090: ánimo y sueño son áreas.
    Number.isInteger(dia.animo) ||
    (Number(dia.suenoHoras) || 0) > 0
  );
}

/**
 * Spec 136 (I3): como `hayActividad`, pero solo mira las áreas marcadas en «Qué cuenta en tu día»
 * (`entreno`, `comida`, `agua`, `estudio`, `animo`, `sueno`). Sin una lista de áreas, es `hayActividad`.
 * @param {Object} dia
 * @param {string[]} [areas]
 */
export function hayActividadEnAreas(dia, areas) {
  if (!Array.isArray(areas)) return hayActividad(dia);
  if (!dia || typeof dia !== 'object') return false;
  const cuenta = (clave) => areas.includes(clave);
  const entrenos = Array.isArray(dia.entrenamientos) ? dia.entrenamientos.length : 0;
  return (
    (cuenta('entreno') && entrenos > 0) ||
    (cuenta('comida') && (Number(dia.comidasCount) || 0) > 0) ||
    (cuenta('agua') && (Number(dia.aguaMl) || 0) > 0) ||
    (cuenta('estudio') && (Number(dia.minutosEstudio) || 0) > 0) ||
    (cuenta('animo') && Number.isInteger(dia.animo)) ||
    (cuenta('sueno') && (Number(dia.suenoHoras) || 0) > 0)
  );
}

/** Días desde el último día con actividad estrictamente antes de `hoy`; null sin historial. */
export function diasSinActividad(resumenPorFecha, hoy) {
  if (!resumenPorFecha || typeof resumenPorFecha !== 'object' || !esFechaValida(String(hoy ?? ''))) return null;
  let ultima = null;
  Object.keys(resumenPorFecha).forEach((fecha) => {
    if (!esFechaValida(fecha) || fecha >= hoy) return;
    if (!hayActividad(resumenPorFecha[fecha])) return;
    if (ultima === null || fecha > ultima) ultima = fecha;
  });
  return ultima === null ? null : diasEntre(ultima, hoy);
}
