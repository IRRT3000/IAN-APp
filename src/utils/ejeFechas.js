/**
 * Reparto de las fechas del eje X de una gráfica de columnas (Spec 110, I5). Lo usan la gráfica de peso
 * (Spec 081) y la de cada ejercicio (Spec 124). Funciones puras: no miden nada; reciben el ancho medido.
 */
import { escalaCompacta } from './anchoTexto';

/** Hueco entre barras de la gráfica de peso; la del ejercicio usa columnas sin hueco (`hueco: 0`). */
export const HUECO_BARRAS_PESO = 3;
/**
 * Spec 110 (I5): ancho de cada fecha del eje a escala 1 («28/11/26» o «28/11»).
 * Spec 126 (RF-5): con año, 52 (como la gráfica del ejercicio de la 124): en Chromium de Linux «06/12/23» a 11 px
 * mide 51 px y con 48 se recortaba (INC-045).
 */
export const ANCHO_FECHA_EJE = { conAnio: 52, sinAnio: 40 };
const MARGEN_ENTRE_FECHAS = 4;

/** Cada cuántas barras va una fecha: con muchas barras, solo en algunas para que no se pisen. */
export const pasoEtiquetas = (total, cruzaAnio) => (total > 6 ? Math.ceil(total / (cruzaAnio ? 3 : 5)) : 1);

export const anchoFechaEje = (cruzaAnio, escala = 1) =>
  (cruzaAnio ? ANCHO_FECHA_EJE.conAnio : ANCHO_FECHA_EJE.sinAnio) * escalaCompacta(escala);

/**
 * Spec 110 (RF-4, I5): cada cuántas barras va una fecha para que ninguna se corte ni pise a otra, según el
 * ancho medido de la gráfica y la escala del texto (con tope en `compacta`). Nunca da más fechas que
 * `pasoEtiquetas`. Las fechas de los extremos crecen hacia dentro, así que entre una del extremo y la
 * siguiente hace falta 1,5 fechas menos media columna. Si ni la primera y la última caben juntas, devuelve
 * `total` (solo la primera).
 * Spec 124: `hueco` es el espacio entre columnas (3 por defecto, el de la gráfica de peso) y `anchoEtiqueta` (opcional)
 * el ancho real de cada fecha si la gráfica no usa `anchoFechaEje`.
 * @param {{ puntos: Array|number, anchoGrafica: number, escala?: number, cruzaAnio?: boolean, hueco?: number, anchoEtiqueta?: number }} args
 */
export function cadaCuantasFechas({ puntos, anchoGrafica, escala = 1, cruzaAnio = false, hueco = HUECO_BARRAS_PESO, anchoEtiqueta } = {}) {
  const total = Array.isArray(puntos) ? puntos.length : Math.max(0, Math.floor(Number(puntos) || 0));
  if (total <= 1) return 1;
  const base = pasoEtiquetas(total, cruzaAnio);
  const ancho = Number(anchoGrafica);
  if (!Number.isFinite(ancho) || ancho <= 0) return base;
  const etiqueta = Number(anchoEtiqueta) > 0 ? Number(anchoEtiqueta) : anchoFechaEje(cruzaAnio, escala);
  const columna = (ancho - hueco * (total - 1)) / total;
  const entreCentros = columna + hueco;
  if (etiqueta + MARGEN_ENTRE_FECHAS <= entreCentros) return base;
  if (etiqueta * 2 + MARGEN_ENTRE_FECHAS > ancho) return total;
  const necesario = Math.max(etiqueta, 1.5 * etiqueta - columna / 2) + MARGEN_ENTRE_FECHAS;
  return Math.min(total, Math.max(base, Math.ceil(necesario / entreCentros)));
}

/** La primera siempre lleva fecha; las demás cuentan desde la última y nunca a menos de un paso de la primera. */
export const barraLlevaFecha = (indice, total, paso) =>
  indice === 0 || ((total - 1 - indice) % paso === 0 && indice >= paso);

/** «28/11» o, si la gráfica cruza de año, «28/11/26». */
export const fechaCortaEje = (fecha, conAnio) => {
  const [anio, mes, dia] = String(fecha).split('-');
  return conAnio ? `${dia}/${mes}/${String(anio).slice(2)}` : `${dia}/${mes}`;
};
