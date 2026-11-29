/**
 * Un solo peso actual para Físico, «Anotar peso» y Configuración (Spec 106, RF-5). Lógica pura.
 * La regla de los registros (rango, fecha futura, empate por `creadoEn` y redondeo) es la de `seriePeso`.
 */
import { obtenerFechaLocal } from './dateUtilsLocal';
import { PESO_MAX_KG, PESO_MIN_KG } from './entradaNumerica';
import { seriePeso } from './evolucionPeso';

const pesoValido = (valor) => {
  if (valor === null || valor === undefined || valor === '') return null;
  const n = Number(valor);
  if (!Number.isFinite(n) || n < PESO_MIN_KG || n > PESO_MAX_KG) return null;
  return Math.round(n * 10) / 10;
};

/** ¿Hay algún registro con un peso válido hasta hoy? */
export function hayPesoRegistrado(registros, { hoy = obtenerFechaLocal() } = {}) {
  return seriePeso(registros, { dias: 0, hoy }).length > 0;
}

/**
 * Peso del registro más reciente con peso válido; si no hay y el perfil es real, el del perfil; si no, null.
 * @param {Array<Object>} registros
 * @param {Object} perfil
 * @param {{ hoy?: string, perfilReal?: boolean }} [opciones]
 * @returns {number|null}
 */
export function pesoActualConocido(registros, perfil, { hoy = obtenerFechaLocal(), perfilReal = false } = {}) {
  const puntos = seriePeso(registros, { dias: 0, hoy });
  if (puntos.length > 0) return puntos[puntos.length - 1].pesoKg;
  if (!perfilReal) return null;
  return pesoValido(perfil?.pesoKgActual) ?? pesoValido(perfil?.pesoKgBase);
}
