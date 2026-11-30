/**
 * Semanas navegables de la tira semanal (Spec 098). Lógica pura con fechas locales YYYY-MM-DD:
 * aritmética con componentes de fecha local, sin pasar nunca por UTC (CLAUDE.md).
 * Spec 141: la ventana visible es la semana de lunes a domingo que empieza en `lunesDe(hoy) − 7k`;
 * `k` sale de la fecha elegida. Los días de la semana actual posteriores a hoy son futuros.
 */
import { esFechaValida, NOMBRES_MESES, NOMBRES_MESES_COMPLETOS } from './dateUtilsLocal';
import { diasEntre, sumarDias } from './tendenciaPeso';

export const MAX_SEMANAS_ATRAS = 52;

/** Spec 141: el lunes (YYYY-MM-DD) de la semana que contiene `fecha`, con componentes de fecha local. */
export function lunesDe(fecha) {
  const [a, m, d] = String(fecha).split('-').map(Number);
  return sumarDias(fecha, -((new Date(a, m - 1, d).getDay() + 6) % 7));
}

/** Semanas completas entre el lunes de `fecha` y el de `hoy` (0 a 52). Una fecha futura o inválida da 0. */
export function semanasAtras(fecha, hoy) {
  if (!esFechaValida(fecha) || !esFechaValida(hoy) || fecha > hoy) return 0;
  return Math.min(Math.floor(diasEntre(lunesDe(fecha), lunesDe(hoy)) / 7), MAX_SEMANAS_ATRAS);
}

/** Spec 141: las 7 fechas (lunes a domingo) de la semana que empieza en `lunesDe(hoy) − 7k`. */
export function diasDeVentana(hoy, k = 0) {
  const kSeguro = Math.max(0, Math.min(MAX_SEMANAS_ATRAS, Math.floor(Number(k) || 0)));
  const lunes = sumarDias(lunesDe(hoy), -7 * kSeguro);
  return Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
}

/** Fecha válida, no futura y desde el lunes de hace 52 semanas (Spec 141). */
export function fechaPermitida(fecha, hoy) {
  if (!esFechaValida(fecha) || !esFechaValida(hoy)) return false;
  if (fecha > hoy) return false;
  return fecha >= sumarDias(lunesDe(hoy), -7 * MAX_SEMANAS_ATRAS);
}

/** Spec 141: el día que se elige al ir a la semana `k`: hoy en la actual y el domingo en las pasadas. */
export function diaMasRecienteDeSemana(hoy, k) {
  const kSeguro = Math.max(0, Math.min(MAX_SEMANAS_ATRAS, Math.floor(Number(k) || 0)));
  if (kSeguro === 0) return hoy;
  return sumarDias(lunesDe(hoy), 6 - 7 * kSeguro);
}

const partes = (fecha) => {
  const [anio, mes, dia] = String(fecha).split('-').map(Number);
  return { anio, mes, dia };
};

const extremos = (dias, hoy) => {
  const ini = partes(dias[0]);
  const fin = partes(dias[dias.length - 1]);
  const anioHoy = partes(hoy).anio;
  const conAnio = ini.anio !== fin.anio || ini.anio !== anioHoy;
  return { ini, fin, conAnio, cruzaAnio: ini.anio !== fin.anio };
};

/** «16 – 22 nov», «26 oct – 1 nov», «29 dic 2025 – 4 ene 2026». */
export function textoRango(dias, hoy) {
  if (!Array.isArray(dias) || dias.length === 0) return '';
  const { ini, fin, conAnio, cruzaAnio } = extremos(dias, hoy);
  const mesCorto = (m) => NOMBRES_MESES[m - 1].toLowerCase();
  const finTxt = `${fin.dia} ${mesCorto(fin.mes)}${conAnio ? ` ${fin.anio}` : ''}`;
  if (ini.mes === fin.mes && !cruzaAnio) return `${ini.dia} – ${finTxt}`;
  const iniTxt = `${ini.dia} ${mesCorto(ini.mes)}${cruzaAnio ? ` ${ini.anio}` : ''}`;
  return `${iniTxt} – ${finTxt}`;
}

/** «Del 16 al 22 de noviembre», «Del 26 de octubre al 1 de noviembre», con año si hace falta. */
export function textoRangoLeido(dias, hoy) {
  if (!Array.isArray(dias) || dias.length === 0) return '';
  const { ini, fin, conAnio, cruzaAnio } = extremos(dias, hoy);
  const mesLargo = (m) => NOMBRES_MESES_COMPLETOS[m - 1].toLowerCase();
  const finTxt = `${fin.dia} de ${mesLargo(fin.mes)}${conAnio ? ` de ${fin.anio}` : ''}`;
  if (ini.mes === fin.mes && !cruzaAnio) return `Del ${ini.dia} al ${finTxt}`;
  const iniTxt = `${ini.dia} de ${mesLargo(ini.mes)}${cruzaAnio ? ` de ${ini.anio}` : ''}`;
  return `Del ${iniTxt} al ${finTxt}`;
}
