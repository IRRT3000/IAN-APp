/**
 * Spec 115 (RF-5): la línea «Se envía a Google Gemini solo lo necesario…» sale una sola vez por apartado.
 * - La marca vive en las preferencias (`iaAvisoVisto`), escrita con lectura fresca y en una cola: no pisa
 *   `sonidos` ni las demás preferencias.
 * - Se reclama de forma síncrona: si dos botones del mismo apartado se montan a la vez, solo uno la muestra.
 * - Se marca como vista al mostrarse.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CLAVE_PREFERENCIAS, leerPreferencias } from './sonidos';
import { APARTADOS_IA, sanearAvisoIA } from '../utils/avisoPrivacidadIA';

const reclamados = new Set();
let cola = Promise.resolve();

const marcarVisto = (apartado) => {
  const tarea = cola.then(async () => {
    const preferencias = await leerPreferencias();
    const marca = { ...sanearAvisoIA(preferencias.iaAvisoVisto), [apartado]: true };
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ ...preferencias, iaAvisoVisto: marca }));
  });
  // Un fallo de escritura no rompe la cola: la nota ya se mostró y en esta sesión no vuelve.
  cola = tarea.catch(() => {});
  return cola;
};

/**
 * ¿Debe mostrarse ahora la nota de privacidad de `apartado`? Si devuelve true, ya quedó marcada como vista.
 * Nunca lanza.
 */
export async function reclamarAvisoPrivacidadIA(apartado) {
  if (!APARTADOS_IA.includes(apartado) || reclamados.has(apartado)) return false;
  reclamados.add(apartado);
  try {
    const preferencias = await leerPreferencias();
    if (sanearAvisoIA(preferencias.iaAvisoVisto)[apartado] === true) return false;
    await marcarVisto(apartado);
    return true;
  } catch {
    return false;
  }
}

/** Spec 103/115: tras «Borrar todo» (preferencias a cero) la nota vuelve a poder salir. */
export const olvidarAvisosPrivacidadIA = () => {
  reclamados.clear();
};

export const __reiniciarAvisoPrivacidadParaTests = () => {
  reclamados.clear();
  cola = Promise.resolve();
};
