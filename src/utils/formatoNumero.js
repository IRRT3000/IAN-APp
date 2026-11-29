/**
 * Formato común de números visibles (Spec 106, RF-6). Lógica pura.
 * Coma decimal, sin ceros sobrantes y espacio de miles (U+00A0) desde 10 000.
 */

/**
 * «82,5», «92», «12 345,6». Devuelve «—» si el valor no es un número finito.
 * @param {number|string} valor
 * @param {{ decimales?: number }} [opciones]
 * @returns {string}
 */
export function formatearDecimal(valor, { decimales = 1 } = {}) {
  if (valor === null || valor === undefined || valor === '') return '—';
  const bruto = Number(valor);
  if (!Number.isFinite(bruto)) return '—';
  const d = Math.max(0, Math.floor(Number(decimales) || 0));
  const factor = 10 ** d;
  let n = Math.round((Math.abs(bruto) + Number.EPSILON) * factor) / factor;
  if (Object.is(n, -0)) n = 0;
  const negativo = bruto < 0 && n !== 0;
  const [entero, decimal] = String(n).split('.');
  const conMiles = entero.length > 4 ? entero.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : entero;
  const cuerpo = decimal ? `${conMiles},${decimal}` : conMiles;
  return negativo ? `-${cuerpo}` : cuerpo;
}

/** Peso de una serie, récord de peso o volumen: hasta 2 decimales (Spec 106, RF-2). */
export function formatearPesoSerie(valor) {
  return formatearDecimal(valor, { decimales: 2 });
}

/**
 * Texto de un peso para un campo de serie (Spec 106, B1; compartido por la Spec 120): hasta 2 decimales, coma y
 * sin separador de miles, para que el campo siempre se pueda volver a leer con `numeroEstricto`.
 */
export function pesoATexto(valor) {
  return String(Math.round((Number(valor) || 0) * 100) / 100).replace('.', ',');
}
