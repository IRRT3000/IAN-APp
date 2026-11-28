/**
 * Preferencia «Vibraciones» (Spec 075): apaga todos los hápticos de la app.
 * Vive en el objeto de preferencias compartido con los sonidos, que ya viaja en el respaldo.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CLAVE_PREFERENCIAS, leerPreferencias } from './sonidos';
import { fijarHapticosActivos, hapticosActivos } from '../utils/estadoHapticos';

const oyentes = new Set();

/** Lee la preferencia guardada (por defecto, activas) y la aplica. Nunca lanza. */
export const cargarHapticos = async () => {
  try {
    const preferencias = await leerPreferencias();
    fijarHapticosActivos(preferencias.hapticos !== false);
  } catch {
    fijarHapticosActivos(true);
  }
  oyentes.forEach((fn) => fn(hapticosActivos()));
  return hapticosActivos();
};

/** Guarda conservando el resto de preferencias. Lanza si falla la escritura (y deja el valor anterior). */
export const guardarHapticos = async (activos) => {
  const previo = hapticosActivos();
  fijarHapticosActivos(activos);
  oyentes.forEach((fn) => fn(hapticosActivos()));
  try {
    const preferencias = await leerPreferencias();
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ ...preferencias, hapticos: activos !== false }));
  } catch (error) {
    fijarHapticosActivos(previo);
    oyentes.forEach((fn) => fn(hapticosActivos()));
    throw error;
  }
  return hapticosActivos();
};

export const suscribirHapticos = (fn) => {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
};

export { hapticosActivos };
