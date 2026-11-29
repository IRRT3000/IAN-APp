/**
 * Topes de la app aplicados a un respaldo al restaurarlo (Spec 105, RF-d1). Lógica pura, sin `storage`.
 *
 * Un respaldo viene de fuera y puede estar editado a mano: un registro con un valor imposible
 * (99 999 kg, 999 999 kcal, proteína −50 g) se quita antes de restaurar y se cuenta, en lugar de
 * rechazar el archivo entero. Los valores se comprueban en crudo: un −50 o un «abc» se omiten, nunca
 * se convierten en 0. Un valor `null`, `undefined` o `''` cuenta como ausente (datos viejos sin ese
 * campo), igual que un campo que falta: no omite el registro.
 *
 * Solo se usa al restaurar (`validarRespaldo`): exportar guarda todo tal cual.
 */
import { MAX_SERIES, PESO_MAX_KG, PESO_MIN_KG, PESO_SERIE_MAX, REPS_MAX, numeroEstricto } from './entradaNumerica';
import { DISTANCIA_MAX_KM, DISTANCIA_MIN_KM, MINUTOS_CARDIO_MAX, esCardio } from './cardio';
import { GRAMOS_MACRO_MAX, KCAL_COMIDA_MAX } from './validacionComida';
import { MINUTOS_MAX } from './validacionEstudio';

const esObjeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const ausente = (v) => v === null || v === undefined || v === '';

/** Número crudo: un número finito, o un texto que `numeroEstricto` lee como número finito. NaN si no. */
const numeroCrudo = (v) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : NaN;
  if (typeof v === 'string') return numeroEstricto(v);
  return NaN;
};

/** ¿El valor (si está) es un número entre `min` y `max`? Con `entero`, además sin decimales. */
const enRango = (v, min, max, { entero = false } = {}) => {
  if (ausente(v)) return true;
  const n = numeroCrudo(v);
  if (!Number.isFinite(n) || n < min || n > max) return false;
  return !entero || Number.isInteger(n);
};

const serieEnRango = (s) =>
  esObjeto(s) && enRango(s.peso, 0, PESO_SERIE_MAX) && enRango(s.repeticiones, 0, REPS_MAX);

/** Entreno de fuerza (series, peso y reps) o cardio (minutos y distancia) dentro de los topes. */
export function entrenoEnRango(r) {
  if (!esObjeto(r)) return false;
  if (esCardio(r)) {
    if (!enRango(r.minutos, 1, MINUTOS_CARDIO_MAX, { entero: true })) return false;
    // Sin distancia (o 0, que la app guarda cuando no se escribió) es válido.
    if (ausente(r.distanciaKm) || numeroCrudo(r.distanciaKm) === 0) return true;
    return enRango(r.distanciaKm, DISTANCIA_MIN_KM, DISTANCIA_MAX_KM);
  }
  if (Array.isArray(r.seriesDetalle) && r.seriesDetalle.length > 0) {
    return r.seriesDetalle.length <= MAX_SERIES && r.seriesDetalle.every(serieEnRango);
  }
  // Registros antiguos sin `seriesDetalle`: peso, reps y número de series en los campos sueltos.
  // (Con `seriesDetalle`, `repeticiones` es la suma de las series y puede pasar de 200 con razón.)
  return (
    enRango(r.peso, 0, PESO_SERIE_MAX) && enRango(r.repeticiones, 0, REPS_MAX) && enRango(r.series, 0, MAX_SERIES)
  );
}

const MACROS = ['proteinas', 'carbohidratos', 'grasas'];

/** Comida con kcal en 0–10 000 y cada macro (suelto o en `macros`) en 0–1000 g. */
export function comidaEnRango(c) {
  if (!esObjeto(c)) return false;
  if (!enRango(c.calorias, 0, KCAL_COMIDA_MAX)) return false;
  const anidados = esObjeto(c.macros) ? c.macros : {};
  return MACROS.every((m) => enRango(c[m], 0, GRAMOS_MACRO_MAX) && enRango(anidados[m], 0, GRAMOS_MACRO_MAX));
}

/** Registro de Físico con el peso en 20–300 kg (los de Anotar peso). */
export const cambioFisicoEnRango = (r) => esObjeto(r) && enRango(r.pesoKg, PESO_MIN_KG, PESO_MAX_KG);

/** Sesión de estudio con minutos enteros en 1–720. */
export const sesionEstudioEnRango = (s) => esObjeto(s) && enRango(s.minutos, 1, MINUTOS_MAX, { entero: true });

/**
 * Quita de una lista los registros fuera de rango. Conserva el orden y devuelve la misma lista si no
 * quita nada (así el valor viaja sin re-serializar).
 * @param {(registro: any) => boolean} enRangoFn
 * @param {Array} lista
 * @returns {{ lista: Array, omitidos: number }}
 */
export function filtrarEnRango(enRangoFn, lista) {
  if (!Array.isArray(lista)) return { lista, omitidos: 0 };
  const filtrada = lista.filter((r) => enRangoFn(r));
  const omitidos = lista.length - filtrada.length;
  return { lista: omitidos > 0 ? filtrada : lista, omitidos };
}
