/**
 * Recordatorio diario local con expo-notifications (Spec 087). Sin servidor.
 * La preferencia `recordatorioDiario: { activo, hora }` vive en las preferencias compartidas (viajan en el respaldo).
 * Todas las operaciones van por una sola cola para que apagar nunca deje avisos programados.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LogBox, Platform } from 'react-native';
import { CLAVE_PREFERENCIAS, leerPreferencias } from './sonidos';
import { NOMBRE_APP } from '../utils/tarjetaCompartir';
import { PREFIJO_ID, horaValida, planRecordatorios } from '../utils/recordatorios';

export const CANAL_RECORDATORIOS = 'recordatorios';

// Avisos de consola que expo-notifications emite al cargarse en Expo Go (los locales sí funcionan).
const AVISOS_EXPO_GO = [
  '`expo-notifications` functionality is not fully supported in Expo Go',
  '[expo-notifications] Push notifications (remote notifications) are unavailable in Expo Go',
  '[expo-notifications] Error reading persisted server registration info',
  '[expo-notifications] Error encountered while fetching auto-registration state',
];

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
/** Ejecuta `fn` después de la anterior; un fallo no rompe la cola. */
const enCola = (fn) => {
  const resultado = cola.then(fn);
  cola = resultado.catch(() => {});
  return resultado;
};

const sanear = (valor) => {
  const v = valor && typeof valor === 'object' ? valor : {};
  return { activo: v.activo === true, hora: horaValida(v.hora) };
};

const leerRecordatorio = async () => sanear((await leerPreferencias()).recordatorioDiario);

const escribirRecordatorio = async (cambios) => {
  const preferencias = await leerPreferencias();
  const siguiente = sanear({ ...sanear(preferencias.recordatorioDiario), ...cambios });
  await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ ...preferencias, recordatorioDiario: siguiente }));
  return siguiente;
};

const prepararCanal = async (N) => {
  if (Platform.OS !== 'android') return;
  await N.setNotificationChannelAsync(CANAL_RECORDATORIOS, {
    name: 'Recordatorios',
    importance: N.AndroidImportance.DEFAULT,
  });
};

const tienePermiso = async (N) => (await N.getPermissionsAsync())?.granted === true;

/** Cancela los avisos de IXN cuyo id no esté en `conservar`. */
const cancelarSobrantes = async (N, conservar = new Set()) => {
  const programados = await N.getAllScheduledNotificationsAsync();
  const ids = (Array.isArray(programados) ? programados : [])
    .map((p) => p?.identifier)
    .filter((id) => typeof id === 'string' && id.startsWith(PREFIJO_ID) && !conservar.has(id));
  await Promise.all(ids.map((id) => N.cancelScheduledNotificationAsync(id)));
};

/** Preferencia saneada. Nunca lanza. */
export const cargarRecordatorio = async () => {
  try {
    return await leerRecordatorio();
  } catch {
    return { activo: false, hora: null };
  }
};

/** ¿El sistema permite avisos? false en la web o si no se puede saber. */
export const permisoConcedido = async () => {
  const N = cargarNotificaciones();
  if (!N) return false;
  try {
    return await tienePermiso(N);
  } catch {
    return false;
  }
};

/**
 * Reprograma los avisos. `obtenerDatos` devuelve `{ hoy, ahora, hora, hayActividadHoy }` en el momento de
 * ejecutarse (datos frescos aunque espere en la cola). Nunca pide permiso ni lanza.
 */
export const reprogramarRecordatorios = (obtenerDatos) =>
  enCola(async () => {
    if (Platform.OS === 'web') return false;
    try {
      const pref = await leerRecordatorio();
      // Apagado y sin el módulo cargado en esta sesión: no hay nada que cancelar que dependa de cargarlo ahora
      // (al apagar ya se cancelaron), así que no se carga (RF-5).
      if (!pref.activo && modulo === undefined) return false;
      const N = cargarNotificaciones();
      if (!N) return false;
      if (!pref.activo) {
        await cancelarSobrantes(N);
        return false;
      }
      if (!(await tienePermiso(N))) return false;
      const datos = await obtenerDatos(pref);
      // Se relee justo antes de programar: si se apagó mientras tanto, no se programa nada.
      if (!(await leerRecordatorio()).activo) {
        await cancelarSobrantes(N);
        return false;
      }
      await prepararCanal(N);
      const plan = planRecordatorios(datos);
      for (const aviso of plan) {
        await N.scheduleNotificationAsync({
          identifier: aviso.id,
          content: { title: NOMBRE_APP, body: aviso.cuerpo },
          trigger: {
            type: N.SchedulableTriggerInputTypes.DATE,
            date: aviso.fechaHora,
            channelId: CANAL_RECORDATORIOS,
          },
        });
      }
      await cancelarSobrantes(N, new Set(plan.map((a) => a.id)));
      return true;
    } catch {
      return false;
    }
  });

/** Pide permiso (con el canal creado antes, para Android 13) y, si se concede, activa. Devuelve si quedó activo. */
export const activarRecordatorio = () =>
  enCola(async () => {
    const N = cargarNotificaciones();
    if (!N) return false;
    try {
      await prepararCanal(N);
      let concedido = await tienePermiso(N);
      if (!concedido) concedido = (await N.requestPermissionsAsync())?.granted === true;
      if (!concedido) return false;
      await escribirRecordatorio({ activo: true });
      return true;
    } catch {
      return false;
    }
  });

/** Apaga y cancela los avisos de IXN. */
export const desactivarRecordatorio = () =>
  enCola(async () => {
    try {
      await escribirRecordatorio({ activo: false });
    } catch {
      // se intenta cancelar igualmente
    }
    const N = cargarNotificaciones();
    if (!N) return;
    try {
      await cancelarSobrantes(N);
    } catch {
      // sin acción
    }
  });

/** Fija la hora (6–23) o `null` para la automática. Devuelve la preferencia guardada. */
export const cambiarHoraRecordatorio = (hora) =>
  enCola(async () => {
    try {
      return await escribirRecordatorio({ hora: hora === null ? null : horaValida(hora) });
    } catch {
      return leerRecordatorio().catch(() => ({ activo: false, hora: null }));
    }
  });

export const __reiniciarRecordatoriosParaTests = () => {
  modulo = undefined;
  cola = Promise.resolve();
};
