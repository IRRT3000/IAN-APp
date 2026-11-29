/**
 * Preferencia «Anotar esfuerzo (RPE)» (Spec 121, RF-5): apagada por defecto. Con ella encendida, la hoja de
 * opciones de la serie ofrece el RPE. Apagarla no borra los RPE guardados (se siguen viendo en el historial).
 * Vive en el objeto de preferencias compartido con los sonidos, que ya viaja en el respaldo.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CLAVE_PREFERENCIAS, leerPreferencias } from './sonidos';

/** Nunca lanza: sin valor, con uno no booleano o si falla la lectura, apagada. */
export const cargarAnotarRPE = async () => {
  try {
    const preferencias = await leerPreferencias();
    return preferencias.anotarRPE === true;
  } catch {
    return false;
  }
};

/** Guarda conservando el resto de preferencias. Lanza si falla la escritura. */
export const guardarAnotarRPE = async (activo) => {
  const preferencias = await leerPreferencias();
  const valor = activo === true;
  await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ ...preferencias, anotarRPE: valor }));
  return valor;
};
