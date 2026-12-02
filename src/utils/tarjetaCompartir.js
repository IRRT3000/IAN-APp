/**
 * Resumen del entreno de un día para la imagen que se comparte (Spec 085). Lógica pura.
 */
import { fechaEncabezado } from './etiquetasFecha';
import {
  indexarHistoriales,
  normalizarNombre,
  registroEsRecord,
  resumirSeries,
  seriesCompletasDeRegistro,
  seriesDeRegistro,
} from './progresoEjercicio';
import { cuentaParaRecords, esSerieSegundos, pesoEfectivo, textoPesoSerie, textoSerie } from './tipoSerie';
import { formatearPesoSerie } from './formatoNumero';
import { soloFuerza } from './cardio';
import { nombreCanonicoEjercicio } from './nombresEjercicio';
import { fechaLegibleIA, obtenerFechaLocal } from './dateUtilsLocal';

export const NOMBRE_APP = 'IXN';
export const MAX_FILAS_COMPARTIR = 6;

/**
 * «100 kg × 8», «× 15» sin peso o «3 series» si no hay ninguna serie válida. Spec 121: la mejor serie sale de las que
 * cuentan para los récords; en peso corporal se escribe «Mi peso × 12», «Mi peso + 10 kg × 8» o «Mi peso − 20 kg × 8»
 * (Spec 142). Recibe los
 * registros de un mismo ejercicio del día (una superserie guarda uno por ronda).
 */
function detalleMejorSerie(registros) {
  const registro = registros[0];
  const corporal = registro?.implemento === 'Corporal';
  const candidatas = registros
    .flatMap((r) => seriesCompletasDeRegistro(r))
    .filter(cuentaParaRecords)
    .map((s) => ({
      peso: pesoEfectivo(s),
      repeticiones: s.repeticiones,
      ...(esSerieSegundos(s) ? { segundos: true } : {}),
      original: s,
    }));
  const { mejorSerie } = resumirSeries(candidatas);
  // Spec 126 (RF-7): una plancha se resume con su serie más larga, «40 s».
  if (mejorSerie?.segundos === true && mejorSerie.repeticiones > 0) return textoSerie(mejorSerie.original).texto;
  if (corporal && mejorSerie && mejorSerie.repeticiones > 0) {
    return `${textoPesoSerie(mejorSerie.original, { corporal })} × ${mejorSerie.repeticiones}`;
  }
  if (mejorSerie && mejorSerie.peso > 0 && mejorSerie.repeticiones > 0) {
    return `${formatearPesoSerie(mejorSerie.peso)} kg × ${mejorSerie.repeticiones}`;
  }
  if (mejorSerie && mejorSerie.repeticiones > 0) return `× ${mejorSerie.repeticiones}`;
  const n = registros.reduce((acc, r) => acc + (Number(r?.series) || 0), 0);
  return n === 1 ? '1 serie' : `${n} series`;
}

/**
 * @param {{ registros: Array, idsRecord?: Set }} datos registros del día, en el orden de la lista
 * @returns {{ ejercicios, series, volumen, filas: Array<{ id, nombre, detalle, record }>, restantes }}
 */
export function resumenParaCompartir({ registros, idsRecord } = {}) {
  // Spec 097: compartir es solo de fuerza.
  const lista = soloFuerza(registros);
  const records = idsRecord instanceof Set ? idsRecord : new Set();
  // Mismas cuentas que el resumen del día de Entrenos.
  const series = lista.reduce((acc, r) => acc + (Number(r?.series) || 0), 0);
  const volumen = lista.reduce(
    (acc, r) => acc + seriesDeRegistro(r).reduce((v, s) => v + s.peso * s.repeticiones, 0),
    0
  );
  // Spec 121: un ejercicio cuenta una vez por nombre canónico (una superserie guarda un registro por ronda).
  const grupos = [];
  const porClave = new Map();
  lista.forEach((r, i) => {
    const clave = normalizarNombre(r?.ejercicio) || `sin-nombre-${i}`;
    if (!porClave.has(clave)) {
      const grupo = [];
      porClave.set(clave, grupo);
      grupos.push(grupo);
    }
    porClave.get(clave).push(r);
  });
  const filas = grupos.slice(0, MAX_FILAS_COMPARTIR).map((regs) => ({
    id: regs[0]?.id,
    nombre: String(nombreCanonicoEjercicio(regs[0]?.ejercicio) ?? '').trim() || 'Ejercicio',
    detalle: detalleMejorSerie(regs),
    record: regs.some((r) => records.has(r?.id)),
  }));
  return {
    ejercicios: grupos.length,
    series,
    volumen,
    filas,
    restantes: Math.max(0, grupos.length - MAX_FILAS_COMPARTIR),
  };
}

/** «+1 ejercicio más» / «+3 ejercicios más». */
export const textoRestantes = (n) => (n === 1 ? '+1 ejercicio más' : `+${n} ejercicios más`);

/** «Sábado, 28 de noviembre de 2026» (fecha local, sin `new Date("YYYY-MM-DD")`). */
export const fechaTarjeta = (fecha) => {
  // Spec 111: el año se añade siempre aquí, así que el encabezado se pide sin año (misma fecha como «hoy»).
  const encabezado = fechaEncabezado(fecha, fecha);
  return encabezado ? `${encabezado} de ${String(fecha).slice(0, 4)}` : '';
};

/**
 * Spec 148: datos de la sesión para la tarjeta del análisis. `ejercicios` son los nombres canónicos (uno por
 * ejercicio, en el orden del día) y `records` los ejercicios que superan a los días anteriores, con su peso máximo.
 * @returns {{ ejercicios: string[], records: Array<{ ejercicio: string, peso: number }> }}
 */
export function datosSesionParaCompartir({ registros, entrenamientos } = {}) {
  const lista = soloFuerza(registros);
  const indice = indexarHistoriales(entrenamientos);
  const ejercicios = [];
  const vistos = new Set();
  const records = new Map();
  lista.forEach((r) => {
    const nombre = String(nombreCanonicoEjercicio(r?.ejercicio) ?? '').trim() || 'Ejercicio';
    const clave = normalizarNombre(r?.ejercicio) || nombre;
    if (!vistos.has(clave)) {
      vistos.add(clave);
      ejercicios.push(nombre);
    }
    if (!registroEsRecord(entrenamientos, r, indice)) return;
    const peso = resumirSeries(seriesDeRegistro(r)).pesoMaximo;
    if (!(records.get(clave)?.peso >= peso)) records.set(clave, { ejercicio: nombre, peso });
  });
  return { ejercicios, records: [...records.values()] };
}

/** Spec 148: el récord de mayor peso («Récord · Sentadilla 70 kg») o null. */
export const textoRecordCompartir = (records) => {
  const mejor = (Array.isArray(records) ? records : []).reduce(
    (m, r) => (r && r.peso > 0 && (!m || r.peso > m.peso) ? r : m),
    null
  );
  return mejor ? `Récord · ${mejor.ejercicio} ${formatearPesoSerie(mejor.peso)} kg` : null;
};

/** Spec 148: con un ejercicio, su nombre; con varios, «Sesión de hoy · N ejercicios» («Sesión · N…» otro día). */
export const tituloSesionCompartir = (ejercicios, fecha, hoy = obtenerFechaLocal()) => {
  const n = Array.isArray(ejercicios) ? ejercicios.length : 0;
  if (n === 1) return ejercicios[0];
  const base = fecha === hoy ? 'Sesión de hoy' : 'Sesión';
  return n > 1 ? `${base} · ${n} ejercicios` : base;
};

/** Spec 148: «Martes 1 de diciembre» con `fechaLegibleIA` (Spec 146), con mayúscula inicial. */
export const fechaCompartirAnalisis = (fecha, hoy = obtenerFechaLocal()) => {
  const texto = String(fechaLegibleIA(fecha, hoy) ?? '');
  return texto ? texto.charAt(0).toUpperCase() + texto.slice(1) : '';
};
