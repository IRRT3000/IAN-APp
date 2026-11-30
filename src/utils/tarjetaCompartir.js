/**
 * Resumen del entreno de un día para la imagen que se comparte (Spec 085). Lógica pura.
 */
import { fechaEncabezado } from './etiquetasFecha';
import { normalizarNombre, resumirSeries, seriesCompletasDeRegistro, seriesDeRegistro } from './progresoEjercicio';
import { cuentaParaRecords, esSerieSegundos, pesoEfectivo, textoPesoSerie, textoSerie } from './tipoSerie';
import { formatearPesoSerie } from './formatoNumero';
import { soloFuerza } from './cardio';
import { nombreCanonicoEjercicio } from './nombresEjercicio';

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
