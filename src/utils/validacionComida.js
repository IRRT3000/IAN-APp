/**
 * Utilidades puras de validación y saneamiento para registros de comida.
 * Spec 018: Análisis Nutricional Contextual y de Alta Precisión.
 *
 * Normaliza y sanea los valores de una comida editada manualmente o devuelta por IA.
 * Protege contra valores NaN, negativos, comas decimales europeas/latinas y nombres vacíos.
 */

/** Largo máximo del nombre de una comida escrita a mano (Spec 028). */
import { numeroEstricto } from './entradaNumerica';

export const LIMITE_NOMBRE_COMIDA = 80;

function normalizarNumero(valor, esEntero = false) {
  if (valor === null || valor === undefined) return 0;
  const num = Number(String(valor).replace(',', '.').trim());
  if (!Number.isFinite(num)) return 0;
  if (esEntero) {
    return Math.max(0, Math.round(num));
  }
  return Math.max(0, Math.round(num * 10) / 10);
}

/**
 * Normaliza y sanea los valores de una comida editada manualmente o devuelta por IA.
 * @param {Object} valores
 * @returns {Object} Valores normalizados con números >= 0 y strings limpios.
 */
export function sanearValoresComida({
  nombre = '',
  nombreDefault = 'Comida registrada',
  calorias = 0,
  proteinas = 0,
  carbohidratos = 0,
  grasas = 0,
  detalles = '',
} = {}) {
  const nombreLimpio =
    String(nombre || '').trim() ||
    String(nombreDefault || 'Comida registrada').trim();

  return {
    nombre: nombreLimpio,
    calorias: normalizarNumero(calorias, true),
    proteinas: normalizarNumero(proteinas, false),
    carbohidratos: normalizarNumero(carbohidratos, false),
    grasas: normalizarNumero(grasas, false),
    detalles: String(detalles || '').trim(),
  };
}

/**
 * Spec 171 (CA-4): kcal estimadas desde los macros (4 por g de proteína y carbohidrato, 9 por g de grasa).
 * Con valores no válidos o negativos cuenta 0.
 */
export function kcalDesdeMacros({ proteinas, carbohidratos, grasas } = {}) {
  const g = (v) => normalizarNumero(v, false);
  return Math.min(KCAL_COMIDA_MAX, Math.round(g(proteinas) * 4 + g(carbohidratos) * 4 + g(grasas) * 9));
}

/** Spec 208: desvío a partir del cual las kcal escritas y las de los macros «no cuadran» (deben pasarse los dos). */
export const DESVIO_MACROS_PCT = 0.25;
export const DESVIO_MACROS_KCAL = 100;

/**
 * Spec 208 (CA-1): con kcal escritas y algún macro, las kcal de los macros si se alejan más del 25 % y de 100 kcal
 * de las escritas; si no, null. Solo informa.
 */
export function kcalNoCuadran(valores = {}) {
  const kcal = normalizarNumero(valores.calorias, false);
  const deMacros = kcalDesdeMacros(valores);
  if (!(kcal > 0) || !(deMacros > 0)) return null;
  const desvio = Math.abs(kcal - deMacros);
  return desvio > kcal * DESVIO_MACROS_PCT && desvio > DESVIO_MACROS_KCAL ? deMacros : null;
}

/**
 * Spec 276 (CA-3): las kcal de los macros si no cuadran y además son el doble o más, o la mitad o menos, de las
 * escritas; si no, null.
 */
export function macrosImposibles(valores = {}) {
  const deMacros = kcalNoCuadran(valores);
  if (deMacros === null) return null;
  const kcal = normalizarNumero(valores.calorias, false);
  // Con algún macro sin escribir es normal que sumen menos: «la mitad o menos» solo cuenta con los tres escritos.
  const completos = ['proteinas', 'carbohidratos', 'grasas'].every((k) => String(valores[k] ?? '').trim() !== '');
  return deMacros >= 2 * kcal || (completos && deMacros <= kcal / 2) ? deMacros : null;
}

export const KCAL_COMIDA_MAX = 10000;
export const GRAMOS_MACRO_MAX = 1000;

/**
 * Errores por campo de una comida escrita a mano (Spec 092). Un campo vacío vale 0.
 * @returns {{ calorias?: string, proteinas?: string, carbohidratos?: string, grasas?: string }}
 */
export function validarCamposComida(valores = {}) {
  const errores = {};
  const revisar = (clave, max, unidad) => {
    const crudo = String(valores?.[clave] ?? '').trim();
    if (!crudo) return;
    const n = numeroEstricto(crudo);
    if (Number.isNaN(n)) errores[clave] = 'Escribe un número';
    else if (n < 0) errores[clave] = 'No puede ser negativo';
    else if (n > max) errores[clave] = `Máximo ${max === KCAL_COMIDA_MAX ? '10 000' : max} ${unidad}`;
  };
  revisar('calorias', KCAL_COMIDA_MAX, 'kcal');
  revisar('proteinas', GRAMOS_MACRO_MAX, 'g');
  revisar('carbohidratos', GRAMOS_MACRO_MAX, 'g');
  revisar('grasas', GRAMOS_MACRO_MAX, 'g');
  return errores;
}
