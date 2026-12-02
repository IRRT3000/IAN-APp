/**
 * Spec 110 (RF-3): cómo se colocan los minutos rápidos (15m, 30m…) y el campo «Otro» de Estudio según el
 * ancho medido de la fila y la escala del texto. En la web `flex: N` da `flex-basis: 0%`, así que un
 * `flexWrap` no basta para que algo baje de línea: la decisión se toma aquí.
 * - `fila`: los chips y «Otro» en una sola fila (como antes).
 * - `otroAbajo`: los chips en una fila y «Otro» en la siguiente, a todo el ancho.
 * - `chipsEnVariasFilas`: los chips bajan de línea (cada uno con su ancho mínimo) y «Otro» va debajo.
 */
import { TOKENS } from '../theme/tokens';
import { anchoTextoEstimado } from './anchoTexto';

export const HUECO_MINUTOS = 8;
/** Icono (12 + 4), padding (8 + 8) y borde (1 + 1) de la caja de «Otro». */
const EXTRA_OTRO = 34;
/** Ancho mínimo de la caja de «Otro»: lo que se teclea más largo («45,5») a la escala del texto, más su icono. */
export const anchoMinOtro = (escala = 1) => EXTRA_OTRO + anchoTextoEstimado('45,5', { fontSize: TOKENS.fontSize.sm, escala });
/** Spec 109: el grupo de chips es `flex: 4` frente al `flex: 1,2` de «Otro». */
const FLEX_GRUPO = 4;
const FLEX_OTRO = 1.2;
const FUENTE_CHIP = TOKENS.fontSize.sm;
const PADDING_CHIP = 4;

/** Ancho mínimo de un chip de minutos: su texto más largo («120m») en negrita, más un poco de aire. */
export const anchoMinChipMinutos = (etiquetas, escala = 1) =>
  Math.max(0, ...etiquetas.map((t) => anchoTextoEstimado(t, { fontSize: FUENTE_CHIP, escala, em: 0.62 }))) + PADDING_CHIP * 2;

/**
 * @param {{ ancho: number, escala?: number, etiquetas: string[] }} args
 * @returns {'fila' | 'otroAbajo' | 'chipsEnVariasFilas'}
 */
export function disposicionMinutos({ ancho, escala = 1, etiquetas = [] } = {}) {
  const a = Number(ancho);
  if (!Number.isFinite(a) || a <= 0 || etiquetas.length === 0) return 'fila';
  const chip = anchoMinChipMinutos(etiquetas, escala);
  const n = etiquetas.length;
  const filaChips = n * chip + (n - 1) * HUECO_MINUTOS;
  // En la fila, el grupo de chips se lleva 4 partes y «Otro» 1,2 (Spec 109), con un hueco entre ellos.
  const grupo = ((a - HUECO_MINUTOS) * FLEX_GRUPO) / (FLEX_GRUPO + FLEX_OTRO);
  const otro = ((a - HUECO_MINUTOS) * FLEX_OTRO) / (FLEX_GRUPO + FLEX_OTRO);
  const porChip = (grupo - (n - 1) * HUECO_MINUTOS) / n;
  if (porChip >= chip && otro >= anchoMinOtro(escala)) return 'fila';
  if (filaChips <= a) return 'otroAbajo';
  return 'chipsEnVariasFilas';
}
