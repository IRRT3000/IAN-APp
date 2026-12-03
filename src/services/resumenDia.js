/**
 * «Resumen con IA» de Inicio (Spec 117, RF-3): guardado por día (`@fitness_tracker_resumen_dia_v1:<fecha>`,
 * 30 días como mucho, en el respaldo) y la llamada con su candado. Una respuesta que no cumple el esquema la
 * rechaza `gemini.js` (lanza) y no se guarda.
 */
import { resumirDiaConGemini } from './gemini';
import {
  MAX_DIAS_RESUMEN_DIA,
  PREFIJO_RESUMEN_DIA,
  construirContextoResumenDia,
  esResumenDiaValido,
  firmaResumenDia,
} from '../utils/resumenDiaIA';
import { crearGuardadoPorDia } from './guardadoPorDia';
import { cargarAreas } from './preferenciaAreas';

export { PREFIJO_RESUMEN_DIA };

const almacen = crearGuardadoPorDia({ prefijo: PREFIJO_RESUMEN_DIA, maximo: MAX_DIAS_RESUMEN_DIA, esValida: esResumenDiaValido });

export const claveResumenDia = almacen.clave;
export const leerResumenDiaIA = almacen.leer;
export const olvidarResumenDiaEnCurso = almacen.olvidarEnCurso;
export const __reiniciarResumenDiaParaTests = almacen.reiniciarParaTests;

/**
 * Pide el resumen de hoy y lo guarda. Lanza el error de Gemini (mensaje para el usuario).
 * @param {{ fecha: string, datos: Object, textoLocal: string, pedir?: Function }} params
 */
export function resumirDia({ fecha, datos, textoLocal, pedir = resumirDiaConGemini }) {
  return almacen.pedirYGuardar(fecha, async () => {
    // Spec 256 (CA-2): si los datos no traen las áreas activas, se leen de las preferencias.
    const areas = Array.isArray(datos?.areas) ? datos.areas : await cargarAreas();
    const { resumen, modeloUsado } = await pedir(construirContextoResumenDia(datos && { ...datos, areas }, fecha, new Date().getHours()));
    return { fecha, resumen, creadoEn: Date.now(), firma: firmaResumenDia(textoLocal), modeloUsado: String(modeloUsado || '') };
  });
}
