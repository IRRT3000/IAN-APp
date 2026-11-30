/**
 * Spec 119: hoja de cálculo (CSV) de un mes. Lógica pura.
 * Coma como separador, punto decimal, BOM UTF-8 y saltos `\r\n`. Sin fotos, notas de ejercicio ni apuntes.
 */
import { esCardio } from './cardio';
import { nombreCanonicoEjercicio } from './nombresEjercicio';
import { esDelMes, nombreMateria } from './informeMes';
import { sufijoDetalleSerie } from './tipoSerie';

export const BOM = '﻿';
export const CABECERA_CSV = ['fecha', 'area', 'detalle', 'valor', 'unidad'];
const ORDEN_AREAS = ['fuerza', 'cardio', 'comida', 'agua', 'peso', 'animo', 'sueno', 'estudio'];

/**
 * Una celda. Los números se escriben con punto (`String(n)`). Un texto que empieza por `= + - @`, tabulador
 * o retorno lleva `'` delante (fórmulas inyectadas); con coma, comillas o saltos va entre comillas dobles.
 */
export function celda(valor) {
  if (typeof valor === 'number') return Number.isFinite(valor) ? String(valor) : '';
  let texto = String(valor ?? '');
  if (/^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
  return /[",\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

const numero = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const lista = (v) => (Array.isArray(v) ? v : []);
const mapa = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const nombreEjercicio = (r) => String(nombreCanonicoEjercicio(String(r?.ejercicio ?? '').trim()) ?? '').trim();

function filasEntrenos(entrenamientos, mes) {
  const filas = [];
  lista(entrenamientos)
    .filter((r) => esDelMes(r?.fecha, mes))
    .forEach((r) => {
      const nombre = nombreEjercicio(r);
      if (esCardio(r)) {
        const minutos = numero(r.minutos);
        if (minutos !== null) filas.push([r.fecha, 'cardio', nombre, minutos, 'min']);
        const km = numero(r.distanciaKm);
        if (km !== null && km > 0) filas.push([r.fecha, 'cardio', `${nombre} distancia`, km, 'km']);
        return;
      }
      const series = lista(r.seriesDetalle);
      if (series.length > 0) {
        // Spec 121: el detalle dice el tipo y la asistida («Dominadas serie 1 (asistida)»); el valor sigue siendo
        // el peso escrito.
        const corporal = r?.implemento === 'Corporal';
        series.forEach((s, i) => {
          const n = numero(s?.serie) ?? i + 1;
          const peso = numero(s?.peso) ?? 0;
          const reps = numero(s?.repeticiones) ?? 0;
          const detalle = `${nombre} serie ${n}${sufijoDetalleSerie(s, { corporal })}`;
          // Spec 126 (RF-7): una serie en segundos (plancha) va como «…,40,s».
          if (s?.segundos === true) filas.push([r.fecha, 'fuerza', detalle, reps, 's']);
          else filas.push([r.fecha, 'fuerza', detalle, `${peso} x ${reps}`, 'kg x reps']);
        });
        return;
      }
      const series0 = numero(r.series) ?? 0;
      const reps0 = numero(r.repeticiones) ?? 0;
      const peso0 = numero(r.peso) ?? 0;
      filas.push([r.fecha, 'fuerza', nombre, `${series0} x ${reps0} x ${peso0}`, 'series x reps x kg']);
    });
  return filas;
}

const filasComidas = (comidas, mes) =>
  lista(comidas)
    .filter((c) => esDelMes(c?.fecha, mes))
    .map((c) => [c.fecha, 'comida', String(c?.nombre ?? '').trim(), numero(c?.calorias) ?? 0, 'kcal']);

const filasAgua = (agua, mes) =>
  Object.entries(mapa(agua))
    .filter(([fecha, ml]) => esDelMes(fecha, mes) && (numero(ml) ?? 0) > 0)
    .map(([fecha, ml]) => [fecha, 'agua', '', Number(ml), 'ml']);

const filasPeso = (cambiosFisicos, mes) =>
  lista(cambiosFisicos)
    .filter((r) => esDelMes(r?.fecha, mes) && (numero(r?.pesoKg) ?? 0) > 0)
    .map((r) => ({ r, creadoEn: Number(r.creadoEn) || 0 }))
    .sort((a, b) => a.creadoEn - b.creadoEn)
    .map(({ r }) => [r.fecha, 'peso', '', Number(r.pesoKg), 'kg']);

function filasCheckins(checkins, mes) {
  const filas = [];
  Object.entries(mapa(checkins))
    .filter(([fecha]) => esDelMes(fecha, mes))
    .forEach(([fecha, c]) => {
      if (Number.isInteger(c?.animo)) filas.push([fecha, 'animo', '', c.animo, '1-5']);
      const h = numero(c?.suenoHoras);
      if (h !== null && h > 0) filas.push([fecha, 'sueno', '', h, 'h']);
    });
  return filas;
}

const filasEstudio = (sesiones, materias, mes) =>
  lista(sesiones)
    .filter((sesion) => esDelMes(sesion?.fecha, mes))
    .map((sesion) => ({ sesion, creadaEn: Number(sesion.creadaEn) || 0 }))
    .sort((a, b) => a.creadaEn - b.creadaEn)
    .map(({ sesion }) => {
      const materia = nombreMateria(materias, sesion.materiaId);
      const tema = String(sesion?.tema ?? '').trim();
      return [sesion.fecha, 'estudio', tema ? `${materia}: ${tema}` : materia, numero(sesion.minutos) ?? 0, 'min'];
    });

/**
 * Texto CSV del mes (CA-3). Una fila por registro, ordenadas por fecha y luego por área.
 * @param {{ mes: string, entrenamientos?: any[], comidas?: any[], agua?: object, cambiosFisicos?: any[],
 *   checkins?: object, sesionesEstudio?: any[], materias?: any[] }} entrada
 */
export function csvMes({ mes, entrenamientos, comidas, agua, cambiosFisicos, checkins, sesionesEstudio, materias } = {}) {
  const filas = [
    ...filasEntrenos(entrenamientos, mes),
    ...filasComidas(comidas, mes),
    ...filasAgua(agua, mes),
    ...filasPeso(cambiosFisicos, mes),
    ...filasCheckins(checkins, mes),
    ...filasEstudio(sesionesEstudio, materias, mes),
  ]
    .map((f, i) => ({ f, i }))
    .sort(
      (a, b) =>
        (a.f[0] < b.f[0] ? -1 : a.f[0] > b.f[0] ? 1 : 0) ||
        ORDEN_AREAS.indexOf(a.f[1]) - ORDEN_AREAS.indexOf(b.f[1]) ||
        a.i - b.i
    )
    .map(({ f }) => f);
  return `${BOM}${[CABECERA_CSV, ...filas].map((f) => f.map(celda).join(',')).join('\r\n')}\r\n`;
}
