/**
 * Altura total de la barra de pestañas anclada (Spec 038): área útil + inset inferior (mínimo 8).
 * Única fórmula para la barra y para lo que se coloca encima de ella (p. ej. el botón fijo de Estudio).
 */
import { TOKENS } from '../theme/tokens';

export const altoBarraPestanas = (insetsBottom = 0) =>
  TOKENS.touchTarget.barHeight + Math.max(Number(insetsBottom) || 0, 8);
