/**
 * Spec 110: estimar el ancho de un texto de una línea sin medirlo con `onLayout` (no parpadea).
 */
import { TOKENS } from '../theme/tokens';

/** Ancho medio de un carácter en minúsculas y cifras, en em. Las mayúsculas usan algo más. */
export const ANCHO_MEDIO_CARACTER = 0.55;

/**
 * Ancho estimado de un texto de una línea. Es una cota alta a propósito: cada carácter mide `em` × tamaño
 * de letra × escala, y el espaciado entre letras no escala con el texto, igual que en `escalarEstilo`.
 * @param {string} texto
 * @param {{ fontSize: number, letterSpacing?: number, escala?: number, em?: number }} opciones
 * @returns {number} ancho en px (0 sin texto)
 */
export function anchoTextoEstimado(texto, { fontSize, letterSpacing = 0, escala = 1, em = ANCHO_MEDIO_CARACTER } = {}) {
  const largo = typeof texto === 'string' ? [...texto].length : String(texto ?? '').length;
  if (largo === 0) return 0;
  const tam = Number(fontSize) > 0 ? Number(fontSize) : 0;
  const e = Number(escala) > 0 ? Number(escala) : 1;
  return largo * (em * tam * e + (Number(letterSpacing) || 0));
}

/**
 * Escala del texto entre 1 y `tope` (por defecto `TOKENS.escalaTexto.compacta`, el tope de las etiquetas
 * compactas). Un valor no válido cuenta como 1.
 */
export const escalaCompacta = (escala, tope = TOKENS.escalaTexto.compacta) => {
  const e = Number(escala);
  return Math.min(Math.max(Number.isFinite(e) && e > 0 ? e : 1, 1), tope);
};
