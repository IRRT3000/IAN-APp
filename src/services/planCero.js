/**
 * Estado del plan «Empiezo de cero» (Spec 125, RF-6): `@fitness_tracker_plan_cero_v1` guarda
 * `{ planId, inicio, sesionesHechas, ultimaFecha }`. Viaja en el respaldo (un estado no válido se omite) y «Borrar
 * todo» lo quita por el prefijo. Dejar el plan borra solo esta clave: los entrenos hechos se quedan.
 * Las escrituras van en la cola por clave de storage (Spec 094) y no se tragan el error de escritura (INC-014).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { encolarClave } from './storage';
import { IDS_PLANES_CERO, planCeroPorId } from '../constants/planesCero';
import { esFechaValida } from '../utils/dateUtilsLocal';
import { PLAN_TERMINADO, esEstadoPlanValido, rutinaDelDia, semanaDelPlan } from '../utils/planCero';

export const STORAGE_KEY_PLAN_CERO = '@fitness_tracker_plan_cero_v1';

/** Lee el estado; con datos dañados o un fallo de lectura, null. */
const leer = async () => {
  let crudo;
  try {
    crudo = await AsyncStorage.getItem(STORAGE_KEY_PLAN_CERO);
  } catch {
    return null;
  }
  if (!crudo) return null;
  try {
    const datos = JSON.parse(crudo);
    return esEstadoPlanValido(datos) ? { ...datos } : null;
  } catch {
    return null;
  }
};

const escribir = async (estado) => {
  await AsyncStorage.setItem(STORAGE_KEY_PLAN_CERO, JSON.stringify(estado));
  return { ...estado };
};

/** Estado del plan activo o null (sin plan o con datos dañados). */
export const cargarPlanCero = () => leer();

/** Empieza (o vuelve a empezar) un plan con fecha de hoy. */
export const empezarPlanCero = (planId, hoy) =>
  encolarClave(STORAGE_KEY_PLAN_CERO, async () => {
    if (!IDS_PLANES_CERO.includes(planId) || !esFechaValida(hoy)) throw new Error('Plan no válido.');
    return escribir({ planId, inicio: hoy, sesionesHechas: 0, ultimaFecha: null });
  });

/** Deja el plan: borra solo su estado. */
export const dejarPlanCero = () =>
  encolarClave(STORAGE_KEY_PLAN_CERO, () => AsyncStorage.removeItem(STORAGE_KEY_PLAN_CERO));

/**
 * Suma una sesión terminada el día `fecha` (la de consolidación de la sesión), como mucho una vez al día, y solo
 * si `idRutina` es la rutina del día del plan activo. Sin plan, no hace nada. Devuelve el estado (cambiado o no).
 */
export const marcarSesionHecha = (fecha, idRutina) =>
  encolarClave(STORAGE_KEY_PLAN_CERO, async () => {
    const estado = await leer();
    if (!estado || !esFechaValida(fecha)) return estado;
    if (estado.ultimaFecha === fecha) return estado;
    const semana = semanaDelPlan(estado.inicio, fecha);
    if (semana === PLAN_TERMINADO) return estado;
    const esperada = rutinaDelDia(planCeroPorId(estado.planId), { semana, sesionesHechas: estado.sesionesHechas });
    if (!esperada || esperada.id !== idRutina) return estado;
    return escribir({ ...estado, sesionesHechas: estado.sesionesHechas + 1, ultimaFecha: fecha });
  });
