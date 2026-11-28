/**
 * Rachas de días seguidos con actividad (Spec 033, RF-1; la Spec 034 añade los puentes).
 * Fechas locales YYYY-MM-DD; sin toISOString ni new Date('YYYY-MM-DD').
 */
import { esFechaValida, obtenerFechaLocal } from './dateUtilsLocal';

/** Suma (o resta) días a una fecha local YYYY-MM-DD. */
export function sumarDias(fecha, dias) {
  const [a, m, d] = String(fecha).split('-').map(Number);
  return obtenerFechaLocal(new Date(a, m - 1, d + dias));
}

const conjuntoFechas = (fechas, hoy) =>
  new Set((Array.isArray(fechas) ? fechas : []).filter((f) => esFechaValida(f) && f <= hoy));

/**
 * @param {Array<string>} fechas Fechas con actividad (pueden repetirse).
 * @param {string} [hoy]
 * @param {{ puentes?: Array<string>, comodines?: boolean }} [opciones] `puentes`: fechas que no suman pero tampoco rompen
 *   la racha (días de descanso). `comodines` (Spec 082): un día vacío gasta un comodín ganado cada 7 días activos.
 * @returns {{ actual: number, mejor: number, ultimaFecha: string|null, comodines?: number, diasProtegidos?: Array<string> }}
 *   `actual` termina hoy; si hoy aún no hay actividad, cuenta hasta ayer.
 */
export function rachaDias(fechas, hoy = obtenerFechaLocal(), { puentes = [], comodines = false } = {}) {
  const actividad = conjuntoFechas(fechas, hoy);
  if (actividad.size === 0) {
    return comodines
      ? { actual: 0, mejor: 0, ultimaFecha: null, comodines: 0, diasProtegidos: [] }
      : { actual: 0, mejor: 0, ultimaFecha: null };
  }
  const descansos = conjuntoFechas(puentes, hoy);
  if (comodines) return rachaConComodines(actividad, descansos, hoy);

  const ordenadas = [...actividad].sort();
  const primera = ordenadas[0];
  const ultimaFecha = ordenadas[ordenadas.length - 1];

  // Mejor racha: día a día entre la primera y la última actividad; un puente mantiene el tramo sin sumar.
  let mejor = 0;
  let tramo = 0;
  for (let dia = primera; dia <= ultimaFecha; dia = sumarDias(dia, 1)) {
    if (actividad.has(dia)) {
      tramo += 1;
      if (tramo > mejor) mejor = tramo;
    } else if (!descansos.has(dia)) {
      tramo = 0;
    }
  }

  // Racha actual: hacia atrás desde hoy; hoy sin actividad ni descanso no la rompe (el día aún no termina).
  let cursor = actividad.has(hoy) || descansos.has(hoy) ? hoy : sumarDias(hoy, -1);
  let actual = 0;
  while (cursor >= primera && (actividad.has(cursor) || descansos.has(cursor))) {
    if (actividad.has(cursor)) actual += 1;
    cursor = sumarDias(cursor, -1);
  }

  return { actual, mejor, ultimaFecha };
}

export const DIAS_POR_COMODIN = 7;
export const MAX_COMODINES = 2;

/**
 * Spec 082, RF-1: un recorrido hacia delante desde la primera actividad hasta hoy. Cada 7 días con actividad
 * se gana un comodín (máximo 2); un día pasado vacío (ni actividad ni descanso) gasta uno y la racha sigue sin
 * sumar; sin comodines, se rompe. Hoy vacío no gasta ni rompe.
 */
function rachaConComodines(actividad, descansos, hoy) {
  const ordenadas = [...actividad].sort();
  const primera = ordenadas[0];
  const ultimaFecha = ordenadas[ordenadas.length - 1];
  let tramo = 0;
  let mejor = 0;
  let disponibles = 0;
  let diasActivos = 0;
  const diasProtegidos = [];
  for (let dia = primera; dia <= hoy; dia = sumarDias(dia, 1)) {
    if (actividad.has(dia)) {
      tramo += 1;
      diasActivos += 1;
      if (tramo > mejor) mejor = tramo;
      if (diasActivos % DIAS_POR_COMODIN === 0) disponibles = Math.min(MAX_COMODINES, disponibles + 1);
    } else if (descansos.has(dia) || dia === hoy) {
      // Puente (Spec 034) o el día de hoy, que aún no termina.
    } else if (disponibles > 0 && tramo > 0) {
      disponibles -= 1;
      diasProtegidos.push(dia);
    } else {
      tramo = 0;
    }
  }
  return { actual: tramo, mejor, ultimaFecha, comodines: disponibles, diasProtegidos };
}
