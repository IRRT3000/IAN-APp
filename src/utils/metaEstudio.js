/**
 * Meta diaria de estudio propia (Spec 114, RF-1). Minutos enteros de 5 a 720; sin dato válido, 60.
 */
import { numeroEstricto } from './entradaNumerica';

export const META_ESTUDIO_POR_DEFECTO = 60;
export const META_ESTUDIO_MINIMA = 5;
export const META_ESTUDIO_MAXIMA = 720;

/** ¿Es un valor guardado válido? Solo enteros (número, no texto) de 5 a 720. */
export const esMetaEstudioValida = (v) =>
  typeof v === 'number' && Number.isInteger(v) && v >= META_ESTUDIO_MINIMA && v <= META_ESTUDIO_MAXIMA;

/**
 * Valida lo que escribe el usuario en el campo de la meta.
 * @param {string|number} v
 * @returns {{ ok: true, valor: number } | { ok: false, error: string }}
 */
export function metaEstudioValida(v) {
  const texto = typeof v === 'number' ? String(v) : typeof v === 'string' ? v.trim() : '';
  const n = /^\d+$/.test(texto) ? numeroEstricto(texto) : NaN;
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < META_ESTUDIO_MINIMA || n > META_ESTUDIO_MAXIMA) {
    return { ok: false, error: `Escribe minutos enteros entre ${META_ESTUDIO_MINIMA} y ${META_ESTUDIO_MAXIMA}.` };
  }
  return { ok: true, valor: n };
}

/** La meta efectiva: la guardada si vale; si no, 60. */
export const resolverMetaEstudio = (v) => (esMetaEstudioValida(v) ? v : META_ESTUDIO_POR_DEFECTO);

/** Spec 291 (CA-1): minutos estudiados el día `fecha` (YYYY-MM-DD), sumando las sesiones de ese día. */
export function minutosDelDia(sesiones, fecha) {
  if (!Array.isArray(sesiones)) return 0;
  return sesiones.reduce((total, s) => (s?.fecha === fecha ? total + (Number(s.minutos) || 0) : total), 0);
}
