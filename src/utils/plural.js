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
