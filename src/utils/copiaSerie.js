/**
 * Spec 134 (E1 y E2): lógica pura del guardado de la sesión en vivo. Sin storage ni componentes.
 * - `copiaAuto`: marca de pantalla (como `hecha`) de la fila que «Agregar Serie» rellenó copiando la anterior.
 *   Se quita al tocar la fila; `prepararSeriesParaGuardar` la descarta. Spec 139: el borrador la conserva (y también
 *   la llevan las filas que la app rellena en una rutina normal).
 * - `avisoCopiasAlGuardar`: si al final quedan copias sin tocar, el texto del diálogo y las series sin ellas.
 * - `rellenarRepsObjetivo`: en una rutina, una fila con peso y sin reps toma las reps que muestra el campo.
 */
import { filaVacia } from './validacionSeries';
import { textoSerie } from './tipoSerie';

const texto = (v) => String(v ?? '').trim();

/** Fila sin la marca `copiaAuto` (la misma fila si no la lleva). */
export const sinCopiaAuto = (fila) => {
  if (!fila || typeof fila !== 'object' || !('copiaAuto' in fila)) return fila;
  const { copiaAuto: _copia, ...resto } = fila;
  return resto;
};

/** ¿Fila copiada por «Agregar Serie» y sin tocar? Marcada como hecha ya no cuenta como copia. */
export const esCopiaSinTocar = (fila) => fila?.copiaAuto === true && fila?.hecha !== true;

/**
 * Cuántas filas útiles del final son copias sin tocar y consecutivas. Las filas vacías no cuentan (no se guardan)
 * y se saltan.
 */
export function contarCopiasAlFinal(filas) {
  const lista = Array.isArray(filas) ? filas : [];
  let copias = 0;
  for (let i = lista.length - 1; i >= 0; i -= 1) {
    const fila = lista[i];
    if (filaVacia(fila)) continue;
    if (!esCopiaSinTocar(fila)) break;
    copias += 1;
  }
  return copias;
}

/**
 * Diálogo de E1. `filas` son las de la pantalla y `preparadas` lo que devolvió `prepararSeriesParaGuardar` con ellas
 * (mismas filas útiles en el mismo orden). Devuelve null si no hay copias al final o si sin ellas no queda ninguna
 * serie; si no, `{ titulo, mensaje, botonSin, botonTodas, sinCopias }`.
 */
export function avisoCopiasAlGuardar(filas, preparadas, { corporal = false } = {}) {
  const lista = Array.isArray(preparadas) ? preparadas : [];
  const copias = contarCopiasAlFinal(filas);
  if (copias < 1 || lista.length - copias < 1) return null;
  const total = lista.length;
  const primera = total - copias + 1;
  const valores = textoSerie(lista[primera - 1], { corporal }).texto;
  const sinCopias = lista.slice(0, total - copias).map((s, i) => ({ ...s, serie: i + 1 }));
  // Spec 191 (CA-2 y CA-3): se pregunta si se hicieron; el primario guarda todas y el secundario solo las escritas.
  const origen = primera - 1;
  const botonSin = sinCopias.length === 1 ? 'Guardar solo la serie 1' : `Guardar solo ${sinCopias.length} series`;
  const botonTodas = `Sí, guardar ${total} series`;
  if (copias === 1) {
    return {
      titulo: `¿Hiciste la serie ${total}?`,
      mensaje: `La copió la app de la serie ${origen} (${valores}).`,
      botonSin,
      botonTodas,
      sinCopias,
    };
  }
  return {
    titulo: `¿Hiciste las series ${primera} ${copias === 2 ? 'y' : 'a'} ${total}?`,
    mensaje: `Las copió la app de la serie ${origen} (${valores}).`,
    botonSin,
    botonTodas,
    sinCopias,
  };
}

/**
 * E2: filas con peso escrito y reps vacías toman `repsDe(indice)` cuando es un número mayor que 0. Lo demás queda
 * igual (también la misma lista si no cambia nada).
 */
export function rellenarRepsObjetivo(filas, repsDe) {
  const lista = Array.isArray(filas) ? filas : [];
  if (typeof repsDe !== 'function') return lista;
  let cambio = false;
  const nuevas = lista.map((fila, i) => {
    if (!texto(fila?.peso) || texto(fila?.repeticiones)) return fila;
    const reps = repsDe(i);
    if (!Number.isInteger(reps) || reps <= 0) return fila;
    cambio = true;
    return { ...fila, repeticiones: String(reps) };
  });
  return cambio ? nuevas : lista;
}
