/**
 * Recordatorio diario local (Spec 087). Lógica pura: hora habitual y plan de avisos de los próximos días.
 * Fechas locales YYYY-MM-DD; `fechaHora` se construye con componentes locales, nunca desde texto.
 */
import { esFechaValida } from './dateUtilsLocal';
import { diasEntre, sumarDias } from './tendenciaPeso';

export const HORA_POR_DEFECTO = 20;
export const HORA_AUTO_MIN = 8;
export const HORA_AUTO_MAX = 22;
export const HORA_MIN = 6;
export const HORA_MAX = 23;
export const DIAS_PROGRAMADOS = 7;
export const MIN_MUESTRAS = 5;
export const DIAS_VENTANA = 14;
export const PREFIJO_ID = 'ixn-recordatorio-';

export const FRASES = [
  '¿Cómo fue tu día? Un registro rápido basta.',
  'Anota lo que hiciste hoy, aunque sea poco.',
  'Un minuto para registrar tu día.',
  '¿Entrenaste, comiste o estudiaste? Déjalo anotado.',
  'Lo que registras hoy te ayuda a ver tu progreso.',
  'Tu día cuenta. Regístralo cuando puedas.',
  'Un vaso de agua o una comida ya es un buen registro.',
];

const acotar = (n, min, max) => Math.min(max, Math.max(min, n));

/** Hora válida fijada por el usuario (entero 6–23) o null. */
export const horaValida = (h) => (Number.isInteger(h) && h >= HORA_MIN && h <= HORA_MAX ? h : null);

/**
 * Mediana de las horas locales de registro (`creadoEn`) de los últimos 14 días (por `fecha`), con 5 o más
 * muestras; si no, 20. Acotada a 8–22.
 */
export function horaHabitual(registros, hoy) {
  if (!Array.isArray(registros) || !esFechaValida(String(hoy ?? ''))) return HORA_POR_DEFECTO;
  const horas = registros
    .filter((r) => {
      if (!esFechaValida(r?.fecha) || r.fecha > hoy) return false;
      return diasEntre(r.fecha, hoy) < DIAS_VENTANA && Number.isFinite(Number(r?.creadoEn)) && Number(r.creadoEn) > 0;
    })
    .map((r) => new Date(Number(r.creadoEn)).getHours())
    .sort((a, b) => a - b);
  if (horas.length < MIN_MUESTRAS) return HORA_POR_DEFECTO;
  const mitad = Math.floor(horas.length / 2);
  const mediana = horas.length % 2 ? horas[mitad] : Math.round((horas[mitad - 1] + horas[mitad]) / 2);
  return acotar(mediana, HORA_AUTO_MIN, HORA_AUTO_MAX);
}

/** La hora fijada (si es válida) o la habitual. */
export const horaEfectiva = (hora, registros, hoy) => horaValida(hora) ?? horaHabitual(registros, hoy);

/** Frase determinista por fecha: rota cada día y no cambia al reprogramar (Spec 118: también los hábitos). */
export const fraseDe = (fecha, frases = FRASES) => {
  const [a, m, d] = fecha.split('-').map(Number);
  return frases[(a * 372 + m * 31 + d) % frases.length];
};

/** «20:00». */
export const textoHora = (h) => `${String(h).padStart(2, '0')}:00`;

/**
 * Avisos de hoy y los 6 días siguientes a `hora` en punto. Hoy se omite si ya hay actividad o la hora pasó.
 * @returns {Array<{ id: string, fecha: string, fechaHora: Date, cuerpo: string }>}
 */
export function planRecordatorios({ hoy, ahora, hora, hayActividadHoy }) {
  if (!esFechaValida(String(hoy ?? '')) || !(ahora instanceof Date) || horaValida(hora) === null) return [];
  const plan = [];
  for (let i = 0; i < DIAS_PROGRAMADOS; i += 1) {
    const fecha = sumarDias(hoy, i);
    const [a, m, d] = fecha.split('-').map(Number);
    const fechaHora = new Date(a, m - 1, d, hora, 0, 0, 0);
    if (i === 0 && (hayActividadHoy || fechaHora <= ahora)) continue;
    plan.push({ id: `${PREFIJO_ID}${fecha}`, fecha, fechaHora, cuerpo: fraseDe(fecha) });
  }
  return plan;
}
