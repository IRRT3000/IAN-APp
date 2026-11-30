/**
 * Entrada numérica tolerante a la coma decimal (Spec 092). Lógica pura.
 */
export const PESO_SERIE_MAX = 1000;
export const REPS_MAX = 200;
export const MAX_SERIES = 20;
/** Peso corporal anotado en Físico (Spec 047; compartido con el respaldo en la Spec 105). */
export const PESO_MIN_KG = 20;
export const PESO_MAX_KG = 300;

/**
 * Limpia lo que se teclea en un campo decimal: «82,5» → «82.5».
 * Orden fijo: coma a punto, solo dígitos y puntos, solo el primer punto, recorte a `decimales`.
 */
export function limpiarDecimal(texto, { decimales = 1 } = {}) {
  if (texto === null || texto === undefined) return '';
  const soloValidos = String(texto).replace(/,/g, '.').replace(/[^0-9.]/g, '');
  const punto = soloValidos.indexOf('.');
  if (punto === -1) return soloValidos;
  const entero = soloValidos.slice(0, punto);
  if (decimales <= 0) return entero + soloValidos.slice(punto + 1).replace(/\./g, '');
  const fraccion = soloValidos.slice(punto + 1).replace(/\./g, '').slice(0, decimales);
  return `${entero}.${fraccion}`;
}

/** Número de un texto con coma o punto; NaN si no es un número simple (no vale «1e3», «0x10», «Infinity»). */
export function numeroEstricto(texto) {
  const t = String(texto ?? '').trim();
  if (!t || !/^-?\d*([.,]\d*)?$/.test(t) || !/\d/.test(t)) return NaN;
  return Number(t.replace(',', '.'));
}

/**
 * Spec 138: lo que se teclea en un campo de serie de Live Mode. Se quitan letras, símbolos y emoji; se dejan cifras,
 * coma, punto y menos (los menos tipográficos pasan a «-») para que la validación de la Spec 105a siga avisando de
 * «12,5» en repeticiones o de «-80» en vez de cambiarlos en silencio.
 */
export function soloCaracteresNumericos(texto) {
  return String(texto ?? '')
    .replace(/[\u2212\u2013\u2014]/g, '-')
    .replace(/[^0-9.,-]/g, '');
}
