/**
 * Evolución del peso corporal a partir de los registros de Cambio Físico (Spec 032, RF-1).
 * Lógica pura: fechas locales YYYY-MM-DD comparadas como texto, sin toISOString ni new Date('YYYY-MM-DD').
 */
import { obtenerFechaLocal } from './dateUtilsLocal';

export const PESO_MINIMO_VALIDO = 20;
export const PESO_MAXIMO_VALIDO = 400;

const FORMATO_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;

const redondear1 = (n) => Math.round(n * 10) / 10;

/** YYYY-MM-DD que existe en el calendario (rechaza 2026-02-30 o 2026-13-01). */
export function esFechaValida(fecha) {
  const m = FORMATO_FECHA.exec(String(fecha));
  if (!m) return false;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return obtenerFechaLocal(d) === fecha;
}

/** Fecha local `dias - 1` días antes de `hoy` (incluida), o null si `dias` no limita. */
export function fechaInicioRango(hoy, dias) {
  const d = Math.floor(Number(dias));
  if (!Number.isFinite(d) || d <= 0) return null;
  const m = FORMATO_FECHA.exec(String(hoy));
  if (!m) return null;
  const fecha = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) - (d - 1));
  return obtenerFechaLocal(fecha);
}

/**
 * Un punto por día ({ fecha, pesoKg }) en orden ascendente. En un día con varios registros vale el de mayor
 * `creadoEn`; si empatan, el primero de la lista (la lista guardada pone primero el más nuevo).
 * @param {Array<Object>} registros
 * @param {{ dias?: number, hoy?: string }} [opciones] dias = 0 es todo el historial.
 */
export function seriePeso(registros, { dias = 0, hoy = obtenerFechaLocal() } = {}) {
  if (!Array.isArray(registros)) return [];
  const inicio = fechaInicioRango(hoy, dias);
  const porDia = new Map();
  registros.forEach((registro) => {
    const fecha = String(registro?.fecha ?? '');
    if (!esFechaValida(fecha) || fecha > hoy) return;
    if (inicio && fecha < inicio) return;
    const peso = Number(registro?.pesoKg);
    if (!Number.isFinite(peso) || peso < PESO_MINIMO_VALIDO || peso > PESO_MAXIMO_VALIDO) return;
    const creadoEn = Number(registro?.creadoEn) || 0;
    const previo = porDia.get(fecha);
    if (!previo || creadoEn > previo.creadoEn) {
      porDia.set(fecha, { fecha, pesoKg: redondear1(peso), creadoEn });
    }
  });
  return [...porDia.values()]
    .sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0))
    .map(({ fecha, pesoKg }) => ({ fecha, pesoKg }));
}

/** Cifras del rango, o null sin puntos. */
export function resumenPeso(puntos) {
  if (!Array.isArray(puntos) || puntos.length === 0) return null;
  const pesos = puntos.map((p) => p.pesoKg);
  const inicial = pesos[0];
  const final = pesos[pesos.length - 1];
  return {
    inicial,
    final,
    cambio: redondear1(final - inicial),
    minimo: Math.min(...pesos),
    maximo: Math.max(...pesos),
  };
}

/** Como mucho `maximo` puntos repartidos de forma uniforme, siempre con el primero y el último. */
export function muestrearPuntos(puntos, maximo) {
  const lista = Array.isArray(puntos) ? puntos : [];
  const tope = Math.floor(Number(maximo));
  if (!Number.isFinite(tope) || tope < 2 || lista.length <= tope) return [...lista];
  const indices = new Set();
  for (let i = 0; i < tope; i += 1) {
    indices.add(Math.round((i * (lista.length - 1)) / (tope - 1)));
  }
  return [...indices].sort((a, b) => a - b).map((i) => lista[i]);
}
