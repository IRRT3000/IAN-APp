/**
 * Spec 142: detecta a quien entrena sin pesas (solo camina o hace ejercicios con su cuerpo). Lógica pura.
 */
import { esFechaValida } from './dateUtilsLocal';
import { sumarDias } from './tendenciaPeso';
import { seriesCompletasDeRegistro } from './progresoEjercicio';

export const DIAS_VENTANA_SIN_PESAS = 28;

/**
 * Spec 142: una serie lleva pesas si no es asistida y su peso es mayor que 0. Cuentan también los calentamientos
 * y las planchas con lastre en segundos (quien los hace sí usa pesas); la asistida resta peso, no lo suma.
 */
const serieConPeso = (s) => s?.asistida !== true && Number(s?.peso) > 0;

/**
 * Spec 142: true si en `[hoy − (dias − 1), hoy]` hay al menos un registro de Entrenos (fuerza o cardio) y ninguna
 * serie con peso. Se ignoran los registros con fecha inválida o futura. Las fechas se comparan como texto local
 * `YYYY-MM-DD`.
 */
export function entrenaSinPesas(entrenamientos, hoy, dias = DIAS_VENTANA_SIN_PESAS) {
  if (!Array.isArray(entrenamientos) || !esFechaValida(hoy)) return false;
  const desde = sumarDias(hoy, -(Math.max(1, dias) - 1));
  let hayRegistro = false;
  for (const r of entrenamientos) {
    const fecha = r?.fecha;
    if (!esFechaValida(fecha) || fecha < desde || fecha > hoy) continue;
    hayRegistro = true;
    if (seriesCompletasDeRegistro(r).some(serieConPeso)) return false;
  }
  return hayRegistro;
}

/** Spec 142 (revisión): ¿alguno de estos registros (los del día elegido) tiene una serie con peso? */
export const registrosConPeso = (registros) =>
  Array.isArray(registros) && registros.some((r) => seriesCompletasDeRegistro(r).some(serieConPeso));
