/**
 * Preferencias de «Pantalla» (Spec 103): `tamanoTexto` y `quitarAnimaciones` en el objeto de
 * preferencias compartido con sonidos y vibraciones (viaja en el respaldo sin clave nueva).
 * El cambio se aplica en vivo primero; si la escritura falla, sigue aplicado en la sesión y no se
 * avisa (igual que los sonidos).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CLAVE_PREFERENCIAS, leerPreferencias } from './sonidos';
import {
  fijarQuitarAnimaciones,
  fijarTamanoTexto,
  obtenerEstadoPantalla,
  sanearTamanoTexto,
} from '../utils/estadoPantalla';

/** Lee lo guardado y lo aplica. Un valor desconocido es «normal» / apagado. Nunca lanza. */
export const cargarPreferenciasPantalla = async () => {
  let preferencias = {};
  try {
    preferencias = await leerPreferencias();
  } catch {
    preferencias = {};
  }
  fijarTamanoTexto(sanearTamanoTexto(preferencias.tamanoTexto));
  fijarQuitarAnimaciones(preferencias.quitarAnimaciones === true);
  return obtenerEstadoPantalla();
};

const escribir = async (cambios) => {
  try {
    const preferencias = await leerPreferencias();
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ ...preferencias, ...cambios }));
  } catch {
    // si no se puede guardar, la preferencia sigue aplicada en esta sesión
  }
};

export const guardarTamanoTexto = async (valor) => {
  const tamano = sanearTamanoTexto(valor);
  fijarTamanoTexto(tamano);
  await escribir({ tamanoTexto: tamano });
  return tamano;
};

export const guardarQuitarAnimaciones = async (valor) => {
  const activo = valor === true;
  fijarQuitarAnimaciones(activo);
  await escribir({ quitarAnimaciones: activo });
  return activo;
};
