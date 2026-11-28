/**
 * Meta de peso opcional (Spec 081, RF-3).
 * Vive en el objeto de preferencias compartido con los sonidos, que ya viaja en el respaldo.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CLAVE_PREFERENCIAS, leerPreferencias } from './sonidos';
import { PESO_MAXIMO_VALIDO, PESO_MINIMO_VALIDO } from '../utils/evolucionPeso';

const normalizar = (kg) => (typeof kg === 'number' && Number.isFinite(kg) ? Math.round(kg * 10) / 10 : NaN);

export const esPesoObjetivoValido = (kg) => {
  const n = normalizar(kg);
  return Number.isFinite(n) && n >= PESO_MINIMO_VALIDO && n <= PESO_MAXIMO_VALIDO;
};

/** La meta guardada, o `null`. Nunca lanza. */
export const cargarPesoObjetivo = async () => {
  try {
    const preferencias = await leerPreferencias();
    const valor = preferencias.pesoObjetivoKg;
    return esPesoObjetivoValido(valor) ? normalizar(valor) : null;
  } catch {
    return null;
  }
};

/** Guarda (1 decimal) conservando el resto de preferencias; `null` la borra. Lanza si no es válida. */
export const guardarPesoObjetivo = async (kg) => {
  if (kg !== null && !esPesoObjetivoValido(kg)) {
    throw new Error('Meta de peso no válida.');
  }
  const preferencias = await leerPreferencias();
  const { pesoObjetivoKg: _anterior, ...resto } = preferencias;
  const valor = kg === null ? null : normalizar(kg);
  const siguiente = valor === null ? resto : { ...resto, pesoObjetivoKg: valor };
  await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify(siguiente));
  return valor;
};
