/**
 * Meta semanal de días entrenados (Spec 034, RF-2).
 * Vive en el objeto de preferencias compartido con los sonidos, que ya viaja en el respaldo.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CLAVE_PREFERENCIAS, encolarPreferencias, leerPreferencias } from './sonidos';

import {
  CUENTAS_META,
  CUENTA_META_POR_DEFECTO,
  META_POR_DEFECTO,
  METAS_VALIDAS,
  esMetaValida,
  sanearCuentaMeta,
} from '../utils/motivacionEntrenos';

export { CUENTAS_META, CUENTA_META_POR_DEFECTO, META_POR_DEFECTO, METAS_VALIDAS, esMetaValida, sanearCuentaMeta };
const oyentes = new Set();
// Meta elegida cuya escritura falló: se mantiene en esta sesión para todas las vistas.
let metaSesion = null;

const avisar = (meta) => oyentes.forEach((fn) => fn(meta));

/** Nunca lanza: con un valor ausente o inválido devuelve 3. */
export const cargarMetaSemanal = async () => {
  if (metaSesion !== null) return metaSesion;
  const preferencias = await leerPreferencias();
  const valor = preferencias.metaSemanalEntrenos;
  return esMetaValida(valor) ? valor : META_POR_DEFECTO;
};

/**
 * Avisa a los suscriptores y guarda conservando el resto de preferencias.
 * Lanza si la meta no es válida o si falla la escritura (en ese caso la meta queda como meta de sesión).
 */
export const guardarMetaSemanal = async (meta) => {
  if (!esMetaValida(meta)) {
    throw new Error('Meta semanal no válida.');
  }
  avisar(meta);
  try {
    const preferencias = await leerPreferencias();
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ ...preferencias, metaSemanalEntrenos: meta }));
    metaSesion = null;
  } catch (error) {
    metaSesion = meta;
    throw error;
  }
  return meta;
};

/** Olvida la meta de sesión, lee la guardada y avisa (p. ej. tras restaurar un respaldo). */
export const recargarMetaSemanal = async () => {
  metaSesion = null;
  const meta = await cargarMetaSemanal();
  avisar(meta);
  return meta;
};

/** @returns {() => void} función para darse de baja */
export const suscribirMetaSemanal = (fn) => {
  oyentes.add(fn);
  return () => {
    oyentes.delete(fn);
  };
};

// Spec 123 (RF-4): qué cuenta la meta («entreno» por defecto, «estudio» o «cualquiera»). Misma clave de
// preferencias, con la cola común (`encolarPreferencias`) para no pisar otros guardados.
const oyentesCuenta = new Set();
let cuentaSesion = null;
const avisarCuenta = (cuenta) => oyentesCuenta.forEach((fn) => fn(cuenta));

/** Nunca lanza: con un valor ausente o inválido devuelve «entreno». */
export const cargarMetaCuenta = async () => {
  if (cuentaSesion !== null) return cuentaSesion;
  const preferencias = await leerPreferencias();
  return sanearCuentaMeta(preferencias.metaSemanalCuenta);
};

/** Lanza si la cuenta no es válida o si falla la escritura (entonces queda como cuenta de sesión). */
export const guardarMetaSemanalCuenta = async (cuenta) => {
  if (!CUENTAS_META.includes(cuenta)) throw new Error('Cuenta de la meta no válida.');
  avisarCuenta(cuenta);
  try {
    await encolarPreferencias(async () => {
      const preferencias = await leerPreferencias();
      await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ ...preferencias, metaSemanalCuenta: cuenta }));
    });
    cuentaSesion = null;
  } catch (error) {
    cuentaSesion = cuenta;
    throw error;
  }
  return cuenta;
};

/** Olvida la cuenta de sesión, lee la guardada y avisa (tras restaurar un respaldo). */
export const recargarMetaCuenta = async () => {
  cuentaSesion = null;
  const cuenta = await cargarMetaCuenta();
  avisarCuenta(cuenta);
  return cuenta;
};

/** @returns {() => void} */
export const suscribirMetaCuenta = (fn) => {
  oyentesCuenta.add(fn);
  return () => {
    oyentesCuenta.delete(fn);
  };
};
