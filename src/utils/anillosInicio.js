/**
 * Reglas puras de los anillos de Inicio (Spec 104): cuántas columnas caben y el texto «valor / meta».
 * No importa `storage`: se puede probar sin montar nada.
 */
import { TOKENS } from '../theme/tokens';
import { formatearCantidadAgua } from './formatoAgua';
import { HORAS_SUENO_AREA } from './waterGlassEngine';

/** Ancho mínimo de una celda de anillo con la letra al 100 % (RF-2). */
export const ANCHO_MIN_CELDA_ANILLO = 96;

/**
 * Columnas de anillos que caben en una fila de `ancho` px con la escala de letra dada.
 * La escala (la efectiva de la Spec 103) se acota entre 1 y `TOKENS.escalaTexto.max`.
 * @param {{ ancho: number, escala?: number }} args
 * @returns {1 | 2 | 3}
 */
export function columnasAnillos({ ancho, escala } = {}) {
  const a = Number(ancho);
  if (!Number.isFinite(a) || a <= 0) return 1;
  const e = Math.min(Math.max(Number(escala) || 1, 1), TOKENS.escalaTexto.max);
  const minimo = ANCHO_MIN_CELDA_ANILLO * e;
  if (a / 3 >= minimo) return 3;
  if (a / 2 >= minimo) return 2;
  return 1;
}

const numero = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const conComa = (n) => String(n).replace('.', ',');
const VACIO = { valor: '–', meta: null };
// Spec 160 (CA-2): ánimo y sueño sin dato invitan a anotarlos (la cifra va apagada; el resto sigue con «–»).
export const TEXTO_ANOTAR = 'Anotar';
const ANOTAR = { valor: TEXTO_ANOTAR, meta: null };

// Spec 308 (CA-5): «/ 2 L» no se parte: tras «/» y entre la cifra y su unidad va un espacio que no se parte.
const NBSP = '\u00a0';
const sobre = (texto) => `/ ${texto}`.replace(/ /g, NBSP);

/**
 * Texto de la cifra de un anillo (RF-1): el valor y, aparte, «/ meta» (o `null` si no hay meta). Sin espacio
 * delante: la separación la pone `columnGap` en la fila, así al partirse la línea la meta queda centrada.
 * Dentro de la meta los espacios no se parten (Spec 308).
 * @param {'calorias'|'agua'|'estudio'|'animo'|'sueno'|'entreno'} clave
 * @param {{ valor: number|null, meta?: number|null }} datos
 * @returns {{ valor: string, meta: string|null }}
 */
export function textoCifraAnillo(clave, { valor, meta } = {}) {
  const m = numero(meta);
  switch (clave) {
    case 'calorias':
      return { valor: String(Math.round(numero(valor))), meta: m > 0 ? sobre(Math.round(m)) : null };
    case 'agua':
      return { valor: formatearCantidadAgua(valor), meta: m > 0 ? sobre(formatearCantidadAgua(m)) : null };
    case 'estudio':
      return { valor: String(Math.round(numero(valor))), meta: m > 0 ? sobre(`${m} min`) : null };
    case 'animo':
      if (valor === null || valor === undefined) return ANOTAR;
      return { valor: String(valor), meta: sobre(5) };
    case 'sueno':
      if (valor === null || valor === undefined) return ANOTAR;
      return { valor: conComa(valor), meta: sobre(`${conComa(m > 0 ? m : HORAS_SUENO_AREA)} h`) };
    case 'entreno':
      return numero(valor) > 0 ? { valor: 'Hecho', meta: null } : VACIO;
    default:
      return { valor: String(valor ?? '–'), meta: m > 0 ? sobre(m) : null };
  }
}
