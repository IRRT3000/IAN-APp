/**
 * Meta semanal de días entrenados (Spec 034, RF-2).
 * Vive en el objeto de preferencias compartido con los sonidos, que ya viaja en el respaldo.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CLAVE_PREFERENCIAS, leerPreferencias } from './sonidos';

import { META_POR_DEFECTO, METAS_VALIDAS, esMetaValida } from '../utils/motivacionEntrenos';

export { META_POR_DEFECTO, METAS_VALIDAS, esMetaValida };
const oyentes = new Set();
// Meta elegida cuya escritura falló: se mantiene en esta sesión para todas las vistas.
let metaSesion = null;

const avisar = (meta) => oyentes.forEach((fn) => fn(meta));

/** Nunca lanza: con un valor ausente o inválido devuelve 3. */
export const cargarMetaSemanal = async () => {
  if (metaSesion !== null) return metaSesion;
  const preferencias = await leerPreferencias();
  const valor = preferencias.metaSemanalEntrenos;
  return esMetaValida(valor) ? valor : META_POR_DEFECTO;
};

/**
 * Avisa a los suscriptores y guarda conservando el resto de preferencias.
 * Lanza si la meta no es válida o si falla la escritura (en ese caso la meta queda como meta de sesión).
 */
export const guardarMetaSemanal = async (meta) => {
  if (!esMetaValida(meta)) {
    throw new Error('Meta semanal no válida.');
  }
  avisar(meta);
  try {
    const preferencias = await leerPreferencias();
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ ...preferencias, metaSemanalEntrenos: meta }));
    metaSesion = null;
  } catch (error) {
    metaSesion = meta;
    throw error;
  }
  return meta;
};

/** Olvida la meta de sesión, lee la guardada y avisa (p. ej. tras restaurar un respaldo). */
export const recargarMetaSemanal = async () => {
  metaSesion = null;
  const meta = await cargarMetaSemanal();
  avisar(meta);
  return meta;
};

/** @returns {() => void} función para darse de baja */
export const suscribirMetaSemanal = (fn) => {
  oyentes.add(fn);
  return () => {
    oyentes.delete(fn);
  };
};
