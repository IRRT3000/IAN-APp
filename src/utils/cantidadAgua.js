/**
 * «Otra cantidad» de agua (Spec 114, RF-3): de 50 a 2000 ml, con coma decimal; se redondea a ml enteros.
 */
import { numeroEstricto } from './entradaNumerica';

export const AGUA_OTRA_MIN_ML = 50;
export const AGUA_OTRA_MAX_ML = 2000;
export const ERROR_CANTIDAD_AGUA = `Escribe de ${AGUA_OTRA_MIN_ML} a ${AGUA_OTRA_MAX_ML} ml.`;

/**
 * @param {string} texto Lo que escribió el usuario («330», «330,5»).
 * @returns {{ ok: true, ml: number } | { ok: false, error: string }}
 */
export function cantidadAguaValida(texto) {
  const t = String(texto ?? '').trim();
  // Sin signo: «-50» no es una cantidad para sumar.
  const n = /^\d/.test(t) ? numeroEstricto(t) : NaN;
  if (!Number.isFinite(n)) return { ok: false, error: ERROR_CANTIDAD_AGUA };
  const ml = Math.round(n);
  if (ml < AGUA_OTRA_MIN_ML || ml > AGUA_OTRA_MAX_ML) return { ok: false, error: ERROR_CANTIDAD_AGUA };
  return { ok: true, ml };
}
