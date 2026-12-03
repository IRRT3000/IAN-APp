/**
 * Entrada numérica tolerante a la coma decimal (Spec 092). Lógica pura.
 */
export const PESO_SERIE_MAX = 1000;
export const REPS_MAX = 200;
export const MAX_SERIES = 20;
/** Peso corporal anotado en Físico (Spec 047; compartido con el respaldo en la Spec 105). */
export const PESO_MIN_KG = 20;
export const PESO_MAX_KG = 300;

/**
 * Limpia lo que se teclea en un campo decimal: «82,5» → «82.5».
 * Orden fijo: coma a punto, solo dígitos y puntos, solo el primer punto, recorte a `decimales`.
 */
export function limpiarDecimal(texto, { decimales = 1 } = {}) {
  if (texto === null || texto === undefined) return '';
  const soloValidos = String(texto).replace(/,/g, '.').replace(/[^0-9.]/g, '');
  const punto = soloValidos.indexOf('.');
  if (punto === -1) return soloValidos;
  const entero = soloValidos.slice(0, punto);
  if (decimales <= 0) return entero + soloValidos.slice(punto + 1).replace(/\./g, '');
  const fraccion = soloValidos.slice(punto + 1).replace(/\./g, '').slice(0, decimales);
  return `${entero}.${fraccion}`;
}

/** Número de un texto con coma o punto; NaN si no es un número simple (no vale «1e3», «0x10», «Infinity»). */
export function numeroEstricto(texto) {
  const t = String(texto ?? '').trim();
  if (!t || !/^-?\d*([.,]\d*)?$/.test(t) || !/\d/.test(t)) return NaN;
  return Number(t.replace(',', '.'));
}

/**
 * Spec 138: lo que se teclea en un campo de serie de Live Mode. Se quitan letras, símbolos y emoji; se dejan cifras,
 * coma, punto y menos (los menos tipográficos pasan a «-») para que la validación de la Spec 105a siga avisando de
 * «12,5» en repeticiones o de «-80» en vez de cambiarlos en silencio.
 */
export function soloCaracteresNumericos(texto) {
  return String(texto ?? '')
    .replace(/[\u2212\u2013\u2014]/g, '-')
    .replace(/[^0-9.,-]/g, '');
}

/*
 * Spec 159 (ley de Postel): lo pegado o dictado con unidad se entiende entero. El separador se resuelve antes de
 * quitar letras, así «72.5kg» da «72,5» y nunca «725». Sin letras, cada campo sigue con el filtro de la Spec 138.
 */
const MENOS = /[−–—]/g;
const PATRON_PESO = /^(-?\d+(?:[.,]\d+)?)\s*(?:kg|kgs|kilos?|kilogramos?)?\.?$/;
const PATRON_REPS = /^(?:x\s*)?(-?\d+(?:[.,]\d+)?)\s*(?:x|reps?|repeticion|repeticiones)?\.?$/;
const PATRON_SEGUNDOS = /^(-?\d+(?:[.,]\d+)?)\s*(?:s|seg|segs|segundos?|sec|")?\.?$/;

/** true si el texto trae letras o comillas de segundos: entonces se interpreta entero en vez de filtrarse. */
export const traeUnidad = (texto) => /[a-zA-ZÀ-ÿ"″]/.test(String(texto ?? ''));

const normalizarUnidad = (texto) =>
  String(texto ?? '')
    .replace(MENOS, '-')
    .replace(/″/g, '"')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^-\s+/, '-');

/** Texto del número que acompaña a la unidad («72.5 KG» → «72,5»); null si no se reconoce la forma. */
function numeroConUnidad(texto, patron) {
  const m = normalizarUnidad(texto).match(patron);
  return m ? m[1].replace('.', ',') : null;
}

/**
 * Lo que un campo debe mostrar al recibir texto con unidad: el número limpio (con coma) o null si no se entiende
 * (el campo se queda como estaba). Los decimales del peso se recortan con `limpiarDecimal`; en reps y segundos
 * se dejan para que la validación de la Spec 105a siga avisando de «12,5». Solo tiene sentido con `traeUnidad`.
 */
export function entradaConUnidad(texto, tipo, { decimales = 1 } = {}) {
  const patron = tipo === 'peso' ? PATRON_PESO : tipo === 'segundos' ? PATRON_SEGUNDOS : PATRON_REPS;
  const numero = numeroConUnidad(texto, patron);
  if (numero === null) return null;
  if (tipo !== 'peso') return numero;
  const negativo = numero.startsWith('-');
  // Sin decimales se corta la parte decimal («175,5 cm» → «175», nunca «1755»).
  const limpio = decimales > 0 ? limpiarDecimal(numero, { decimales }).replace('.', ',') : numero.split(',')[0].replace('-', '');
  return negativo ? `-${limpio}` : limpio;
}

const enRango = (n, min, max) => Number.isFinite(n) && n >= min && n <= max;

/** «72.5kg», «72,5 kg», « 72 » → 72.5 / 72. null si no se entiende o sale de 0 < n ≤ `max`. */
export function interpretarPeso(texto, { decimales = 1, min = 0, max = PESO_SERIE_MAX } = {}) {
  const numero = numeroConUnidad(texto, PATRON_PESO);
  if (numero === null) return null;
  const factor = 10 ** decimales;
  const n = Math.round(numeroEstricto(numero) * factor) / factor;
  return n > min && enRango(n, min, max) ? n : null;
}

/** «10 reps», «10 repeticiones», «x10», «10x» → 10. null si no es un entero de 1 a REPS_MAX. */
export function interpretarReps(texto) {
  const numero = numeroConUnidad(texto, PATRON_REPS);
  if (numero === null) return null;
  const n = numeroEstricto(numero);
  return Number.isInteger(n) && enRango(n, 1, REPS_MAX) ? n : null;
}

/** «40 s», «40seg», «40 segundos» → 40. null si no es un entero de 1 a `max`. */
export function interpretarSegundos(texto, { max = 3600 } = {}) {
  const numero = numeroConUnidad(texto, PATRON_SEGUNDOS);
  if (numero === null) return null;
  const n = numeroEstricto(numero);
  return Number.isInteger(n) && enRango(n, 1, max) ? n : null;
}

/**
 * Spec 275 (CA-9): «M:SS» en una serie en segundos («1:30» → «90»). Estricta salvo con `alCerrar` (al salir del campo
 * o al terminar), que acepta cero o un dígito tras «:» («1:» → «60», «1:3» → «63»). Texto de segundos mayor que 0, o null.
 */
export function segundosDesdeMinutos(texto, { alCerrar = false } = {}) {
  const patron = alCerrar ? /^(\d{1,3}):([0-5]?\d)?$/ : /^(\d{1,3}):([0-5]\d)$/;
  const m = String(texto ?? '').trim().match(patron);
  if (!m) return null;
  const total = Number(m[1]) * 60 + Number(m[2] ?? 0);
  return total > 0 ? String(total) : null;
}

/** Spec 275 (CA-9): ¿el texto aún puede acabar en un «M:SS» válido? («1:», «12:», «1:3»). */
export function minutosEnCurso(texto) {
  return /^\d{1,3}:[0-5]?$/.test(String(texto ?? '').trim());
}
