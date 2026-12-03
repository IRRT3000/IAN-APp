/**
 * Caché de «Explicar mi progreso» (Spec 124, RF-5 y B3).
 * - Una clave por ejercicio, métrica y fecha del último punto (`claveExplicacionProgreso`): reabrir no vuelve a
 *   llamar a Gemini.
 * - Una sola llamada en curso por clave (un segundo toque reutiliza la promesa).
 * - Spec 103: si se borran los datos mientras tanto (`esGeneracionActual`), no se guarda ni se devuelve nada.
 * - Una respuesta que no cumple el esquema la rechaza `gemini.js` (lanza) y no se guarda.
 * - Poda: como mucho 30, las de `creadoEn` más reciente; al guardar y al final de `restaurarRespaldo`.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { explicarProgresoConGemini } from './gemini';
import {
  MAX_EXPLICACIONES_PROGRESO,
  PREFIJO_EXPLICACION_PROGRESO,
  claveExplicacionProgreso,
  construirContextoProgreso,
  esExplicacionProgresoValida,
  firmaPuntos,
} from '../utils/explicacionProgreso';
import { esGeneracionActual, obtenerGeneracionDatos } from '../utils/generacionDatos';

export { PREFIJO_EXPLICACION_PROGRESO, claveExplicacionProgreso };

const enCurso = new Map();
let cola = Promise.resolve();
/** Escrituras y podas en una sola cola (dos guardados seguidos no podan a la vez). */
const encolar = (tarea) => {
  const siguiente = cola.then(tarea, tarea);
  cola = siguiente.catch(() => {});
  return siguiente;
};

/**
 * Firma de los puntos tal como se envían (los mismos que filtra `construirContextoProgreso`), o null.
 */
export function firmaDeProgreso({ nombre, metrica, puntos }) {
  const contexto = construirContextoProgreso({ nombre, metrica, puntos });
  return contexto ? firmaPuntos(contexto.puntos) : null;
}

/**
 * Lo guardado para esa clave, o `null` (ausente, dañado o ilegible). Nunca lanza.
 * M2: con `firma` o `rango`, una entrada que no coincide (otras sesiones u otro rango) también da `null`.
 */
export async function leerExplicacionProgreso(nombre, metrica, fecha, { firma, rango } = {}) {
  const clave = claveExplicacionProgreso(nombre, metrica, fecha);
  if (!clave) return null;
  try {
    const crudo = await AsyncStorage.getItem(clave);
    if (!crudo) return null;
    const entrada = JSON.parse(crudo);
    if (!esExplicacionProgresoValida(entrada)) return null;
    if (firma !== undefined && entrada.firma !== firma) return null;
    if (rango !== undefined && entrada.rango !== rango) return null;
    return entrada;
  } catch {
    return null;
  }
}

const podarAhora = async (maximo) => {
  const claves = (await AsyncStorage.getAllKeys()).filter(
    (k) => typeof k === 'string' && k.startsWith(PREFIJO_EXPLICACION_PROGRESO)
  );
  if (claves.length <= maximo) return 0;
  const pares = await AsyncStorage.multiGet(claves);
  const fechas = pares.map(([k, v]) => {
    let creadoEn = 0;
    try {
      const entrada = JSON.parse(v);
      if (esExplicacionProgresoValida(entrada)) creadoEn = entrada.creadoEn;
    } catch {
      creadoEn = 0;
    }
    return { k, creadoEn };
  });
  // Primero las más recientes; con el mismo `creadoEn`, por clave (orden estable).
  fechas.sort((a, b) => b.creadoEn - a.creadoEn || (a.k < b.k ? -1 : a.k > b.k ? 1 : 0));
  const sobran = fechas.slice(maximo).map((f) => f.k);
  if (sobran.length > 0) await AsyncStorage.multiRemove(sobran);
  return sobran.length;
};

/**
 * Deja como mucho `maximo` explicaciones (las de `creadoEn` más reciente). Nunca lanza.
 * La llama también `restaurarRespaldo` al final, aunque falle alguna recarga de la pantalla.
 * @returns {Promise<number>} cuántas se quitaron
 */
export function podarExplicacionesProgreso(maximo = MAX_EXPLICACIONES_PROGRESO) {
  return encolar(async () => {
    try {
      return await podarAhora(maximo);
    } catch {
      return 0;
    }
  });
}

/**
 * Pide la explicación de los puntos visibles y la guarda. Lanza el error de Gemini (o de validación).
 * Devuelve `null` si los datos se borraron durante la llamada.
 * Guarda también la `firma` de los puntos y el `rango` (M2).
 * @param {{ nombre: string, metrica: string, puntos: Array, rango?: string, ultimaSesion?: object, pedir?: Function }} params
 * @returns {Promise<{ resumen: string, consejo: string, creadoEn: number, firma: string, rango?: string } | null>}
 */
export function explicarProgreso({ nombre, metrica, puntos, rango, ultimaSesion, pedir = explicarProgresoConGemini }) {
  const contexto = construirContextoProgreso({ nombre, metrica, puntos, ultimaSesion });
  const ultimaFecha = contexto ? contexto.puntos[contexto.puntos.length - 1].fecha : null;
  const clave = contexto ? claveExplicacionProgreso(nombre, metrica, ultimaFecha) : null;
  if (!contexto || !clave) return Promise.reject(new Error('No hay sesiones con peso para explicar.'));
  const firma = firmaPuntos(contexto.puntos);
  const llave = `${clave}|${firma}|${rango ?? ''}`;
  const existente = enCurso.get(llave);
  if (existente) return existente;
  const generacion = obtenerGeneracionDatos();
  const promesa = (async () => {
    const respuesta = await pedir(contexto);
    if (!esGeneracionActual(generacion)) return null;
    const entrada = {
      resumen: respuesta?.explicacion?.resumen,
      consejo: respuesta?.explicacion?.consejo,
      creadoEn: Date.now(),
      firma,
      ...(rango !== undefined ? { rango } : null),
    };
    if (!esExplicacionProgresoValida(entrada)) {
      throw new Error('Gemini devolvió una respuesta incompleta. Inténtalo de nuevo.');
    }
    const guardado = await encolar(async () => {
      if (!esGeneracionActual(generacion)) return false;
      await AsyncStorage.setItem(clave, JSON.stringify(entrada));
      try {
        await podarAhora(MAX_EXPLICACIONES_PROGRESO);
      } catch {
        // Si no se puede podar, se intenta en el siguiente guardado.
      }
      return true;
    });
    return guardado && esGeneracionActual(generacion) ? entrada : null;
  })().finally(() => {
    if (enCurso.get(llave) === promesa) enCurso.delete(llave);
  });
  enCurso.set(llave, promesa);
  return promesa;
}

/** Spec 103: tras «Borrar todo» se olvidan las llamadas en curso. */
export function olvidarExplicacionProgresoEnCurso() {
  enCurso.clear();
}
