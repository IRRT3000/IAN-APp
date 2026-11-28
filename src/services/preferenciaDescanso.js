/**
 * Duración preferida del descanso entre series (Spec 031, RF-5).
 * Vive en el objeto de preferencias compartido con los sonidos, que ya viaja en el respaldo.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CLAVE_PREFERENCIAS, leerPreferencias } from './sonidos';

export const DURACIONES_DESCANSO = [0, 60, 90, 120, 180];
export const DESCANSO_POR_DEFECTO = 90;

const esValida = (segundos) => DURACIONES_DESCANSO.includes(segundos);

/** Nunca lanza: con un valor ausente o inválido devuelve 90. */
export const cargarDescansoSegundos = async () => {
  const preferencias = await leerPreferencias();
  const valor = preferencias.descansoSegundos;
  return esValida(valor) ? valor : DESCANSO_POR_DEFECTO;
};

/** Guarda conservando el resto de preferencias. Lanza si el valor no es válido o falla la escritura. */
export const guardarDescansoSegundos = async (segundos) => {
  if (!esValida(segundos)) {
    throw new Error('Duración de descanso no válida.');
  }
  const preferencias = await leerPreferencias();
  await AsyncStorage.setItem(
    CLAVE_PREFERENCIAS,
    JSON.stringify({ ...preferencias, descansoSegundos: segundos })
  );
  return segundos;
};
