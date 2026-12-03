/**
 * Plurales de los textos visibles (Spec 111, RF-4). Lógica pura.
 * Nada de «serie(s)»: cada texto elige su forma según el número.
 */

import { formatearDecimal } from './formatoNumero';

/**
 * «serie» con 1 y «series» con cualquier otro número (0 incluido).
 * @param {number} n
 * @param {string} singular
 * @param {string} pluralTexto
 * @returns {string}
 */
export const plural = (n, singular, pluralTexto) => (Number(n) === 1 ? singular : pluralTexto);

/**
 * «1 serie», «3 series», «12 345 pasos». El número sale con `formatearDecimal` (sin decimales).
 * @param {number} n
 * @param {string} singular
 * @param {string} pluralTexto
 * @returns {string}
 */
export const conNumero = (n, singular, pluralTexto) =>
  `${formatearDecimal(n, { decimales: 0 })} ${plural(n, singular, pluralTexto)}`;

/** Spec 284 (CA-3): cifra de días con medios, «2,5» o «3». */
export const cifraDias = (n) => formatearDecimal(n, { decimales: 1 });

/** Spec 284 (CA-3): «medio día», «1 día», «3 días» o «1,5 días». */
export const textoCantidadDias = (n) => {
  const v = Number(n) || 0;
  if (v === 0.5) return 'medio día';
  return Number.isInteger(v) ? conNumero(v, 'día', 'días') : `${cifraDias(v)} días`;
};

/** Spec 284 (CA-3): «falta» con 1 o menos (medio día incluido), «faltan» con más. */
export const verboFaltar = (n) => (Number(n) <= 1 ? 'falta' : 'faltan');
