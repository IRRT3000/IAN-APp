/**
 * Meta diaria de agua (Spec 066, RF-1).
 * Vive en el objeto de preferencias compartido con los sonidos, que ya viaja en el respaldo.
 * Solo la usa la tarjeta «Agua», así que no hace falta avisar a suscriptores.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CLAVE_PREFERENCIAS, leerPreferencias } from './sonidos';
import { META_AGUA_POR_DEFECTO, METAS_AGUA_ML } from '../utils/metaAgua';

export { META_AGUA_POR_DEFECTO, METAS_AGUA_ML };

export const esMetaAguaValida = (ml) => METAS_AGUA_ML.includes(ml);

/** Nunca lanza: con un valor ausente o inválido devuelve 2000. */
export const cargarMetaAgua = async () => {
  try {
    const preferencias = await leerPreferencias();
    const valor = preferencias.metaAguaMl;
    return esMetaAguaValida(valor) ? valor : META_AGUA_POR_DEFECTO;
  } catch {
    return META_AGUA_POR_DEFECTO;
  }
};

/** Guarda conservando el resto de preferencias. Lanza si la meta no es válida o si falla la escritura. */
export const guardarMetaAgua = async (ml) => {
  if (!esMetaAguaValida(ml)) {
    throw new Error('Meta de agua no válida.');
  }
  const preferencias = await leerPreferencias();
  await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ ...preferencias, metaAguaMl: ml }));
  return ml;
};
