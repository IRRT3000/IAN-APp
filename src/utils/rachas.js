/**
 * Rachas de días seguidos con actividad (Spec 033, RF-1; la reutiliza la Spec 034).
 * Fechas locales YYYY-MM-DD; sin toISOString ni new Date('YYYY-MM-DD').
 */
import { esFechaValida, obtenerFechaLocal } from './dateUtilsLocal';

/** Suma (o resta) días a una fecha local YYYY-MM-DD. */
export function sumarDias(fecha, dias) {
  const [a, m, d] = String(fecha).split('-').map(Number);
  return obtenerFechaLocal(new Date(a, m - 1, d + dias));
}

/**
 * @param {Array<string>} fechas Fechas con actividad (pueden repetirse).
 * @param {string} [hoy]
 * @returns {{ actual: number, mejor: number, ultimaFecha: string|null }}
 *   `actual` termina hoy; si hoy aún no hay actividad pero ayer sí, cuenta hasta ayer.
 */
export function rachaDias(fechas, hoy = obtenerFechaLocal()) {
  const unicas = new Set(
    (Array.isArray(fechas) ? fechas : []).filter((f) => esFechaValida(f) && f <= hoy)
  );
  if (unicas.size === 0) return { actual: 0, mejor: 0, ultimaFecha: null };

  const ordenadas = [...unicas].sort();
  let mejor = 1;
  let tramo = 1;
  for (let i = 1; i < ordenadas.length; i += 1) {
    tramo = ordenadas[i] === sumarDias(ordenadas[i - 1], 1) ? tramo + 1 : 1;
    if (tramo > mejor) mejor = tramo;
  }

  let cursor = unicas.has(hoy) ? hoy : sumarDias(hoy, -1);
  let actual = 0;
  while (unicas.has(cursor)) {
    actual += 1;
    cursor = sumarDias(cursor, -1);
  }

  return { actual, mejor, ultimaFecha: ordenadas[ordenadas.length - 1] };
}
