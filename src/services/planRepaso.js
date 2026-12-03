/**
 * «Plan de repaso» de Estudio (Spec 117, RF-4): guardado por día (`@fitness_tracker_plan_repaso_v1:<fecha>`,
 * 30 días como mucho, en el respaldo) y la llamada con su candado.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { planRepasoConGemini } from './gemini';
import { MAX_DIAS_PLAN_REPASO, PREFIJO_PLAN_REPASO, esPlanRepasoValido } from '../utils/planRepaso';
import { crearGuardadoPorDia } from './guardadoPorDia';

export { PREFIJO_PLAN_REPASO };

const almacen = crearGuardadoPorDia({ prefijo: PREFIJO_PLAN_REPASO, maximo: MAX_DIAS_PLAN_REPASO, esValida: esPlanRepasoValido });

export const clavePlanRepaso = almacen.clave;
export const leerPlanRepaso = almacen.leer;
export const olvidarPlanRepasoEnCurso = almacen.olvidarEnCurso;
export const __reiniciarPlanRepasoParaTests = almacen.reiniciarParaTests;

/**
 * Spec 269 (CA-4): el plan guardado más reciente con fecha `<= hasta` que sea válido, o `null`. Nunca lanza.
 * @param {string} hasta Fecha local `YYYY-MM-DD`.
 */
export async function leerUltimoPlanRepaso(hasta) {
  try {
    const fechas = (await AsyncStorage.getAllKeys())
      .filter((k) => typeof k === 'string' && k.startsWith(PREFIJO_PLAN_REPASO))
      .map((k) => k.slice(PREFIJO_PLAN_REPASO.length))
      .filter((f) => f <= hasta)
      .sort()
      .reverse();
    for (const fecha of fechas) {
      const plan = await leerPlanRepaso(fecha);
      if (plan) return plan;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Pide el plan de `fecha` con el contexto ya armado (`contextoRepaso`) y lo guarda. Lanza el error de Gemini.
 * @param {{ fecha: string, contexto: Object, pedir?: Function }} params
 */
export function pedirPlanRepaso({ fecha, contexto, pedir = planRepasoConGemini }) {
  return almacen.pedirYGuardar(fecha, async () => {
    const { plan, modeloUsado } = await pedir(contexto);
    return { fecha, plan, creadoEn: Date.now(), firma: contexto?.firma ?? '', modeloUsado: String(modeloUsado || '') };
  });
}
