/**
 * «Usar en mi próxima sesión» (Spec 273, CA-1): la sugerencia de «Mi próxima sesión» que Live Mode cargará.
 * - Una sola clave con un objeto por `nombreParaClave` → `{ basadaEn, tipo, modo, series, creadoEn }`.
 * - Cola propia de escrituras (dos toques seguidos no se pisan) y como mucho 20 ejercicios (quita los más antiguos).
 * - Spec 103: si se borran los datos mientras tanto (`esGeneracionActual`), no escribe.
 * - No viaja en el respaldo; «Borrar todo» la quita por el prefijo `@fitness_tracker_`.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { nombreParaClave } from '../utils/explicacionProgreso';
import { esPendienteValida } from '../utils/progresionSugerida';
import { esGeneracionActual, obtenerGeneracionDatos } from '../utils/generacionDatos';

export const STORAGE_KEY_PROGRESION_PENDIENTE = '@fitness_tracker_progresion_pendiente_v1';
export const MAX_PENDIENTES = 20;

let cola = Promise.resolve();
const encolar = (tarea) => {
  const siguiente = cola.then(tarea, tarea);
  cola = siguiente.catch(() => {});
  return siguiente;
};

/** Las sugerencias guardadas, sin las entradas mal formadas. `{}` si falta o está dañada. Nunca lanza. */
export async function cargarProgresionesPendientes() {
  try {
    const crudo = await AsyncStorage.getItem(STORAGE_KEY_PROGRESION_PENDIENTE);
    if (!crudo) return {};
    const datos = JSON.parse(crudo);
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) return {};
    return Object.fromEntries(
      Object.entries(datos).filter(([clave, entrada]) => clave.length > 0 && esPendienteValida(entrada))
    );
  } catch {
    return {};
  }
}

/** Escribe el mapa nuevo si la generación de datos sigue siendo la misma. Devuelve el mapa (o null si no escribió). */
const escribir = async (generacion, nuevo) => {
  if (!esGeneracionActual(generacion)) return null;
  await AsyncStorage.setItem(STORAGE_KEY_PROGRESION_PENDIENTE, JSON.stringify(nuevo));
  return nuevo;
};

/** Como mucho `MAX_PENDIENTES`: se quedan las de `creadoEn` más reciente. */
const podar = (mapa) => {
  const entradas = Object.entries(mapa);
  if (entradas.length <= MAX_PENDIENTES) return mapa;
  return Object.fromEntries(
    [...entradas]
      .sort(([ka, a], [kb, b]) => b.creadoEn - a.creadoEn || (ka < kb ? -1 : ka > kb ? 1 : 0))
      .slice(0, MAX_PENDIENTES)
  );
};

/**
 * Guarda la decisión de `decidirProgresion` para ese ejercicio. Lanza si la decisión no es válida («pocos datos»,
 * más de 20 series, pesos, repeticiones o segundos fuera de rango) o si falla la escritura.
 * Devuelve el mapa guardado (null si «Borrar todo» pasó entretanto y no se escribió).
 */
export function guardarProgresionPendiente(nombre, decision) {
  const generacion = obtenerGeneracionDatos();
  return encolar(async () => {
    const clave = nombreParaClave(nombre);
    const entrada = {
      basadaEn: decision?.basadaEn,
      tipo: decision?.tipo,
      modo: decision?.modo,
      series: [
        ...(Array.isArray(decision?.previas) ? decision.previas : []),
        ...(Array.isArray(decision?.series) ? decision.series : []),
      ].map((s) => ({ ...s })),
      creadoEn: Date.now(),
    };
    if (!clave || !esPendienteValida(entrada)) throw new Error('No se pudo guardar la sugerencia.');
    const actual = await cargarProgresionesPendientes();
    return escribir(generacion, podar({ ...actual, [clave]: entrada }));
  });
}

/** Quita la sugerencia de ese ejercicio. Lanza si falla la escritura. Devuelve el mapa guardado (o null). */
export function quitarProgresionPendiente(nombre) {
  const generacion = obtenerGeneracionDatos();
  return encolar(async () => {
    const clave = nombreParaClave(nombre);
    const actual = await cargarProgresionesPendientes();
    const nuevo = Object.fromEntries(Object.entries(actual).filter(([k]) => k !== clave));
    return escribir(generacion, nuevo);
  });
}
