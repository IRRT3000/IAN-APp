/**
 * Fecha legible de un respaldo (Spec 106, RF-8). Lógica pura, sin `new Date('YYYY-MM-DD')`.
 */
import { NOMBRES_MESES_COMPLETOS } from './dateUtilsLocal';

const FORMATO_CREADO = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})$/;

/** «2026-11-29 10:53» → «29 de noviembre de 2026 a las 10:53». Un texto raro se devuelve igual. */
export function textoCreadoRespaldo(creado) {
  const texto = String(creado ?? '');
  const m = FORMATO_CREADO.exec(texto.trim());
  if (!m) return texto;
  const mes = Number(m[2]);
  const dia = Number(m[3]);
  const hora = Number(m[4]);
  const minutos = Number(m[5]);
  const nombreMes = NOMBRES_MESES_COMPLETOS[mes - 1];
  if (!nombreMes || dia < 1 || dia > 31 || hora > 23 || minutos > 59) return texto;
  return `${dia} de ${nombreMes.toLowerCase()} de ${m[1]} a las ${hora}:${m[5]}`;
}
