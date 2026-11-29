/**
 * Altura total de la barra de pestañas anclada (Spec 038): área útil + inset inferior (mínimo 8).
 * Única fórmula para la barra y para lo que se coloca encima de ella (p. ej. el botón fijo de Estudio).
 */
import { Platform } from 'react-native';
import { TOKENS } from '../theme/tokens';

export const altoBarraPestanas = (insetsBottom = 0) =>
  TOKENS.touchTarget.barHeight + Math.max(Number(insetsBottom) || 0, 8);

/**
 * Spec 093: alto de una barra de acción fija encima de la barra de pestañas (Inicio y Estudio):
 * botón grande más su padding vertical, sin contar el borde superior de 1 px.
 */
export const ALTO_BARRA_ACCION_FIJA = TOKENS.touchTarget.ctaHeight + TOKENS.spacing.md * 2;

/**
 * Spec 105c: en la web, el contenedor que desplaza una pestaña lleva `scroll-padding-bottom` igual a lo que
 * queda fijo abajo (pestañas y barra de acción), para que al moverse con Tab el navegador deje el elemento
 * enfocado por encima de esas barras. En nativo no hace nada.
 */
export const estiloScrollFocoWeb = (altoFijoAbajo) =>
  Platform.OS === 'web' ? { scrollPaddingBottom: Math.max(0, Number(altoFijoAbajo) || 0) } : null;
