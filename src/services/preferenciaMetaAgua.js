/**
 * Meta diaria de agua (Spec 066, RF-1).
 * Vive en el objeto de preferencias compartido con los sonidos, que ya viaja en el respaldo.
 * Solo la usa la tarjeta «Agua», así que no hace falta avisar a suscriptores.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CLAVE_PREFERENCIAS, leerPreferencias } from './sonidos';
import { META_AGUA_POR_DEFECTO, METAS_AGUA_ML } from '../utils/metaAgua';
import { avisarCambioHabitos } from '../utils/avisoHabitos';

export { META_AGUA_POR_DEFECTO, METAS_AGUA_ML };

export const esMetaAguaValida = (ml) => METAS_AGUA_ML.includes(ml);

/**
 * La meta propia de agua, o `null` si es automática (Spec 073): se resuelve con `resolverMetaAgua`.
 * Nunca lanza: con un valor ausente, inválido o un fallo de lectura devuelve `null`.
 */
export const cargarMetaAgua = async () => {
  try {
    const preferencias = await leerPreferencias();
    const valor = preferencias.metaAguaMl;
    return esMetaAguaValida(valor) ? valor : null;
  } catch {
    return null;
  }
};

/**
 * Guarda conservando el resto de preferencias. `null` vuelve a la meta automática (Spec 073).
 * Lanza si la meta no es válida o si falla la escritura.
 */
export const guardarMetaAgua = async (ml) => {
  if (ml !== null && !esMetaAguaValida(ml)) {
    throw new Error('Meta de agua no válida.');
  }
  const preferencias = await leerPreferencias();
  const { metaAguaMl: _anterior, ...resto } = preferencias;
  const siguiente = ml === null ? resto : { ...resto, metaAguaMl: ml };
  await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify(siguiente));
  avisarCambioHabitos();
  return ml;
};
