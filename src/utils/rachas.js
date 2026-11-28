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
 * @param {{ puentes?: Array<string> }} [opciones] Fechas que no suman pero tampoco rompen la racha (días de descanso).
 * @returns {{ actual: number, mejor: number, ultimaFecha: string|null }}
 *   `actual` termina hoy; si hoy aún no hay actividad, cuenta hasta ayer.
 */
export function rachaDias(fechas, hoy = obtenerFechaLocal(), { puentes = [] } = {}) {
  const actividad = conjuntoFechas(fechas, hoy);
  if (actividad.size === 0) return { actual: 0, mejor: 0, ultimaFecha: null };
  const descansos = conjuntoFechas(puentes, hoy);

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
