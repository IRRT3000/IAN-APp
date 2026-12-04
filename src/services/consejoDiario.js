/**
 * Consejo diario con IA (Spec 079, RF-2 y RF-3): una llamada por franja del día (Spec 254), guardada por fecha local y franja.
 * - Sin clave → `null` (también aunque haya caché: quitar la clave desactiva el consejo).
 * - Llamadas simultáneas del mismo día comparten la promesa (se registra antes de cualquier await).
 * - Si falla, no se reintenta en esta sesión; nada se muestra ni se lanza.
 * - La clave nunca se guarda ni se escribe en logs.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { cargarApiKeyGemini } from './apiKeyStorage';
import { pedirConsejoDelDiaConGemini } from './gemini';
import { AREAS_CONSEJO, franjaDelDia, validarConsejo } from '../utils/consejoDiario';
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

/** Spec 254 (CA-5): como mucho 5 consejos recientes, el más nuevo primero. */
const MAX_RECIENTES = 5;
/** Spec 313 (CA-1): el consejo guardado se renueva hasta 3 veces por franja si cambian los hitos. */
const MAX_RENOVACIONES_FRANJA = 3;

async function leerCache() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_CONSEJO_DIARIO);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const sanearRecientes = (lista) =>
  (Array.isArray(lista) ? lista : [])
    .filter(
      (r) =>
        r &&
        typeof r.fecha === 'string' &&
        AREAS_CONSEJO.includes(r.area) &&
        typeof r.titulo === 'string' &&
        r.titulo.trim() !== ''
    )
    .slice(0, MAX_RECIENTES)
    .map(({ fecha, area, titulo }) => ({ fecha, area, titulo }));

/**
 * Consejo guardado para `fecha` y `franja` (Spec 254, CA-1), o `null` (caché ausente, de otro día u otra
 * franja, antigua sin franja, corrupta o ilegible).
 */
export async function leerConsejoGuardado(fecha, franja) {
  const guardado = await leerCache();
  if (!guardado || guardado.fecha !== fecha || guardado.franja !== franja) return null;
  return validarConsejo(guardado.consejo);
}

/** Spec 254 (CA-5): consejos recientes guardados (`[]` con la caché antigua o dañada). */
export async function leerRecientes() {
  const guardado = await leerCache();
  return sanearRecientes(guardado?.recientes);
}

async function guardarConsejo(fecha, franja, consejo, firma, renovaciones) {
  try {
    const recientes = sanearRecientes([
      { fecha, area: consejo.area, titulo: consejo.titulo },
      ...(await leerRecientes()),
    ]);
    await AsyncStorage.setItem(
      STORAGE_KEY_CONSEJO_DIARIO,
      JSON.stringify({ fecha, franja, consejo, firma, renovaciones, creadoEn: Date.now(), recientes })
    );
  } catch {
    // Sin caché solo se pierde el ahorro de mañana; el consejo de hoy se muestra igual.
  }
}

async function resolver(fechaHoy, franja, contexto, pedir) {
  // Spec 103: si se borran los datos mientras tanto, no se escribe ni se devuelve nada.
  const generacion = obtenerGeneracionDatos();
  let clave = null;
  try {
    clave = await cargarApiKeyGemini();
  } catch {
    clave = null;
  }
  if (!clave) return null;

  const guardado = await leerCache();
  if (!esGeneracionActual(generacion)) return null;
  // Spec 263 (CA-2): con otros hitos del día el consejo guardado es viejo y se renueva.
  // Spec 313 (CA-1): hasta MAX_RENOVACIONES_FRANJA veces por franja; agotadas, se queda el guardado (Spec 281).
  let renovaciones = 0;
  const consejoGuardado =
    guardado && guardado.fecha === fechaHoy && guardado.franja === franja ? validarConsejo(guardado.consejo) : null;
  if (consejoGuardado) {
    if (contexto?.firmaHitos && guardado.firma === contexto.firmaHitos) return consejoGuardado;
    if ((guardado.renovaciones || 0) >= MAX_RENOVACIONES_FRANJA) return consejoGuardado;
    renovaciones = (guardado.renovaciones || 0) + 1;
  }

  const claveFranja = `${fechaHoy}|${franja}`;
  if (fallidos.has(claveFranja) || !contexto?.hayDatos) return null;

  let consejo = null;
  let sinRed = false;
  try {
    // Spec 254 (CA-5): la IA recibe los consejos recientes para no repetir tema.
    const respuesta = await pedir({ ...contexto, recientes: await leerRecientes() });
    consejo = validarConsejo(respuesta?.consejo);
  } catch (error) {
    consejo = null;
    sinRed = error?.status === 'RED';
  }
  if (!esGeneracionActual(generacion)) return null;
  // Spec 263 (CA-10): sin red no se marca la franja como fallida; la siguiente visita lo vuelve a intentar.
  if (sinRed) return { sinConexion: true };
  if (!consejo) {
    // Sin console.warn: en Expo Go LogBox lo mostraría como aviso, y el fallo debe ser silencioso.
    fallidos.add(claveFranja);
    return null;
  }
  await guardarConsejo(fechaHoy, franja, consejo, contexto.firmaHitos, renovaciones);
  return esGeneracionActual(generacion) ? consejo : null;
}

/**
 * Spec 254 (CA-2): un consejo por fecha y franja; sin `franja`, la de la hora actual.
 * @param {{ fechaHoy: string, franja?: string, contexto: Object, pedir?: Function }} params
 * @returns {Promise<{ titulo: string, consejo: string, area: string, accion: string } | { sinConexion: true } | null>}
 *   Nunca lanza. `{ sinConexion: true }` si falló la red (Spec 263, CA-10).
 */
export function obtenerConsejoDelDia({
  fechaHoy,
  franja = franjaDelDia(new Date().getHours()),
  contexto,
  pedir = pedirConsejoDelDiaConGemini,
}) {
  if (typeof fechaHoy !== 'string' || !fechaHoy) return Promise.resolve(null);
  // Spec 263 (CA-2): con otros hitos no se comparte la promesa vieja.
  const clave = `${fechaHoy}|${franja}|${contexto?.firmaHitos ?? ''}`;
  const existente = enCurso.get(clave);
  if (existente) return existente;
  const promesa = resolver(fechaHoy, franja, contexto, pedir)
    .catch(() => null)
    .finally(() => {
      // Tras `olvidarConsejoEnCurso` puede haber ya otra promesa del día: solo se quita la propia.
      if (enCurso.get(clave) === promesa) enCurso.delete(clave);
    });
  enCurso.set(clave, promesa);
  return promesa;
}
