/**
 * Spec 143: avisos del navegador en la web (Notification API), solo mientras IXN está abierta en una pestaña.
 * - Programa con `setTimeout` los avisos de las próximas 24 h (el resto lo reprograma `useRecordatorios`).
 * - `new Notification(...)` siempre en try/catch: Chrome Android lanza «Illegal constructor».
 * - Ninguna función lanza. Fuera de la web, o sin `Notification`, no hace nada.
 */
import { Platform } from 'react-native';
import { NOMBRE_APP } from '../utils/tarjetaCompartir';

export const VENTANA_AVISOS_WEB_MS = 24 * 60 * 60 * 1000;
export const NOTA_AVISOS_WEB = 'En la web solo avisa mientras IXN esté abierta en una pestaña del navegador.';

// id del aviso → handle del setTimeout.
let temporizadores = new Map();

/** ¿Este navegador tiene avisos? Solo en la web. */
export const avisosWebDisponibles = () => {
  try {
    return Platform.OS === 'web' && typeof window !== 'undefined' && 'Notification' in window;
  } catch {
    return false;
  }
};

/** ¿Permiso concedido? */
export const permisoWeb = () => {
  try {
    return avisosWebDisponibles() && window.Notification.permission === 'granted';
  } catch {
    return false;
  }
};

/** Pide el permiso al navegador (solo tras un gesto del usuario). Devuelve si quedó concedido. */
export const pedirPermisoWeb = async () => {
  if (!avisosWebDisponibles()) return false;
  try {
    if (window.Notification.permission === 'granted') return true;
    if (window.Notification.permission === 'denied') return false;
    return (await window.Notification.requestPermission()) === 'granted';
  } catch {
    return false;
  }
};

/** Lanza un aviso ya. Devuelve si se pudo. */
export const lanzarAvisoWeb = (titulo, opciones) => {
  if (!permisoWeb()) return false;
  try {
    new window.Notification(titulo, opciones);
    return true;
  } catch {
    return false;
  }
};

/** Cancela los avisos programados; con `prefijos`, solo los ids que empiezan por alguno. */
export const cancelarWeb = (prefijos) => {
  const todos = !Array.isArray(prefijos);
  for (const [id, handle] of temporizadores) {
    if (todos || prefijos.some((p) => id.startsWith(p))) {
      clearTimeout(handle);
      temporizadores.delete(id);
    }
  }
};

/**
 * Sustituye los avisos programados por los de `plan` (`[{ id, fechaHora: Date, cuerpo }]`) que caen dentro de las
 * próximas 24 h. Devuelve cuántos quedaron programados.
 */
export const programarWeb = (plan) => {
  cancelarWeb();
  if (!avisosWebDisponibles()) return 0;
  const ahora = Date.now();
  for (const aviso of Array.isArray(plan) ? plan : []) {
    const ms = aviso?.fechaHora instanceof Date ? aviso.fechaHora.getTime() - ahora : NaN;
    if (typeof aviso?.id !== 'string' || !Number.isFinite(ms) || ms <= 0 || ms > VENTANA_AVISOS_WEB_MS) continue;
    const handle = setTimeout(() => {
      temporizadores.delete(aviso.id);
      lanzarAvisoWeb(NOMBRE_APP, { body: aviso.cuerpo, tag: aviso.id });
    }, ms);
    temporizadores.set(aviso.id, handle);
  }
  return temporizadores.size;
};

/** Ids programados ahora mismo (para pruebas y diagnóstico). */
export const avisosWebProgramados = () => [...temporizadores.keys()];

export const __reiniciarNotificacionesWebParaTests = () => {
  cancelarWeb();
  temporizadores = new Map();
};
