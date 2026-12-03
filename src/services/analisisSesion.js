/**
 * «Analizar mi sesión» (Spec 115, RF-4): guardado por día y la llamada con su candado.
 * - Una clave por día con prefijo (`@fitness_tracker_analisis_sesion_<fecha>`); como mucho 60 días.
 * - Una sola llamada en curso por día (CA-4): un segundo toque reutiliza la misma promesa.
 * - Spec 103: si se borran los datos mientras tanto, no se guarda nada.
 * - Una respuesta que no cumple el esquema la rechaza `gemini.js` (lanza) y no se guarda.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { analizarSesionEntrenoConGemini } from './gemini';
import {
  MAX_DIAS_ANALISIS_SESION,
  PREFIJO_ANALISIS_SESION,
  construirContextoSesion,
  esAnalisisSesionValido,
  esFechaAnalisisValida,
} from '../utils/analisisSesion';
import { esGeneracionActual, obtenerGeneracionDatos } from '../utils/generacionDatos';

export { PREFIJO_ANALISIS_SESION };

const enCurso = new Map();

export const claveAnalisisSesion = (fecha) => `${PREFIJO_ANALISIS_SESION}${fecha}`;

/** Spec 103: tras «Borrar todo» se olvidan las llamadas en curso. */
export const olvidarAnalisisSesionEnCurso = () => {
  enCurso.clear();
};

export const __reiniciarAnalisisSesionParaTests = () => {
  enCurso.clear();
};

/** Análisis guardado de `fecha`, o `null` (ausente, dañado o ilegible). Nunca lanza. */
export async function leerAnalisisSesion(fecha) {
  if (!esFechaAnalisisValida(fecha)) return null;
  try {
    const crudo = await AsyncStorage.getItem(claveAnalisisSesion(fecha));
    if (!crudo) return null;
    const entrada = JSON.parse(crudo);
    return esAnalisisSesionValido(entrada) && entrada.fecha === fecha ? entrada : null;
  } catch {
    return null;
  }
}

/** Deja como mucho `MAX_DIAS_ANALISIS_SESION` días: borra los más antiguos. Nunca lanza. */
async function recortarAntiguos(claveRecienGuardada) {
  try {
    // La clave recién escrita nunca se borra, aunque sea de un día antiguo (se reanalizó un día pasado).
    const otras = (await AsyncStorage.getAllKeys())
      .filter((k) => typeof k === 'string' && k.startsWith(PREFIJO_ANALISIS_SESION) && k !== claveRecienGuardada)
      .sort();
    const sobran = otras.length + 1 - MAX_DIAS_ANALISIS_SESION;
    if (sobran > 0) await AsyncStorage.multiRemove(otras.slice(0, sobran));
  } catch {
    // Si no se puede recortar, se intenta en el siguiente guardado.
  }
}

export async function guardarAnalisisSesion(fecha, entrada) {
  const clave = claveAnalisisSesion(fecha);
  await AsyncStorage.setItem(clave, JSON.stringify(entrada));
  await recortarAntiguos(clave);
}

/**
 * Pide el análisis de la sesión de fuerza de `fecha` y lo guarda. Lanza el error de Gemini (mensaje para el usuario).
 * Devuelve `null` si los datos se borraron durante la llamada.
 * @param {{ fecha: string, registrosDelDia: Array, entrenamientos: Array, pedir?: Function }} params
 */
export function analizarSesionDelDia({ fecha, registrosDelDia, entrenamientos, pedir = analizarSesionEntrenoConGemini }) {
  const existente = enCurso.get(fecha);
  if (existente) return existente;
  const generacion = obtenerGeneracionDatos();
  const promesa = (async () => {
    const contexto = construirContextoSesion(registrosDelDia, entrenamientos, fecha);
    const { analisis, modeloUsado } = await pedir(contexto);
    if (!esGeneracionActual(generacion)) return null;
    const entrada = {
      fecha,
      analisis,
      creadoEn: Date.now(),
      firma: contexto.firma,
      firmaSeries: contexto.firmaSeries,
      modeloUsado: String(modeloUsado || ''),
    };
    if (!esAnalisisSesionValido(entrada)) throw new Error('Gemini devolvió una respuesta incompleta. Inténtalo de nuevo.');
    await guardarAnalisisSesion(fecha, entrada);
    return esGeneracionActual(generacion) ? entrada : null;
  })().finally(() => {
    if (enCurso.get(fecha) === promesa) enCurso.delete(fecha);
  });
  enCurso.set(fecha, promesa);
  return promesa;
}
