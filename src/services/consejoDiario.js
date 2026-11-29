/**
 * Consejo diario con IA (Spec 079, RF-2 y RF-3): una llamada al día, guardada por fecha local.
 * - Sin clave → `null` (también aunque haya caché: quitar la clave desactiva el consejo).
 * - Llamadas simultáneas del mismo día comparten la promesa (se registra antes de cualquier await).
 * - Si falla, no se reintenta en esta sesión; nada se muestra ni se lanza.
 * - La clave nunca se guarda ni se escribe en logs.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { cargarApiKeyGemini } from './apiKeyStorage';
import { pedirConsejoDelDiaConGemini } from './gemini';
import { validarConsejo } from '../utils/consejoDiario';
import { esGeneracionActual, obtenerGeneracionDatos } from '../utils/generacionDatos';

export const STORAGE_KEY_CONSEJO_DIARIO = '@fitness_tracker_consejo_diario_v1';

const enCurso = new Map();
const fallidos = new Set();

export const __reiniciarConsejoParaTests = () => {
  enCurso.clear();
  fallidos.clear();
};

/** Spec 103: tras «Borrar todos los datos» se olvidan la promesa del día y los fallos de la sesión. */
export const olvidarConsejoEnCurso = () => {
  enCurso.clear();
  fallidos.clear();
};

/** Consejo guardado para `fecha`, o `null` (caché ausente, de otro día, corrupta o ilegible). */
export async function leerConsejoGuardado(fecha) {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_CONSEJO_DIARIO);
    if (!raw) return null;
    const guardado = JSON.parse(raw);
    if (guardado?.fecha !== fecha) return null;
    return validarConsejo(guardado.consejo);
  } catch {
    return null;
  }
}

async function guardarConsejo(fecha, consejo) {
  try {
    await AsyncStorage.setItem(
      STORAGE_KEY_CONSEJO_DIARIO,
      JSON.stringify({ fecha, consejo, creadoEn: Date.now() })
    );
  } catch {
    // Sin caché solo se pierde el ahorro de mañana; el consejo de hoy se muestra igual.
  }
}

async function resolver(fechaHoy, contexto, pedir) {
  // Spec 103: si se borran los datos mientras tanto, no se escribe ni se devuelve nada.
  const generacion = obtenerGeneracionDatos();
  let clave = null;
  try {
    clave = await cargarApiKeyGemini();
  } catch {
    clave = null;
  }
  if (!clave) return null;

  const guardado = await leerConsejoGuardado(fechaHoy);
  if (!esGeneracionActual(generacion)) return null;
  if (guardado) return guardado;

  if (fallidos.has(fechaHoy) || !contexto?.hayDatos) return null;

  let consejo = null;
  try {
    const respuesta = await pedir(contexto);
    consejo = validarConsejo(respuesta?.consejo);
  } catch {
    consejo = null;
  }
  if (!esGeneracionActual(generacion)) return null;
  if (!consejo) {
    // Sin console.warn: en Expo Go LogBox lo mostraría como aviso, y el fallo debe ser silencioso.
    fallidos.add(fechaHoy);
    return null;
  }
  await guardarConsejo(fechaHoy, consejo);
  return esGeneracionActual(generacion) ? consejo : null;
}

/**
 * @param {{ fechaHoy: string, contexto: Object, pedir?: Function }} params
 * @returns {Promise<{ titulo: string, consejo: string, area: string, accion: string } | null>} Nunca lanza.
 */
export function obtenerConsejoDelDia({ fechaHoy, contexto, pedir = pedirConsejoDelDiaConGemini }) {
  if (typeof fechaHoy !== 'string' || !fechaHoy) return Promise.resolve(null);
  const existente = enCurso.get(fechaHoy);
  if (existente) return existente;
  const promesa = resolver(fechaHoy, contexto, pedir)
    .catch(() => null)
    .finally(() => {
      // Tras `olvidarConsejoEnCurso` puede haber ya otra promesa del día: solo se quita la propia.
      if (enCurso.get(fechaHoy) === promesa) enCurso.delete(fechaHoy);
    });
  enCurso.set(fechaHoy, promesa);
  return promesa;
}
