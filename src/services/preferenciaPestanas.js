/**
 * Spec 145: pestañas ocultas de la barra de abajo (Entrenos, Nutrición, Físico o Estudio; Inicio siempre se ve).
 * Vive en el objeto de preferencias (`pestanasOcultas`), que ya viaja en el respaldo.
 * Ocultar una pestaña no borra nada: sus datos siguen guardados.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CLAVE_PREFERENCIAS, encolarPreferencias, leerPreferencias } from './sonidos';

export const PESTANAS_OCULTABLES = Object.freeze(['tracker', 'nutricion', 'fisico', 'estudio']);

/** Ids válidos, sin repetidos y en el orden de la barra. Lo que no sea una lista → `[]`. */
export const sanearPestanasOcultas = (valor) => {
  if (!Array.isArray(valor)) return [];
  return PESTANAS_OCULTABLES.filter((id) => valor.includes(id));
};

const oyentes = new Set();
// Spec 145: lista elegida cuya escritura falló; se mantiene en esta sesión para toda la app.
let ocultasSesion = null;

const avisar = (ocultas) => oyentes.forEach((fn) => fn(ocultas));

/** Nunca lanza. */
export const cargarPestanasOcultas = async () => {
  if (ocultasSesion !== null) return ocultasSesion;
  try {
    const preferencias = await leerPreferencias();
    return sanearPestanasOcultas(preferencias.pestanasOcultas);
  } catch {
    return [];
  }
};

/**
 * Guarda conservando el resto de preferencias y avisa a los suscriptores (antes de escribir, optimista).
 * Lanza si falla la escritura; en ese caso la lista queda como lista de sesión.
 */
export const guardarPestanasOcultas = async (lista) => {
  const ocultas = sanearPestanasOcultas(lista);
  avisar(ocultas);
  try {
    await encolarPreferencias(async () => {
      const preferencias = await leerPreferencias();
      await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ ...preferencias, pestanasOcultas: ocultas }));
    });
    ocultasSesion = null;
  } catch (error) {
    ocultasSesion = ocultas;
    throw error;
  }
  return ocultas;
};

/** Olvida la lista de sesión, lee la guardada y avisa (tras restaurar un respaldo o borrar todo). */
export const recargarPestanas = async () => {
  ocultasSesion = null;
  const ocultas = await cargarPestanasOcultas();
  avisar(ocultas);
  return ocultas;
};

/** @returns {() => void} función para darse de baja */
export const suscribirPestanas = (fn) => {
  oyentes.add(fn);
  return () => {
    oyentes.delete(fn);
  };
};
