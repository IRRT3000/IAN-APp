/**
 * Qué muestra la cifra de kcal de Nutrición, «comidas» (por defecto desde la Spec 328) o «quedan».
 * Vive en el objeto de preferencias compartido (viaja en el respaldo) y se escribe con la cola común.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CLAVE_PREFERENCIAS, encolarPreferencias, leerPreferencias } from './sonidos';

export const VISTAS_KCAL = ['quedan', 'comidas'];
export const VISTA_KCAL_POR_DEFECTO = 'comidas';

/** Nunca lanza: con un valor ausente o inválido devuelve «comidas». */
export const cargarVistaKcal = async () => {
  const preferencias = await leerPreferencias();
  return VISTAS_KCAL.includes(preferencias.nutricionVistaKcal) ? preferencias.nutricionVistaKcal : VISTA_KCAL_POR_DEFECTO;
};

/** Lanza si la vista no es válida o si falla la escritura. Conserva el resto de preferencias. */
export const guardarVistaKcal = async (vista) => {
  if (!VISTAS_KCAL.includes(vista)) throw new Error('Vista de kcal no válida.');
  await encolarPreferencias(async () => {
    const preferencias = await leerPreferencias();
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ ...preferencias, nutricionVistaKcal: vista }));
  });
  return vista;
};
