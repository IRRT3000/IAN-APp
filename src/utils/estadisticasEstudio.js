/**
 * Estadísticas de Estudio (Spec 033, RF-2). Lógica pura con fechas locales.
 */
import { esFechaValida, obtenerFechaLocal } from './dateUtilsLocal';
import { sumarDias } from './tendenciaPeso';

/** Lunes de la semana de `fecha` (semana de lunes a domingo). */
export function inicioSemana(fecha) {
  const [a, m, d] = String(fecha).split('-').map(Number);
  const dia = new Date(a, m - 1, d);
  const desdeLunes = (dia.getDay() + 6) % 7;
  return obtenerFechaLocal(new Date(a, m - 1, d - desdeLunes));
}

/** Sesión con fecha válida no futura y minutos finitos positivos. */
export const sesionValida = (s, hoy) =>
  s && esFechaValida(s.fecha) && s.fecha <= hoy && Number.isFinite(Number(s.minutos)) && Number(s.minutos) > 0;

/** Minutos por semana, de la más antigua a la actual (la última). Semanas sin sesiones valen 0. */
export function minutosPorSemana(sesiones, hoy = obtenerFechaLocal(), semanas = 8) {
  const actual = inicioSemana(hoy);
  const inicios = Array.from({ length: semanas }, (_, i) => sumarDias(actual, -7 * (semanas - 1 - i)));
  const minutos = new Map(inicios.map((inicio) => [inicio, 0]));
  (Array.isArray(sesiones) ? sesiones : []).forEach((s) => {
    if (!sesionValida(s, hoy)) return;
    const inicio = inicioSemana(s.fecha);
    if (minutos.has(inicio)) minutos.set(inicio, minutos.get(inicio) + Number(s.minutos));
  });
  return inicios.map((inicio) => ({ inicio, minutos: minutos.get(inicio) }));
}

/** Spec 107 (RF-9): lunes de la semana del registro válido más antiguo, o null si no hay ninguno. */
export function primeraSemanaConDatos(sesiones, hoy = obtenerFechaLocal()) {
  const validas = (Array.isArray(sesiones) ? sesiones : []).filter((s) => sesionValida(s, hoy));
  if (validas.length === 0) return null;
  const masAntigua = validas.reduce((min, s) => (s.fecha < min ? s.fecha : min), validas[0].fecha);
  return inicioSemana(masAntigua);
}

/** Minutos y sesiones por materia en los últimos `dias` días contando hoy, de mayor a menor. */
export function minutosPorMateria(sesiones, hoy = obtenerFechaLocal(), dias = 30) {
  const desde = sumarDias(hoy, -(dias - 1));
  const porMateria = new Map();
  (Array.isArray(sesiones) ? sesiones : []).forEach((s) => {
    if (!sesionValida(s, hoy) || s.fecha < desde) return;
    const id = String(s.materiaId ?? '');
    const previo = porMateria.get(id) ?? { materiaId: id, minutos: 0, sesiones: 0 };
    porMateria.set(id, { ...previo, minutos: previo.minutos + Number(s.minutos), sesiones: previo.sesiones + 1 });
  });
  return [...porMateria.values()].sort(
    (x, y) => y.minutos - x.minutos || (x.materiaId < y.materiaId ? -1 : x.materiaId > y.materiaId ? 1 : 0)
  );
}

/**
 * Media semanal redondeada: suma de las semanas (con ceros y la actual incompleta) entre su número.
 * Spec 107 (RF-9, D4): con `desde` (lunes de la primera semana con datos) solo cuentan las semanas desde
 * esa; las de antes de empezar a usar Estudio no bajan la media.
 */
export function mediaSemanal(semanas, { desde } = {}) {
  const todas = Array.isArray(semanas) ? semanas : [];
  const lista = typeof desde === 'string' && desde ? todas.filter((x) => x.inicio >= desde) : todas;
  if (lista.length === 0) return 0;
  return Math.round(lista.reduce((a, x) => a + x.minutos, 0) / lista.length);
}

/** «45 min», «2 h», «2 h 15 min». */
export function formatearDuracion(minutos) {
  const total = Math.max(0, Math.round(Number(minutos) || 0));
  const h = Math.floor(total / 60);
  const min = total % 60;
  if (h === 0) return `${min} min`;
  return min === 0 ? `${h} h` : `${h} h ${min} min`;
}

/** Versión para el lector de pantalla: «1 hora 5 minutos», «45 minutos». */
export function formatearDuracionLarga(minutos) {
  const total = Math.max(0, Math.round(Number(minutos) || 0));
  const h = Math.floor(total / 60);
  const min = total % 60;
  const textoH = h === 1 ? '1 hora' : `${h} horas`;
  const textoMin = min === 1 ? '1 minuto' : `${min} minutos`;
  if (h === 0) return textoMin;
  return min === 0 ? textoH : `${textoH} ${textoMin}`;
}
