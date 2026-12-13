import { esFechaValida, obtenerFechaLocal } from './dateUtilsLocal';

export function fechaDeBorrador(borrador, hoy) {
  const { fecha, iniciadoEn } = borrador ?? {};
  if (esFechaValida(fecha) && fecha <= hoy) return fecha;
  if (!Number.isFinite(iniciadoEn) || iniciadoEn <= 0) return null;

  const inicio = new Date(iniciadoEn);
  if (!Number.isFinite(inicio.getTime())) return null;
  const dia = obtenerFechaLocal(inicio);
  return esFechaValida(dia) && dia <= hoy ? dia : null;
}
