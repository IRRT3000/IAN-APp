/**
 * Resumen de la rutina terminada (Spec 139): la tarjeta «Rutina terminada» de Entrenos.
 * - Una sola clave (`@fitness_tracker_resumen_rutina_v1`) con `{ fecha, nombre, minutos, ejercicios, series, volumen, records }`
 *   (Spec 261: más `ids` opcional).
 * - Es del mismo día: Entrenos la borra al montar si la fecha no es hoy. «Borrar todo» la quita por el prefijo.
 * - No se respalda (`respaldo.js` es una lista cerrada y el resumen no vale al día siguiente).
 * - Ninguna función lanza; las escrituras se esperan (sin cola en segundo plano).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { esFechaValida } from '../utils/dateUtilsLocal';

export const CLAVE_RESUMEN_RUTINA = '@fitness_tracker_resumen_rutina_v1';

const esEnteroNoNegativo = (n) => Number.isInteger(n) && n >= 0;
const MAX_IDS = 50;
const sonIdsValidos = (ids) =>
  Array.isArray(ids) && ids.length <= MAX_IDS && ids.every((id) => typeof id === 'string' && id.length > 0);

/** Spec 139: copia válida del resumen guardado, o null. */
export function sanearResumenRutina(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  if (!esFechaValida(v.fecha)) return null;
  if (typeof v.nombre !== 'string') return null;
  if (v.minutos !== null && !esEnteroNoNegativo(v.minutos)) return null;
  if (!esEnteroNoNegativo(v.ejercicios) || !esEnteroNoNegativo(v.series)) return null;
  if (typeof v.volumen !== 'number' || !Number.isFinite(v.volumen) || v.volumen < 0) return null;
  if (!Array.isArray(v.records) || !v.records.every((r) => typeof r === 'string')) return null;
  return {
    fecha: v.fecha,
    nombre: v.nombre,
    minutos: v.minutos,
    ejercicios: v.ejercicios,
    series: v.series,
    volumen: v.volumen,
    records: [...v.records],
    // Spec 182: primera sesión de la persona (sin entrenos de días anteriores).
    ...(v.primera === true ? { primera: true } : {}),
    // Spec 278 (CA-6): primera vez con estos ejercicios (sin registros de días anteriores).
    ...(v.primeraRutina === true ? { primeraRutina: true } : {}),
    // Spec 261 (CA-4): ids de los registros de la rutina (opcional; si no son válidos, el resumen va sin ellos).
    ...(sonIdsValidos(v.ids) ? { ids: [...v.ids] } : {}),
  };
}

/** El resumen guardado, o null (ausente, dañado o ilegible). Nunca lanza. */
export async function leerResumenRutina() {
  try {
    const crudo = await AsyncStorage.getItem(CLAVE_RESUMEN_RUTINA);
    if (!crudo) return null;
    return sanearResumenRutina(JSON.parse(crudo));
  } catch {
    return null;
  }
}

/** Guarda `{ fecha, ...resumen }`. Devuelve la copia guardada, o null si no es válido o falla. Nunca lanza. */
export async function guardarResumenRutina(fecha, resumen) {
  const entrada = sanearResumenRutina({ ...(resumen ?? {}), fecha });
  if (!entrada) return null;
  try {
    await AsyncStorage.setItem(CLAVE_RESUMEN_RUTINA, JSON.stringify(entrada));
    return entrada;
  } catch (error) {
    console.error('Error al guardar el resumen de la rutina:', error);
    return null;
  }
}

/** Borra el resumen guardado. Nunca lanza. */
export async function borrarResumenRutina() {
  try {
    await AsyncStorage.removeItem(CLAVE_RESUMEN_RUTINA);
  } catch (error) {
    console.error('Error al borrar el resumen de la rutina:', error);
  }
}
