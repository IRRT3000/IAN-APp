/**
 * Recordatorio diario local con expo-notifications (Spec 087) y recordatorios por hábito (Spec 118). Sin servidor.
 * La preferencia `recordatorioDiario: { activo, hora }` vive en las preferencias compartidas (viajan en el respaldo);
 * la de los hábitos, en `CLAVE_RECORDATORIOS_HABITO` (también viaja). Los dos planes son independientes y se
 * programan en un solo paso, con un tope total de `LIMITE_AVISOS`.
 * Todas las operaciones van por una sola cola para que apagar nunca deje avisos programados.
 * Spec 143: en la web con avisos del navegador, el mismo plan se programa con `notificacionesWeb` (solo con la
 * pestaña abierta); sin ellos, la web sigue sin avisos.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LogBox, Platform } from 'react-native';
import { CLAVE_PREFERENCIAS, leerPreferencias } from './sonidos';
import { NOMBRE_APP } from '../utils/tarjetaCompartir';
import { AVISOS_EXPO_GO, CANAL_RECORDATORIOS, prepararCanal } from './canalNotificaciones';
import { PREFIJO_ID, horaValida, planRecordatorios } from '../utils/recordatorios';
import {
  LIMITE_AVISOS,
  PREFIJO_ID_HABITO,
  configHabitosPorDefecto,
  hayHabitoActivo,
  planHabitos,
  recortarAlLimite,
  sanearConfigHabitos,
} from '../utils/recordatoriosHabito';
import { avisosWebDisponibles, cancelarWeb, pedirPermisoWeb, permisoWeb, programarWeb } from './notificacionesWeb';

export const CLAVE_RECORDATORIOS_HABITO = '@fitness_tracker_recordatorios_habito_v1';

// Spec 120 (M6): el canal vive en `canalNotificaciones` (lo comparte el aviso de descanso); se reexporta.
export { CANAL_RECORDATORIOS };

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

const leerHabitos = async () => {
  const valor = await AsyncStorage.getItem(CLAVE_RECORDATORIOS_HABITO);
  if (valor === null || valor === undefined) return configHabitosPorDefecto();
  try {
    return sanearConfigHabitos(JSON.parse(valor));
  } catch {
    return configHabitosPorDefecto();
  }
};

// Spec 143: ¿estamos en la web con avisos del navegador?
const esWebConAvisos = () => Platform.OS === 'web' && avisosWebDisponibles();

const tienePermiso = async (N) => (await N.getPermissionsAsync())?.granted === true;

const PREFIJOS_IXN = [PREFIJO_ID, PREFIJO_ID_HABITO];

/** Cancela los avisos de IXN (con alguno de `prefijos`) cuyo id no esté en `conservar`. */
const cancelarSobrantes = async (N, conservar = new Set(), prefijos = PREFIJOS_IXN) => {
  const programados = await N.getAllScheduledNotificationsAsync();
  const ids = (Array.isArray(programados) ? programados : [])
    .map((p) => p?.identifier)
    .filter((id) => typeof id === 'string' && prefijos.some((pre) => id.startsWith(pre)) && !conservar.has(id));
  await Promise.all(ids.map((id) => N.cancelScheduledNotificationAsync(id)));
};

/** Permiso con el canal creado antes (Android 13 no muestra el diálogo sin canal). Lanza si el módulo falla. */
const pedirPermiso = async (N) => {
  await prepararCanal(N);
  if (await tienePermiso(N)) return true;
  return (await N.requestPermissionsAsync())?.granted === true;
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
  if (esWebConAvisos()) return permisoWeb();
  const N = cargarNotificaciones();
  if (!N) return false;
  try {
    return await tienePermiso(N);
  } catch {
    return false;
  }
};

/** Configuración de los hábitos, saneada (Spec 118, B2). Nunca lanza. */
export const cargarConfigHabitos = async () => {
  try {
    return await leerHabitos();
  } catch {
    return configHabitosPorDefecto();
  }
};

/**
 * Cambia la configuración de un hábito (`cambios` se mezcla con la guardada y se sanea). `cambios` puede ser una
 * función `(actualDelHabito) => cambios` que se aplica dentro de la cola, sobre lo último guardado: así dos toques
 * rápidos cuentan dos. Si el hábito queda apagado, se cancelan solo sus avisos pendientes (CA-4). Devuelve la
 * configuración completa guardada.
 */
export const guardarConfigHabito = (id, cambios) =>
  enCola(async () => {
    const actual = await leerHabitos().catch(() => configHabitosPorDefecto());
    if (!Object.prototype.hasOwnProperty.call(actual, id)) return actual;
    const delta = typeof cambios === 'function' ? cambios(actual[id]) : cambios;
    const siguiente = sanearConfigHabitos({ ...actual, [id]: { ...actual[id], ...(delta || {}) } });
    await AsyncStorage.setItem(CLAVE_RECORDATORIOS_HABITO, JSON.stringify(siguiente));
    // Spec 143: en la web se quitan sus temporizadores.
    if (!siguiente[id].activo && esWebConAvisos()) cancelarWeb([`${PREFIJO_ID_HABITO}${id}-`]);
    if (!siguiente[id].activo && Platform.OS !== 'web') {
      const N = cargarNotificaciones();
      if (N) {
        try {
          await cancelarSobrantes(N, new Set(), [`${PREFIJO_ID_HABITO}${id}-`]);
        } catch {
          // la siguiente reprogramación lo vuelve a intentar
        }
      }
    }
    return siguiente;
  });

/**
 * Pide el permiso de avisos sin tocar ninguna preferencia (Spec 118, B4). false en la web o si se deniega.
 */
export const pedirPermisoNotificaciones = () =>
  enCola(async () => {
    if (esWebConAvisos()) return pedirPermisoWeb();
    const N = cargarNotificaciones();
    if (!N) return false;
    try {
      return await pedirPermiso(N);
    } catch {
      return false;
    }
  });

/** El plan del general y de los hábitos, recortado al límite (el mismo en el teléfono y en la web). */
const calcularPlan = (datos, pref, habitos) => {
  const general = pref.activo ? planRecordatorios(datos) : [];
  const deHabitos = planHabitos({
    hoy: datos?.hoy,
    ahora: datos?.ahora,
    config: habitos,
    hechoHoy: datos?.hechoHoy,
    ultimoRespaldo: datos?.ultimoRespaldo,
  });
  const recorte = recortarAlLimite(general, deHabitos, LIMITE_AVISOS, datos?.hoy);
  return [...recorte.general, ...recorte.habitos];
};

/** Spec 143: la reprogramación en la web (temporizadores del navegador). Nunca pide permiso ni lanza. */
const reprogramarWeb = async (obtenerDatos) => {
  try {
    const pref = await leerRecordatorio();
    const habitos = await leerHabitos();
    if (!(pref.activo || hayHabitoActivo(habitos)) || !permisoWeb()) {
      cancelarWeb();
      return false;
    }
    const datos = await obtenerDatos(pref);
    const prefAhora = await leerRecordatorio();
    const habitosAhora = await leerHabitos();
    if (!prefAhora.activo && !hayHabitoActivo(habitosAhora)) {
      cancelarWeb();
      return false;
    }
    programarWeb(calcularPlan(datos, prefAhora, habitosAhora));
    return true;
  } catch {
    return false;
  }
};

/**
 * Reprograma los avisos del general y de los hábitos en un solo paso. `obtenerDatos` devuelve
 * `{ hoy, ahora, hora, hayActividadHoy, hechoHoy }` en el momento de ejecutarse (datos frescos aunque espere en
 * la cola). Primero cancela lo que sobra y luego programa (nunca un pico por encima del límite). Nunca pide
 * permiso ni lanza.
 */
export const reprogramarRecordatorios = (obtenerDatos) =>
  enCola(async () => {
    if (esWebConAvisos()) return reprogramarWeb(obtenerDatos);
    if (Platform.OS === 'web') return false;
    try {
      const pref = await leerRecordatorio();
      const habitos = await leerHabitos();
      const algoActivo = pref.activo || hayHabitoActivo(habitos);
      // Todo apagado y sin el módulo cargado en esta sesión: no hay nada que cancelar que dependa de cargarlo ahora
      // (al apagar ya se cancelaron), así que no se carga (RF-5 de la 087).
      if (!algoActivo && modulo === undefined) return false;
      const N = cargarNotificaciones();
      if (!N) return false;
      if (!algoActivo) {
        await cancelarSobrantes(N);
        return false;
      }
      if (!(await tienePermiso(N))) return false;
      const datos = await obtenerDatos(pref);
      // Se relee justo antes de programar: lo que se apagó mientras tanto no se programa.
      const prefAhora = await leerRecordatorio();
      const habitosAhora = await leerHabitos();
      if (!prefAhora.activo && !hayHabitoActivo(habitosAhora)) {
        await cancelarSobrantes(N);
        return false;
      }
      const plan = calcularPlan(datos, prefAhora, habitosAhora);
      await cancelarSobrantes(N, new Set(plan.map((a) => a.id)));
      await prepararCanal(N);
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
      return true;
    } catch {
      return false;
    }
  });

/** Pide permiso (con el canal creado antes, para Android 13) y, si se concede, activa. Devuelve si quedó activo. */
export const activarRecordatorio = () =>
  enCola(async () => {
    // Spec 143: en la web, el permiso del navegador.
    if (esWebConAvisos()) {
      try {
        if (!(await pedirPermisoWeb())) return false;
        await escribirRecordatorio({ activo: true });
        return true;
      } catch {
        return false;
      }
    }
    const N = cargarNotificaciones();
    if (!N) return false;
    try {
      if (!(await pedirPermiso(N))) return false;
      await escribirRecordatorio({ activo: true });
      return true;
    } catch {
      return false;
    }
  });

/** Apaga el general y cancela solo sus avisos (los de los hábitos son un plan aparte). */
export const desactivarRecordatorio = () =>
  enCola(async () => {
    try {
      await escribirRecordatorio({ activo: false });
    } catch {
      // se intenta cancelar igualmente
    }
    if (esWebConAvisos()) cancelarWeb([PREFIJO_ID]);
    const N = cargarNotificaciones();
    if (!N) return;
    try {
      await cancelarSobrantes(N, new Set(), [PREFIJO_ID]);
    } catch {
      // sin acción
    }
  });

/**
 * Solo para «Borrar todo»: apaga el general y todos los hábitos (dentro de la cola: una reprogramación encolada
 * antes de que se borren las claves ya no vuelve a programar nada) y cancela los avisos de IXN de los dos planes.
 * Nunca lanza.
 */
export const cancelarTodosLosRecordatorios = () =>
  enCola(async () => {
    try {
      await escribirRecordatorio({ activo: false });
    } catch {
      // se intenta cancelar igualmente
    }
    try {
      await AsyncStorage.setItem(CLAVE_RECORDATORIOS_HABITO, JSON.stringify(configHabitosPorDefecto()));
    } catch {
      // se intenta cancelar igualmente
    }
    if (esWebConAvisos()) cancelarWeb();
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
