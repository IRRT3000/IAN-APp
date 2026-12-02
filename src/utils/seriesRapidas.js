/**
 * Series rápidas de la sesión en vivo (Spec 120). Lógica pura: sin storage ni componentes.
 * - `rellenarSerie`: completa los campos vacíos de una fila con lo de la última vez (o las reps de la rutina).
 * - `ajustarValor`: los botones ± (2,5 kg o 1 rep) con topes.
 * - `marcarHecha`: la casilla «hecha»; solo marca si la fila queda válida.
 * La marca `hecha` vive en la pantalla y en el borrador (Spec 194); `prepararSeriesParaGuardar` la descarta.
 */
import { PESO_SERIE_MAX, REPS_MAX, numeroEstricto } from './entradaNumerica';
import { pesoATexto } from './formatoNumero';
import { erroresSerie } from './validacionSeries';

export const PASO_PESO_KG = 2.5;
export const PASO_REPS = 1;

const vacio = (v) => !String(v ?? '').trim();
const repsValidas = (v) => Number.isInteger(Number(v)) && Number(v) > 0 && Number(v) <= REPS_MAX;

/**
 * Fila con los campos vacíos rellenados. Lo escrito no se toca.
 * - Peso: el de la última vez (con peso corporal, solo si fue mayor que 0).
 * - Reps: las de la última vez o, si no hay, las de la rutina.
 */
export function rellenarSerie(fila, { anterior = null, repsRutina = null, corporal = false } = {}) {
  const base = fila && typeof fila === 'object' ? fila : {};
  const siguiente = { ...base, peso: String(base.peso ?? ''), repeticiones: String(base.repeticiones ?? '') };
  if (vacio(siguiente.peso)) {
    const peso = Number(anterior?.peso);
    const hayPeso = anterior?.peso !== null && anterior?.peso !== undefined && Number.isFinite(peso);
    if (hayPeso && (corporal ? peso > 0 : peso >= 0) && peso <= PESO_SERIE_MAX) siguiente.peso = pesoATexto(peso);
  }
  if (vacio(siguiente.repeticiones)) {
    if (repsValidas(anterior?.repeticiones)) siguiente.repeticiones = String(Number(anterior.repeticiones));
    else if (repsValidas(repsRutina)) siguiente.repeticiones = String(Number(repsRutina));
  }
  return siguiente;
}

/**
 * Texto nuevo tras sumar `delta` al campo. Parte de lo escrito; si está vacío o no se puede leer, de `base`
 * (el gris de la última vez) y, si tampoco hay, de 0. Peso entre 0 y `PESO_SERIE_MAX` (coma, sin ceros sobrantes);
 * reps enteras entre 1 y `REPS_MAX`.
 */
export function ajustarValor(textoActual, { campo, delta, base = null } = {}) {
  const escrito = numeroEstricto(textoActual);
  const desdeBase = Number(base);
  let inicio = 0;
  if (Number.isFinite(escrito)) inicio = escrito;
  else if (base !== null && base !== undefined && base !== '' && Number.isFinite(desdeBase)) inicio = desdeBase;
  const paso = Number(delta) || 0;
  if (campo === 'repeticiones') {
    const n = Math.round(inicio) + Math.round(paso);
    return String(Math.min(REPS_MAX, Math.max(1, n)));
  }
  const n = Math.round((inicio + paso) * 100) / 100;
  return pesoATexto(Math.min(PESO_SERIE_MAX, Math.max(0, n)));
}

/**
 * Marca la fila `indice` como hecha. Rellena los vacíos y, si la fila queda válida, la marca.
 * Si no, conserva lo rellenado (solo falta completar lo que falta) y devuelve los errores de la Spec 105a.
 * @returns {{ series: Array, marcada: boolean, errores: { peso?: string, repeticiones?: string } }}
 */
export function marcarHecha(series, indice, { anterior = null, repsRutina = null, corporal = false } = {}) {
  const lista = Array.isArray(series) ? series : [];
  const fila = lista[indice];
  if (!fila) return { series: lista, marcada: false, errores: {} };
  const rellena = rellenarSerie(fila, { anterior, repsRutina, corporal });
  const errores = erroresSerie(rellena, { corporal });
  const marcada = !errores.peso && !errores.repeticiones;
  const nuevas = lista.map((s, i) => (i === indice ? { ...rellena, hecha: marcada } : s));
  return { series: nuevas, marcada, errores };
}
