/**
 * «Qué cuenta en tu día» (Spec 123, RF-1): áreas que cuentan en Inicio, el mapa y la meta.
 * Vive en el objeto de preferencias (`areasDelDia`), que ya viaja en el respaldo.
 * Desmarcar un área no borra sus datos: solo deja de contar.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CLAVE_PREFERENCIAS, encolarPreferencias, leerPreferencias } from './sonidos';
import { avisarCambioHabitos } from '../utils/avisoHabitos';
import { AREAS_DEL_DIA, ordenarAreas } from '../utils/waterGlassEngine';

export const TODAS_LAS_AREAS = Object.freeze(AREAS_DEL_DIA.map((a) => a.clave));
/** Atajo «Solo cuidar mi salud». */
export const AREAS_SALUD = Object.freeze(['comida', 'agua', 'animo', 'sueno']);

/**
 * Las áreas en el orden de `AREAS_DEL_DIA`, sin claves desconocidas ni repetidas.
 * Si falta, no es una lista o queda vacía, devuelve las seis: nunca una lista vacía.
 */
export const sanearAreas = (valor) => ordenarAreas(valor) || [...TODAS_LAS_AREAS];

const oyentes = new Set();
// Áreas elegidas cuya escritura falló: se mantienen en esta sesión para todas las vistas.
let areasSesion = null;

const avisar = (areas) => oyentes.forEach((fn) => fn(areas));

/** Nunca lanza. */
export const cargarAreas = async () => {
  if (areasSesion !== null) return areasSesion;
  const preferencias = await leerPreferencias();
  return sanearAreas(preferencias.areasDelDia);
};

/**
 * Guarda conservando el resto de preferencias, avisa a los suscriptores y al mapa (`avisarCambioHabitos`).
 * Lanza si la lista queda vacía o si falla la escritura (en ese caso las áreas quedan como áreas de sesión).
 */
export const guardarAreas = async (lista) => {
  const areas = ordenarAreas(lista);
  if (!areas) throw new Error('Deja al menos un área.');
  avisar(areas);
  try {
    await encolarPreferencias(async () => {
      const preferencias = await leerPreferencias();
      await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ ...preferencias, areasDelDia: areas }));
    });
    areasSesion = null;
  } catch (error) {
    areasSesion = areas;
    throw error;
  } finally {
    avisarCambioHabitos();
  }
  return areas;
};

export const AVISO_AREA_ENTRENO = 'Tus caminatas y ejercicios ya cuentan en tu día';

/**
 * Spec 134 (E3): al empezar un plan «Empiezo de cero», vuelve a marcar Entreno si estaba desmarcado (en el orden de
 * siempre). Devuelve true solo si lo marcó y se guardó; nunca lanza.
 */
export const asegurarAreaEntreno = async () => {
  try {
    const areas = await cargarAreas();
    if (areas.includes('entreno')) return false;
    await guardarAreas(sanearAreas([...areas, 'entreno']));
    return true;
  } catch (error) {
    console.error('No se pudo marcar Entreno en las áreas del día:', error);
    return false;
  }
};

/** Olvida las áreas de sesión, lee las guardadas y avisa (p. ej. tras restaurar un respaldo). */
export const recargarAreas = async () => {
  areasSesion = null;
  const areas = await cargarAreas();
  avisar(areas);
  return areas;
};

/** @returns {() => void} función para darse de baja */
export const suscribirAreas = (fn) => {
  oyentes.add(fn);
  return () => {
    oyentes.delete(fn);
  };
};
