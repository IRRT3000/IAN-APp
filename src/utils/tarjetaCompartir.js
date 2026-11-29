/**
 * Resumen del entreno de un día para la imagen que se comparte (Spec 085). Lógica pura.
 */
import { fechaEncabezado } from './etiquetasFecha';
import { formatearKg, resumirSeries, seriesDeRegistro } from './progresoEjercicio';
import { soloFuerza } from './cardio';

export const NOMBRE_APP = 'IXN';
export const MAX_FILAS_COMPARTIR = 6;
export const RACHA_MINIMA_COMPARTIR = 2;

/** «100 kg × 8», «× 15» sin peso o «3 series» si no hay ninguna serie válida. */
function detalleMejorSerie(registro) {
  const { mejorSerie } = resumirSeries(seriesDeRegistro(registro));
  if (mejorSerie && mejorSerie.peso > 0 && mejorSerie.repeticiones > 0) {
    return `${formatearKg(mejorSerie.peso)} kg × ${mejorSerie.repeticiones}`;
  }
  if (mejorSerie && mejorSerie.repeticiones > 0) return `× ${mejorSerie.repeticiones}`;
  const n = Number(registro?.series) || 0;
  return n === 1 ? '1 serie' : `${n} series`;
}

/**
 * @param {{ registros: Array, idsRecord?: Set, racha?: number|null }} datos registros del día, en el orden de la lista
 * @returns {{ ejercicios, series, volumen, filas: Array<{ id, nombre, detalle, record }>, restantes, racha }}
 */
export function resumenParaCompartir({ registros, idsRecord, racha } = {}) {
  // Spec 097: compartir es solo de fuerza.
  const lista = soloFuerza(registros);
  const records = idsRecord instanceof Set ? idsRecord : new Set();
  // Mismas cuentas que el resumen del día de Entrenos.
  const series = lista.reduce((acc, r) => acc + (Number(r?.series) || 0), 0);
  const volumen = lista.reduce(
    (acc, r) => acc + seriesDeRegistro(r).reduce((v, s) => v + s.peso * s.repeticiones, 0),
    0
  );
  const filas = lista.slice(0, MAX_FILAS_COMPARTIR).map((r) => ({
    id: r?.id,
    nombre: String(r?.ejercicio ?? '').trim() || 'Ejercicio',
    detalle: detalleMejorSerie(r),
    record: records.has(r?.id),
  }));
  const n = Math.floor(Number(racha) || 0);
  return {
    ejercicios: lista.length,
    series,
    volumen,
    filas,
    restantes: Math.max(0, lista.length - MAX_FILAS_COMPARTIR),
    racha: n >= RACHA_MINIMA_COMPARTIR ? n : null,
  };
}

/** «+1 ejercicio más» / «+3 ejercicios más». */
export const textoRestantes = (n) => (n === 1 ? '+1 ejercicio más' : `+${n} ejercicios más`);

/** «Sábado, 28 de noviembre de 2026» (fecha local, sin `new Date("YYYY-MM-DD")`). */
export const fechaTarjeta = (fecha) => {
  const encabezado = fechaEncabezado(fecha);
  return encabezado ? `${encabezado} de ${String(fecha).slice(0, 4)}` : '';
};
