/**
 * Textos de Nutrición (Spec 111, RF-1). Lógica pura.
 * Un solo mensaje de calorías: nunca «Meta cumplida» y «sobre la meta» a la vez.
 */

import { formatearDecimal } from './formatoNumero';
import { DETALLES_APROXIMADO } from './buscarPlatos';

/**
 * @param {{ kcal: number, meta: number, estado: 'sin-meta'|'en-curso'|'cumplida'|'por-encima' }} datos
 *   `estado` es el de `estadoMeta(kcal, meta, 'rango')`.
 * @returns {string|null} «En tu rango (+124 kcal)» (Spec 190), «+500 kcal sobre la meta» o null.
 */
export function textoExcesoKcal({ kcal, meta, estado } = {}) {
  const c = Number(kcal);
  const m = Number(meta);
  if (!Number.isFinite(c) || !Number.isFinite(m) || m <= 0) return null;
  const exceso = Math.round(c - m);
  if (estado === 'cumplida' && exceso > 0) {
    return `En tu rango (+${formatearDecimal(exceso, { decimales: 0 })} kcal)`;
  }
  if (estado === 'por-encima' && exceso > 0) {
    return `+${formatearDecimal(exceso, { decimales: 0 })} kcal sobre la meta`;
  }
  return null;
}

/**
 * Spec 122 (M5): comida añadida desde la lista de platos comunes («Valor aproximado (lista de IXN)»).
 * @param {unknown} detalles
 * @returns {boolean}
 */
export const esAproximado = (detalles) =>
  typeof detalles === 'string' && detalles.trim().startsWith(DETALLES_APROXIMADO);
