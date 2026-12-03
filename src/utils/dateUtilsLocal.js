import { cifrasEnTexto, conTildes } from './textoIA';
/**
 * Utilidades de Calendario y Fechas Locales Estrictas (Spec 004 / CLAUDE.md).
 * Prohibido el uso de toISOString() o new Date("YYYY-MM-DD") para evitar desajustes de zona horaria (UTC).
 */

export const NOMBRES_MESES = [
  'ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN',
  'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC',
];

export const NOMBRES_MESES_COMPLETOS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

// Spec 112 (I4): de lunes a domingo; el miércoles es «Mi» (antes «X», que no se entendía).
export const DIAS_SEMANA_CORTO = ['L', 'M', 'Mi', 'J', 'V', 'S', 'D'];

export const DIAS_SEMANA_COMPLETOS = [
  'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo',
];

/**
 * Obtiene la fecha local actual en formato YYYY-MM-DD sin desfase UTC.
 * @param {Date} [fecha=new Date()]
 * @returns {string} Fecha local 'YYYY-MM-DD'
 */
export function obtenerFechaLocal(fecha = new Date()) {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

/**
 * Descompone una cadena 'YYYY-MM-DD' en enteros de año, mes (1-12) y día (1-31).
 * @param {string} fechaStr
 * @returns {{ anio: number, mes: number, dia: number, monthIndex: number }}
 */
export function parsearFechaLocal(fechaStr) {
  if (!fechaStr || typeof fechaStr !== 'string') {
    const hoy = new Date();
    return {
      anio: hoy.getFullYear(),
      mes: hoy.getMonth() + 1,
      dia: hoy.getDate(),
      monthIndex: hoy.getMonth(),
    };
  }

  const [anioStr, mesStr, diaStr] = fechaStr.split('-');
  const anio = parseInt(anioStr, 10) || new Date().getFullYear();
  const mes = parseInt(mesStr, 10) || 1;
  const dia = parseInt(diaStr, 10) || 1;

  return {
    anio,
    mes,
    dia,
    monthIndex: Math.max(0, Math.min(11, mes - 1)),
  };
}

/**
 * Retorna la cantidad de días de un mes específico con manejo exacto de años bisiestos.
 * @param {number} year
 * @param {number} monthIndex (0 = Enero, 11 = Diciembre)
 * @returns {number}
 */
export function obtenerDiasEnMes(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/**
 * Retorna el índice del primer día de la semana para un mes (0 = Lunes, 6 = Domingo).
 * Corrección de revisor-crítico: (date.getDay() + 6) % 7
 * @param {number} year
 * @param {number} monthIndex
 * @returns {number}
 */
export function obtenerPrimerDiaSemana(year, monthIndex) {
  const primerDiaDate = new Date(year, monthIndex, 1);
  return (primerDiaDate.getDay() + 6) % 7;
}

/**
 * Genera la matriz de celdas para un mes de 7 columnas (Lunes a Domingo).
 * Incluye celdas vacías al inicio para preservar la alineación del día 1.
 * 
 * @param {number} year
 * @param {number} monthIndex (0 a 11)
 * @returns {Array<{ dia: number|null, fechaStr: string|null, esVacio: boolean }>}
 */
export function generarMatrizMes(year, monthIndex) {
  const offsetInicial = obtenerPrimerDiaSemana(year, monthIndex);
  const totalDias = obtenerDiasEnMes(year, monthIndex);

  const celdas = [];

  // 1. Celdas vacías previas al día 1
  for (let i = 0; i < offsetInicial; i += 1) {
    celdas.push({
      dia: null,
      fechaStr: null,
      esVacio: true,
    });
  }

  // 2. Días reales del mes
  const mesPadded = String(monthIndex + 1).padStart(2, '0');
  for (let dia = 1; dia <= totalDias; dia += 1) {
    const diaPadded = String(dia).padStart(2, '0');
    celdas.push({
      dia,
      fechaStr: `${year}-${mesPadded}-${diaPadded}`,
      esVacio: false,
    });
  }

  return celdas;
}

/**
 * Formatea una fecha 'YYYY-MM-DD' a texto legible en español.
 * Ej: "Lunes, 12 de Mayo de 2026"
 * @param {string} fechaStr
 * @returns {string}
 */
export function formatearFechaLegible(fechaStr) {
  if (!fechaStr) return '';
  const { anio, monthIndex, dia } = parsearFechaLocal(fechaStr);
  const fechaObj = new Date(anio, monthIndex, dia);
  const indiceDiaSemana = (fechaObj.getDay() + 6) % 7;

  const nombreDia = DIAS_SEMANA_COMPLETOS[indiceDiaSemana] || '';
  const nombreMes = NOMBRES_MESES_COMPLETOS[monthIndex] || '';

  return `${nombreDia}, ${dia} de ${nombreMes} de ${anio}`;
}

/**
 * Determina en O(1) si una fecha es futura comparada con la fecha de hoy.
 * @param {string} fechaStr
 * @param {string} fechaHoyStr
 * @returns {boolean}
 */
export function esFechaFutura(fechaStr, fechaHoyStr) {
  if (!fechaStr || !fechaHoyStr) return false;
  return fechaStr > fechaHoyStr;
}

/** YYYY-MM-DD que existe en el calendario local (rechaza 2026-02-30 o 2026-13-01). */
export function esFechaValida(fecha) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(fecha));
  if (!m) return false;
  return obtenerFechaLocal(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))) === fecha;
}

/**
 * Spec 146: fecha «YYYY-MM-DD» como la diría una persona, para los prompts y textos de la IA:
 * «domingo 29 de noviembre» (con « de 2025» solo si el año no es el actual). Si no es una fecha válida,
 * devuelve el valor tal cual.
 * @param {string} fechaStr
 * @param {string} [hoyStr] - «YYYY-MM-DD» de referencia para el año (por defecto, hoy local)
 */
export function fechaLegibleIA(fechaStr, hoyStr = obtenerFechaLocal(), { diaSemana = true } = {}) {
  if (!esFechaValida(fechaStr)) return fechaStr;
  const { anio, monthIndex, dia } = parsearFechaLocal(fechaStr);
  const nombreDia = DIAS_SEMANA_COMPLETOS[(new Date(anio, monthIndex, dia).getDay() + 6) % 7].toLowerCase();
  const mes = NOMBRES_MESES_COMPLETOS[monthIndex].toLowerCase();
  const anioHoy = Number(String(hoyStr).slice(0, 4));
  // Spec 147: sin día de la semana (fecha de nacimiento), siempre con año.
  if (!diaSemana) return `${dia} de ${mes} de ${anio}`;
  return `${nombreDia} ${dia} de ${mes}${anio !== anioHoy ? ` de ${anio}` : ''}`;
}

/** Spec 146: cambia cada fecha «YYYY-MM-DD» válida de un texto de la IA por su forma legible; lo demás queda igual. */
export function humanizarFechasISO(texto, hoyStr = obtenerFechaLocal()) {
  if (typeof texto !== 'string') return texto;
  // Sin lookbehind: Safari < 16.4 (PWA en iOS viejo) no lo soporta y rompería la carga del módulo.
  return texto.replace(/(^|\D)(\d{4}-\d{2}-\d{2})(?!\d)/g, (_, pre, f) => pre + fechaLegibleIA(f, hoyStr));
}

// Spec 147: claves que no se tocan en la red general: fechas como dato y ecos de lo que escribió el usuario,
// que la app compara con lo enviado al validar (materia, tema, ejercicio, nombre).
const CLAVE_SIN_HUMANIZAR = /^(fecha|materia$|tema$|ejercicio$|nombre$)/i;

/**
 * Spec 147: red general para las respuestas JSON de la IA. Copia el valor cambiando las fechas «YYYY-MM-DD» de cada
 * texto por su forma legible, a cualquier profundidad (máx. 8). No lanza nunca: lo que no sabe recorrer lo devuelve igual.
 * Spec 264: también las tildes (`conTildes`).
 */
export function humanizarFechasEnRespuesta(valor, hoyStr = obtenerFechaLocal(), profundidad = 0) {
  try {
    if (typeof valor === 'string') return conTildes(cifrasEnTexto(humanizarFechasISO(valor, hoyStr)));
    if (!valor || typeof valor !== 'object' || profundidad >= 8) return valor;
    if (Array.isArray(valor)) return valor.map((v) => humanizarFechasEnRespuesta(v, hoyStr, profundidad + 1));
    if (Object.getPrototypeOf(valor) !== Object.prototype) return valor;
    return Object.fromEntries(
      Object.entries(valor).map(([k, v]) => [k, CLAVE_SIN_HUMANIZAR.test(k) ? v : humanizarFechasEnRespuesta(v, hoyStr, profundidad + 1)])
    );
  } catch {
    return valor;
  }
}
