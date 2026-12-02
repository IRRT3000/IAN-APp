/**
 * Preferencia «Tema» (Spec 252): 'sistema' (por defecto), 'oscuro' o 'claro'.
 * Vive en el objeto de preferencias compartido con los sonidos, que ya viaja en el respaldo.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CLAVE_PREFERENCIAS, leerPreferencias } from './sonidos';

export const TEMAS = ['sistema', 'oscuro', 'claro'];

const sanear = (valor) => (TEMAS.includes(valor) ? valor : 'sistema');

/** CA-2 y CA-3: el tema que se ve ('claro' u 'oscuro') según la preferencia y el sistema. */
export const resolverTema = (preferencia, esquemaSistema) => {
  const p = sanear(preferencia);
  if (p === 'sistema') return esquemaSistema === 'light' ? 'claro' : 'oscuro';
  return p;
};

/** Lee lo guardado. Nunca lanza: ante cualquier fallo, 'sistema'. */
export const leerPreferenciaTema = async () => {
  try {
    const preferencias = await leerPreferencias();
    return sanear(preferencias.tema);
  } catch {
    return 'sistema';
  }
};

/** Guarda conservando el resto de preferencias. Lanza si falla la escritura. */
export const guardarTema = async (valor) => {
  const tema = sanear(valor);
  const preferencias = await leerPreferencias();
  await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ ...preferencias, tema }));
  return tema;
};
