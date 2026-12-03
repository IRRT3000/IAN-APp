/**
 * Caché del porqué de «Mi próxima sesión» redactado con IA (Spec 272, CA-6, CA-7 y CA-10).
 * - Una clave por ejercicio y fecha de la última sesión (`claveProgresionIA`) con la `firma` de la decisión y de las
 *   sesiones enviadas: reabrir el progreso no vuelve a llamar a Gemini.
 * - Una sola llamada en curso por clave y firma (un segundo toque reutiliza la promesa).
 * - Si se borran los datos mientras tanto (`esGeneracionActual`), no se guarda ni se devuelve nada.
 * - Poda: como mucho 30, las de `creadoEn` más reciente, al guardar. No viaja en el respaldo.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { redactarProgresionConGemini } from './gemini';
import {
  MAX_PROGRESIONES_IA,
  PREFIJO_PROGRESION_IA,
  claveProgresionIA,
  construirContextoProgresion,
  esProgresionIAValida,
  firmaProgresionIA,
} from '../utils/progresionIA';
import { esGeneracionActual, obtenerGeneracionDatos } from '../utils/generacionDatos';

const enCurso = new Map();
let cola = Promise.resolve();
/** Escrituras y podas en una sola cola (dos guardados seguidos no podan a la vez). */
const encolar = (tarea) => {
  const siguiente = cola.then(tarea, tarea);
  cola = siguiente.catch(() => {});
  return siguiente;
};

/** Lo guardado para esa clave y esa firma, o `null` (ausente, dañado, ilegible u otra firma). Nunca lanza. */
export async function leerProgresionIA(nombre, fecha, firma) {
  const clave = claveProgresionIA(nombre, fecha);
  if (!clave) return null;
  try {
    const crudo = await AsyncStorage.getItem(clave);
    if (!crudo) return null;
    const entrada = JSON.parse(crudo);
    if (!esProgresionIAValida(entrada) || entrada.firma !== firma) return null;
    return entrada;
  } catch {
    return null;
  }
}

const podarAhora = async (maximo) => {
  const claves = (await AsyncStorage.getAllKeys()).filter(
    (k) => typeof k === 'string' && k.startsWith(PREFIJO_PROGRESION_IA)
  );
  if (claves.length <= maximo) return;
  const pares = await AsyncStorage.multiGet(claves);
  const fechas = pares.map(([k, v]) => {
    let creadoEn = 0;
    try {
      const entrada = JSON.parse(v);
      if (esProgresionIAValida(entrada)) creadoEn = entrada.creadoEn;
    } catch {
      creadoEn = 0;
    }
    return { k, creadoEn };
  });
  fechas.sort((a, b) => b.creadoEn - a.creadoEn || (a.k < b.k ? -1 : a.k > b.k ? 1 : 0));
  const sobran = fechas.slice(maximo).map((f) => f.k);
  if (sobran.length > 0) await AsyncStorage.multiRemove(sobran);
};

/**
 * Pide el porqué de la decisión y lo guarda. Lanza el error de Gemini (o de validación).
 * Devuelve `null` si los datos se borraron durante la llamada.
 * @param {{ nombre: string, decision: object, sesiones: Array, perfil?: object, pedir?: Function }} params
 * @returns {Promise<{ porque: string, firma: string, creadoEn: number } | null>}
 */
export function redactarProgresion({ nombre, decision, sesiones, perfil, pedir = redactarProgresionConGemini }) {
  const contexto = construirContextoProgresion({ nombre, decision, sesiones, perfil });
  const fecha = contexto ? contexto.sesiones[contexto.sesiones.length - 1].fecha : null;
  const clave = contexto ? claveProgresionIA(nombre, fecha) : null;
  if (!contexto || !clave) return Promise.reject(new Error('No hay una sugerencia que explicar.'));
  const firma = firmaProgresionIA(contexto);
  const llave = `${clave}|${firma}`;
  const existente = enCurso.get(llave);
  if (existente) return existente;
  const generacion = obtenerGeneracionDatos();
  const promesa = (async () => {
    const respuesta = await pedir(contexto);
    if (!esGeneracionActual(generacion)) return null;
    const entrada = { porque: respuesta?.progresion?.porque, firma, creadoEn: Date.now() };
    if (!esProgresionIAValida(entrada)) {
      throw new Error('Gemini devolvió una respuesta incompleta. Inténtalo de nuevo.');
    }
    const guardado = await encolar(async () => {
      if (!esGeneracionActual(generacion)) return false;
      await AsyncStorage.setItem(clave, JSON.stringify(entrada));
      try {
        await podarAhora(MAX_PROGRESIONES_IA);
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

/** Tras «Borrar todo» se olvidan las llamadas en curso. */
export function olvidarProgresionIAEnCurso() {
  enCurso.clear();
}
