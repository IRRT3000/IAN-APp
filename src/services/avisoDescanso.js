/**
 * Aviso de fin de descanso con la pantalla bloqueada (Spec 120, RF-4). Notificación local con id fijo.
 * - Solo en el teléfono, con la preferencia `avisoDescansoFondo` encendida (por defecto) y el permiso ya concedido:
 *   nunca pide permiso en mitad de un entreno.
 * - Una sola cola de promesas y un contador de versión: un `cancelar` (o un `programar` nuevo) que llega mientras
 *   otro `programar` espera hace que ese no programe, o que cancele lo que acaba de programar (B2).
 * - Ninguna función lanza.
 * - Spec 143: en la web con avisos del navegador, un `setTimeout` lanza «Descanso terminado» solo si la pestaña
 *   está oculta al terminar (si está visible, ya lo ve). Mismo contador de versión.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LogBox, Platform } from 'react-native';
import { CLAVE_PREFERENCIAS, leerPreferencias } from './sonidos';
import { AVISOS_EXPO_GO, CANAL_RECORDATORIOS, prepararCanal } from './canalNotificaciones';
import { avisosWebDisponibles, lanzarAvisoWeb, permisoWeb } from './notificacionesWeb';

export const ID_AVISO_DESCANSO = 'ixn-descanso';
export const MIN_SEGUNDOS_AVISO = 5;
export const TITULO_AVISO_DESCANSO = 'Descanso terminado';
export const CUERPO_AVISO_DESCANSO = 'Toca para seguir con tu serie.';

let modulo;
/** El módulo nativo, cargado solo cuando hace falta; null en la web o si no se puede cargar. */
const cargarNotificaciones = () => {
  if (Platform.OS === 'web') return null;
  if (modulo !== undefined) return modulo;
  try {
    LogBox.ignoreLogs(AVISOS_EXPO_GO);
    modulo = require('expo-notifications');
  } catch {
    modulo = null;
  }
  return modulo;
};

let cola = Promise.resolve();
let versionAviso = 0;
// Spec 143: temporizador del aviso en la web.
let temporizadorWeb = null;
const quitarWeb = () => {
  clearTimeout(temporizadorWeb);
  temporizadorWeb = null;
};
const enCola = (fn) => {
  const resultado = cola.then(fn);
  cola = resultado.catch(() => {});
  return resultado;
};

/** ¿Avisar al terminar el descanso? Por defecto, sí. Nunca lanza. */
export const cargarAvisoDescansoFondo = async () => {
  try {
    return (await leerPreferencias()).avisoDescansoFondo !== false;
  } catch {
    return true;
  }
};

/** Guarda conservando el resto de preferencias. Lanza si falla la escritura. Apagarlo cancela el aviso vivo. */
export const guardarAvisoDescansoFondo = async (activo) => {
  const valor = activo !== false;
  const preferencias = await leerPreferencias();
  await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ ...preferencias, avisoDescansoFondo: valor }));
  if (!valor) cancelarAvisoDescanso();
  return valor;
};

const quitar = async (N) => {
  try {
    await N.cancelScheduledNotificationAsync(ID_AVISO_DESCANSO);
  } catch {
    // sin acción
  }
  try {
    await N.dismissNotificationAsync?.(ID_AVISO_DESCANSO);
  } catch {
    // sin acción
  }
};

/** Spec 143: la versión web de `programarAvisoDescanso`. */
const programarWeb = (segundos) => {
  versionAviso += 1;
  const mia = versionAviso;
  quitarWeb();
  return enCola(async () => {
    const vigente = () => mia === versionAviso;
    try {
      const s = Math.floor(Number(segundos));
      if (!Number.isFinite(s) || s < MIN_SEGUNDOS_AVISO || !vigente()) return false;
      if (!(await cargarAvisoDescansoFondo()) || !vigente() || !permisoWeb()) return false;
      quitarWeb();
      temporizadorWeb = setTimeout(() => {
        temporizadorWeb = null;
        if (mia !== versionAviso) return;
        if (typeof document !== 'undefined' && document.visibilityState !== 'hidden') return;
        lanzarAvisoWeb(TITULO_AVISO_DESCANSO, { body: CUERPO_AVISO_DESCANSO, tag: ID_AVISO_DESCANSO });
      }, s * 1000);
      return true;
    } catch {
      return false;
    }
  });
};

/** Programa el aviso para dentro de `segundos` (sustituye al anterior). Devuelve si quedó programado. */
export const programarAvisoDescanso = (segundos) => {
  if (Platform.OS === 'web' && avisosWebDisponibles()) return programarWeb(segundos);
  if (Platform.OS === 'web') return Promise.resolve(false);
  versionAviso += 1;
  const mia = versionAviso;
  return enCola(async () => {
    const vigente = () => mia === versionAviso;
    try {
      const s = Math.floor(Number(segundos));
      if (!vigente()) return false;
      if (!Number.isFinite(s) || s < MIN_SEGUNDOS_AVISO) {
        // Revisión: un aviso anterior no debe quedar vivo con una cuenta demasiado corta.
        const N = cargarNotificaciones();
        if (N) await quitar(N);
        return false;
      }
      if (!(await cargarAvisoDescansoFondo()) || !vigente()) return false;
      const N = cargarNotificaciones();
      if (!N) return false;
      if ((await N.getPermissionsAsync())?.granted !== true || !vigente()) return false;
      await quitar(N);
      if (!vigente()) return false;
      await prepararCanal(N);
      if (!vigente()) return false;
      await N.scheduleNotificationAsync({
        identifier: ID_AVISO_DESCANSO,
        content: { title: TITULO_AVISO_DESCANSO, body: CUERPO_AVISO_DESCANSO, sound: true },
        trigger: {
          type: N.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: s,
          channelId: CANAL_RECORDATORIOS,
        },
      });
      // Si entretanto llegó un cancelar o un programar nuevo, lo recién programado no debe quedar vivo.
      if (!vigente()) {
        await quitar(N);
        return false;
      }
      return true;
    } catch {
      return false;
    }
  });
};

/** Cancela el aviso programado y quita el que ya se mostró. */
export const cancelarAvisoDescanso = () => {
  if (Platform.OS === 'web' && avisosWebDisponibles()) {
    versionAviso += 1;
    quitarWeb();
    return Promise.resolve();
  }
  if (Platform.OS === 'web') return Promise.resolve();
  versionAviso += 1;
  return enCola(async () => {
    const N = cargarNotificaciones();
    if (!N) return;
    await quitar(N);
  });
};

export const __reiniciarAvisoDescansoParaTests = () => {
  modulo = undefined;
  cola = Promise.resolve();
  versionAviso = 0;
  quitarWeb();
};
