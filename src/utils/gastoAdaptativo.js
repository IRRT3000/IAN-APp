/**
 * Gasto calórico adaptativo y meta propuesta (Spec 089). Lógica pura; fechas locales YYYY-MM-DD.
 * Gasto = media de kcal del tramo − cambio de peso × 7700 / días del tramo. El cambio de peso sale de la
 * pendiente por mínimos cuadrados de los pesos crudos (no arrastra el retraso de la media exponencial).
 */
import { esFechaValida } from './dateUtilsLocal';
import { diasEntre, sumarDias } from './tendenciaPeso';
import { seriePeso } from './evolucionPeso';
import {
  KCAL_POR_KG,
  aplicarPisoKcal,
  caloriasConObjetivo,
  detalleMetaNutricional,
  repartoMacros,
} from './metaNutricional';
import { perfilCompleto } from './useMetaNutricionActiva';
import { OBJETIVOS_PERFIL_VALIDOS, PERFIL_USUARIO_BASE, SEXOS_PERFIL_VALIDOS } from '../services/storage';

export const DIAS_PESO = 28;
export const MIN_DIAS_TRAMO = 14;
export const MIN_PESOS = 4;
export const MIN_DIAS_COMIDA = 10;
export const PROPORCION_COMIDA = 0.7;
export const KCAL_DIA_COMPLETO = 800;
export const GASTO_MIN = 1000;
export const GASTO_MAX = 6000;
export const TOPE_CAMBIO = 300;
export const UMBRAL_PROPUESTA = 100;
const MAX_MACRO = 1000;

/** Pendiente (kg/día) por mínimos cuadrados, con x = días desde el primer punto. */
function pendiente(puntos) {
  const xs = puntos.map((p) => diasEntre(puntos[0].fecha, p.fecha));
  const ys = puntos.map((p) => p.pesoKg);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  let num = 0;
  let den = 0;
  xs.forEach((x, i) => {
    num += (x - mx) * (ys[i] - my);
    den += (x - mx) ** 2;
  });
  return den > 0 ? num / den : 0;
}

/**
 * @param {{ comidas: Array, registrosPeso: Array, hoy: string, metaKcal?: number }} datos
 * @returns {{ gasto, mediaKcal, diasComida, diasTramo, cambioKg } | { falta: 'peso'|'comidas'|'datos' }}
 */
export function estimarGasto({ comidas, registrosPeso, hoy, metaKcal = 0 }) {
  if (!esFechaValida(String(hoy ?? ''))) return { falta: 'peso' };
  const ayer = sumarDias(hoy, -1);
  const desde = sumarDias(hoy, -DIAS_PESO);
  const pesos = seriePeso(registrosPeso, { dias: 0, hoy: ayer }).filter((p) => p.fecha >= desde);
  if (pesos.length < MIN_PESOS) return { falta: 'peso' };
  const primero = pesos[0].fecha;
  const ultimo = pesos[pesos.length - 1].fecha;
  const diasTramo = diasEntre(primero, ultimo);
  if (diasTramo < MIN_DIAS_TRAMO) return { falta: 'peso' };

  // Kcal del tramo: del primer pesaje (incluido) al último (excluido).
  const kcalPorDia = new Map();
  (Array.isArray(comidas) ? comidas : []).forEach((c) => {
    const f = c?.fecha;
    if (!esFechaValida(f) || f < primero || f >= ultimo) return;
    kcalPorDia.set(f, (kcalPorDia.get(f) || 0) + Math.max(0, Number(c?.calorias) || 0));
  });
  const minimo = Math.max(KCAL_DIA_COMPLETO, 0.5 * (Number(metaKcal) || 0));
  const completos = [...kcalPorDia.values()].filter((k) => k >= minimo);
  if (completos.length < MIN_DIAS_COMIDA || completos.length < PROPORCION_COMIDA * diasTramo) {
    return { falta: 'comidas' };
  }
  const mediaKcal = completos.reduce((a, b) => a + b, 0) / completos.length;
  const cambioKg = pendiente(pesos) * diasTramo;
  const gasto = Math.round((mediaKcal - (cambioKg * KCAL_POR_KG) / diasTramo) / 10) * 10;
  if (!Number.isFinite(gasto) || gasto < GASTO_MIN || gasto > GASTO_MAX) return { falta: 'datos' };
  return {
    gasto,
    mediaKcal: Math.round(mediaKcal),
    diasComida: completos.length,
    diasTramo,
    cambioKg: Math.round(cambioKg * 10) / 10,
  };
}

const acotar = (n, min, max) => Math.min(max, Math.max(min, n));

/**
 * Meta con el gasto medido. null sin perfil completo, en menores, sin estimación o si la diferencia con la meta
 * activa es menor de 100 kcal.
 */
export function metaPropuesta({ estimacion, perfil, metaActiva, fechaReferencia = new Date() }) {
  if (!estimacion?.gasto || !perfilCompleto(perfil)) return null;
  const detalle = detalleMetaNutricional(perfil, fechaReferencia);
  if (detalle.menor) return null;
  const actual = Number(metaActiva?.calorias) || 0;
  const sexo = SEXOS_PERFIL_VALIDOS.includes(perfil.sexo) ? perfil.sexo : PERFIL_USUARIO_BASE.sexo;
  const objetivo = OBJETIVOS_PERFIL_VALIDOS.includes(perfil.objetivo) ? perfil.objetivo : 'Mantenimiento';
  const base = { gasto: estimacion.gasto, basal: detalle.basal, sexo, menor: false };
  let kcal = caloriasConObjetivo({ objetivo, ritmo: perfil.ritmoKgSemana, ...base });
  if (actual > 0) kcal = acotar(kcal, actual - TOPE_CAMBIO, actual + TOPE_CAMBIO);
  kcal = acotar(Math.round(aplicarPisoKcal(kcal, base) / 10) * 10, 800, 8000);
  if (actual > 0 && Math.abs(kcal - actual) < UMBRAL_PROPUESTA) return null;
  const peso = Number(perfil.pesoKgActual ?? perfil.pesoKgBase);
  const macros = repartoMacros({ peso, objetivo, preferencia: perfil.preferenciaProteina, calorias: kcal });
  return {
    calorias: kcal,
    proteinas: Math.min(MAX_MACRO, macros.proteinas),
    carbohidratos: Math.min(MAX_MACRO, macros.carbohidratos),
    grasas: Math.min(MAX_MACRO, macros.grasas),
  };
}

const coma1 = (n) => String(Math.abs(n)).replace('.', ',');

export const textoGasto = (e) => `Tu gasto real estimado: ${e.gasto} kcal al día`;

export const textoDetalleGasto = (e) => {
  const peso =
    e.cambioKg === 0
      ? 'tu peso se mantuvo'
      : `tu peso ${e.cambioKg < 0 ? 'bajó' : 'subió'} ${coma1(e.cambioKg)} kg`;
  return `En ${e.diasTramo} días comiste ${e.mediaKcal} kcal de media y ${peso}.`;
};

export const textoFalta = (falta) =>
  falta === 'datos'
    ? 'Tus registros de esta temporada dan un gasto poco realista; revisa el peso y las comidas de las últimas semanas.'
    : falta === 'comidas'
    ? 'Para calcular tu gasto real, registra todo lo que comes la mayoría de los días (al menos 10 en 2 semanas).'
    : 'Para calcular tu gasto real, registra tu peso al menos 4 veces en 2 semanas.';
