/**
 * Semana de entrenos frente a la meta (Spec 034, RF-3). Lógica pura con fechas locales.
 */
import { esFechaValida } from './dateUtilsLocal';
import { inicioSemana } from './estadisticasEstudio';
import { sumarDias } from './tendenciaPeso';
import { conNumero } from './plural';

export const META_POR_DEFECTO = 3;
export const METAS_VALIDAS = [1, 2, 3, 4, 5, 6, 7];
export const esMetaValida = (n) => METAS_VALIDAS.includes(n);

const INICIALES = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
export const NOMBRES_DIA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

/** Fechas únicas con al menos un entrenamiento. */
export function fechasEntreno(entrenamientos) {
  return [
    ...new Set(
      (Array.isArray(entrenamientos) ? entrenamientos : [])
        .map((e) => String(e?.fecha ?? ''))
        .filter((f) => esFechaValida(f))
    ),
  ];
}

/**
 * @returns {{ dias: Array<{ fecha, inicial, nombre, entreno, esHoy, futuro }>, diasEntrenados: number,
 *   meta: number, restantes: number, cumplida: boolean }}
 */
export function resumenSemanaEntrenos(entrenamientos, hoy, metaPedida) {
  const meta = esMetaValida(metaPedida) ? metaPedida : META_POR_DEFECTO;
  const conEntreno = new Set(fechasEntreno(entrenamientos));
  const lunes = inicioSemana(hoy);
  const dias = INICIALES.map((inicial, i) => {
    const fecha = sumarDias(lunes, i);
    return {
      fecha,
      inicial,
      nombre: NOMBRES_DIA[i],
      entreno: fecha <= hoy && conEntreno.has(fecha),
      esHoy: fecha === hoy,
      futuro: fecha > hoy,
    };
  });
  const diasEntrenados = dias.filter((d) => d.entreno).length;
  return {
    dias,
    diasEntrenados,
    meta,
    restantes: Math.max(0, meta - diasEntrenados),
    cumplida: diasEntrenados >= meta,
  };
}

/**
 * Fila «Semana» de Entrenos (Spec 111, RF-7, D2). Con la meta alcanzada o superada no se dice «4/3».
 * @param {{ dias: number, meta: number }} datos
 * @returns {{ visible: string, leido: string }}
 */
export function textoSemana({ dias, meta } = {}) {
  const d = Math.max(0, Math.floor(Number(dias) || 0));
  const m = Math.max(0, Math.floor(Number(meta) || 0));
  if (m > 0 && d >= m) {
    const cuantos = conNumero(d, 'día', 'días');
    return { visible: `Meta cumplida · ${cuantos}`, leido: `Esta semana: meta cumplida, ${cuantos}` };
  }
  return { visible: `Semana ${d}/${m}`, leido: `Esta semana: ${d} de ${conNumero(m, 'día', 'días')}` };
}

