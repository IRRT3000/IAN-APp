/**
 * Progreso por ejercicio: 1RM estimado, historial por día y récords (Spec 030, RF-1).
 * Lógica pura: sin AsyncStorage ni objetos Date (las fechas son cadenas locales YYYY-MM-DD).
 */

import { esFechaValida } from './dateUtilsLocal';
import { esCardio } from './cardio';
import { formatearDecimal } from './formatoNumero';
import { nombreCanonicoEjercicio, normalizarTextoEjercicio } from './nombresEjercicio';
import { cuentaParaRecords, esSerieSegundos, opcionalesValidos, pesoEfectivo } from './tipoSerie';

export const REPS_MAX_1RM = 12;

const FECHA_VALIDA = /^\d{4}-\d{2}-\d{2}$/;

/** Número no negativo desde número o texto con coma o punto. NaN o negativos → 0. */
export const aNumero = (valor) => {
  const n = typeof valor === 'number' ? valor : Number(String(valor ?? '').replace(',', '.').trim());
  return Number.isFinite(n) && n > 0 ? n : 0;
};

const redondearMedio = (x) => Math.round(x * 2) / 2;

/** Fórmula de Epley, redondeada a 0,5 kg. 0 si no hay peso, reps o si reps > 12. */
export function estimar1RM(peso, reps) {
  const p = aNumero(peso);
  const r = Math.floor(aNumero(reps));
  if (p <= 0 || r <= 0 || r > REPS_MAX_1RM) return 0;
  if (r === 1) return p;
  return redondearMedio(p * (1 + r / 30));
}

/**
 * Clave de agrupación: sin acentos, mayúsculas ni espacios dobles. Spec 112 (B1): un nombre viejo del
 * catálogo («Flexiones de pecho (Push-ups)») da la misma clave que el actual («Flexiones de pecho»).
 */
// Spec 128 (RF-1): cachés de funciones puras. Mismo resultado; solo se evita repetir el trabajo.
export const MAX_CACHE_NOMBRES = 5000;
const cacheNombres = new Map();
const cacheIndices = new WeakMap();
export const __reiniciarCachesParaTests = () => {
  cacheNombres.clear();
};
export const __tamanoCacheNombresParaTests = () => cacheNombres.size;

export function normalizarNombre(nombre) {
  // Las claves de texto se guardan tal cual; el resto (null, números…) se calcula sin caché.
  if (typeof nombre !== 'string') return normalizarTextoEjercicio(nombreCanonicoEjercicio(nombre));
  const guardado = cacheNombres.get(nombre);
  if (guardado !== undefined) return guardado;
  const resultado = normalizarTextoEjercicio(nombreCanonicoEjercicio(nombre));
  if (cacheNombres.size >= MAX_CACHE_NOMBRES) cacheNombres.clear();
  cacheNombres.set(nombre, resultado);
  return resultado;
}

/**
 * Spec 121 (B1): todas las series de un registro como números, con sus opcionales válidos (`tipo`, `rpe`,
 * `asistida`). El legado se expande a `series` series idénticas. La usan la edición, «Repetir», los
 * placeholders, `rellenarSerie`, `rutinaDesdeRegistros` y los textos.
 */
export function seriesCompletasDeRegistro(registro) {
  // Spec 097: el cardio no tiene series (defensa además de los filtros de cada consumidor).
  if (esCardio(registro)) return [];
  if (Array.isArray(registro?.seriesDetalle) && registro.seriesDetalle.length > 0) {
    const corporal = registro?.implemento === 'Corporal';
    return registro.seriesDetalle.map((s) => ({
      peso: aNumero(s?.peso),
      repeticiones: Math.floor(aNumero(s?.repeticiones)),
      ...opcionalesValidos(s, { corporal }),
    }));
  }
  const cantidad = Math.max(1, Math.floor(aNumero(registro?.series)));
  const serie = {
    peso: aNumero(registro?.peso),
    repeticiones: Math.floor(aNumero(registro?.repeticiones)),
  };
  return Array.from({ length: cantidad }, () => ({ ...serie }));
}

/**
 * Series de un registro para los cálculos (récords, 1RM, volumen, objetivo y estancamiento). Spec 121: sin las de
 * calentamiento y con la asistida a 0 kg; un registro con solo calentamientos da `[]`.
 */
export function seriesDeRegistro(registro) {
  // Spec 126 (RF-7): una serie en segundos cuenta 0 kg (no suma volumen ni 1RM) y lleva su flag para los textos.
  return seriesCompletasDeRegistro(registro)
    .filter(cuentaParaRecords)
    .map((s) => ({ peso: pesoEfectivo(s), repeticiones: s.repeticiones, ...(esSerieSegundos(s) ? { segundos: true } : {}) }));
}

/** Mejor serie: mayor 1RM; si todas dan 0, mayor peso y luego más reps. */
const elegirMejorSerie = (series) =>
  series.reduce((mejor, s) => {
    if (!mejor) return s;
    const a = estimar1RM(s.peso, s.repeticiones);
    const b = estimar1RM(mejor.peso, mejor.repeticiones);
    if (a !== b) return a > b ? s : mejor;
    if (s.peso !== mejor.peso) return s.peso > mejor.peso ? s : mejor;
    return s.repeticiones > mejor.repeticiones ? s : mejor;
  }, null);

/** Métricas de un conjunto de series. */
export function resumirSeries(series) {
  const lista = Array.isArray(series) ? series : [];
  // Spec 126 (RF-7): la mejor serie es de reps si hay alguna; si el día solo tiene series en segundos, la más larga.
  const enSegundos = lista.filter(esSerieSegundos);
  const deReps = lista.filter((s) => !esSerieSegundos(s));
  const maxSegundos = enSegundos.reduce((m, s) => Math.max(m, s.repeticiones), 0);
  const mejorSerie =
    deReps.length > 0 ? elegirMejorSerie(deReps) : enSegundos.find((s) => s.repeticiones === maxSegundos) ?? null;
  return {
    maxSegundos,
    // Spec 260 (CA-3): la mejor serie de repeticiones sin peso efectivo (peso corporal o asistida).
    maxReps: deReps.filter((s) => pesoEfectivo(s) === 0).reduce((m, s) => Math.max(m, s.repeticiones), 0),
    pesoMaximo: lista.reduce((m, s) => Math.max(m, s.peso), 0),
    mejor1RM: lista.reduce((m, s) => Math.max(m, estimar1RM(s.peso, s.repeticiones)), 0),
    volumen: lista.reduce((acc, s) => acc + s.peso * s.repeticiones, 0),
    series: lista.length,
    mejorSerie: mejorSerie ? { ...mejorSerie } : null,
  };
}

/** Mapa nombre normalizado → historial por día (ascendente). Se calcula una sola vez. */
export function indexarHistoriales(entrenamientos) {
  // Spec 128 (RF-1): la lista de la app es inmutable (cada cambio crea un arreglo nuevo), así que el índice de un
  // mismo arreglo se reutiliza. Nadie modifica el índice ni sus historiales (revisado en la Spec 128).
  if (Array.isArray(entrenamientos)) {
    const guardado = cacheIndices.get(entrenamientos);
    if (guardado) return guardado;
  }
  const porNombre = new Map();
  (Array.isArray(entrenamientos) ? entrenamientos : []).forEach((registro) => {
    if (esCardio(registro)) return;
    const clave = normalizarNombre(registro?.ejercicio);
    const fecha = registro?.fecha;
    if (!clave || typeof fecha !== 'string' || !FECHA_VALIDA.test(fecha)) return;
    const dias = porNombre.get(clave) ?? new Map();
    dias.set(fecha, [...(dias.get(fecha) ?? []), ...seriesDeRegistro(registro)]);
    porNombre.set(clave, dias);
  });
  const indice = new Map();
  porNombre.forEach((dias, clave) => {
    // Spec 121: un día con solo calentamientos no entra (no da falsos estancamientos).
    const historial = [...dias.entries()]
      .filter(([, series]) => series.length > 0)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([fecha, series]) => ({ fecha, ...resumirSeries(series) }));
    indice.set(clave, historial);
  });
  if (Array.isArray(entrenamientos)) cacheIndices.set(entrenamientos, indice);
  return indice;
}

export function historialEjercicio(entrenamientos, nombre) {
  const clave = normalizarNombre(nombre);
  if (!clave) return [];
  return indexarHistoriales(entrenamientos).get(clave) ?? [];
}

const mejorDe = (historial, campo) =>
  historial.reduce(
    (mejor, dia) => (!mejor || dia[campo] > mejor.valor ? { valor: dia[campo], fecha: dia.fecha } : mejor),
    null
  );

/** Récords del historial (empate: gana la fecha más antigua). null si está vacío. */
export function recordsEjercicio(historial) {
  if (!Array.isArray(historial) || historial.length === 0) return null;
  return {
    pesoMaximo: mejorDe(historial, 'pesoMaximo'),
    mejor1RM: mejorDe(historial, 'mejor1RM'),
    mejorVolumen: mejorDe(historial, 'volumen'),
    // Spec 260 (CA-3): récords sin peso.
    mejoresReps: mejorDe(historial, 'maxReps'),
    mejorTiempo: mejorDe(historial, 'maxSegundos'),
  };
}

/** ¿Este registro supera los récords de los días anteriores? `indice` es opcional. */
export function registroEsRecord(entrenamientos, registro, indice = null) {
  const fecha = registro?.fecha;
  if (esCardio(registro)) return false;
  if (typeof fecha !== 'string' || !FECHA_VALIDA.test(fecha)) return false;
  const propio = resumirSeries(seriesDeRegistro(registro));
  const historial = (indice ?? indexarHistoriales(entrenamientos)).get(normalizarNombre(registro?.ejercicio)) ?? [];
  const anteriores = historial.filter((dia) => dia.fecha < fecha);
  if (anteriores.length === 0) return false;
  // Spec 260 (CA-4): sin peso, cuenta superar las repeticiones o los segundos de todos los días anteriores. Como el
  // primer día, el primero con esa marca (sin una anterior mayor que 0) no es récord.
  if (propio.pesoMaximo <= 0) {
    const mejorReps = Math.max(...anteriores.map((d) => d.maxReps ?? 0));
    const mejorSegundos = Math.max(...anteriores.map((d) => d.maxSegundos ?? 0));
    return (mejorReps > 0 && propio.maxReps > mejorReps) || (mejorSegundos > 0 && propio.maxSegundos > mejorSegundos);
  }
  const mejorPeso = Math.max(...anteriores.map((d) => d.pesoMaximo));
  const mejor1RM = Math.max(...anteriores.map((d) => d.mejor1RM));
  return propio.pesoMaximo > mejorPeso || propio.mejor1RM > mejor1RM;
}

/** Spec 154: mejor peso máximo de los días anteriores a `fecha` (0 si no hay). Desde ahí cuenta la cifra del récord. */
export function mejorPesoAnterior(entrenamientos, nombre, fecha) {
  const anteriores = historialEjercicio(entrenamientos, nombre).filter((dia) => dia.fecha < fecha);
  return anteriores.length ? Math.max(...anteriores.map((d) => Number(d.pesoMaximo) || 0)) : 0;
}

export const MAX_SERIES_REPETIR = 20;

/**
 * Series de la última fecha en que se hizo el ejercicio (Spec 036, RF-1).
 * Junta los registros de ese día por `creadoEn` ascendente y quita las series vacías (peso y reps en 0).
 * Spec 121 (B2): devuelve `{ fecha, implemento, seriesTodas, series }` o null. `seriesTodas` lleva cada serie con
 * su tipo (la leen «Repetir», los placeholders y `rellenarSerie`); `series` solo las que cuentan, con la asistida
 * a 0 kg (el objetivo de hoy y el estancamiento).
 */
export function ultimaSesionEjercicio(entrenamientos, nombre) {
  const clave = normalizarNombre(nombre);
  if (!clave || !Array.isArray(entrenamientos)) return null;
  const delEjercicio = entrenamientos.filter(
    (r) => !esCardio(r) && esFechaValida(r?.fecha) && normalizarNombre(r?.ejercicio) === clave
  );
  if (delEjercicio.length === 0) return null;
  const fecha = delEjercicio.reduce((max, r) => (r.fecha > max ? r.fecha : max), delEjercicio[0].fecha);
  const delDia = delEjercicio
    .filter((r) => r.fecha === fecha)
    .map((r, idx) => ({ r, idx, t: Number(r.creadoEn) || 0 }))
    .sort((a, b) => a.t - b.t || a.idx - b.idx);
  const seriesTodas = delDia
    .flatMap(({ r }) => seriesCompletasDeRegistro(r))
    .filter((s) => s.peso > 0 || s.repeticiones > 0)
    .slice(0, MAX_SERIES_REPETIR);
  if (seriesTodas.length === 0) return null;
  const series = seriesTodas
    .filter(cuentaParaRecords)
    .map((s) => ({ peso: pesoEfectivo(s), repeticiones: s.repeticiones }));
  const implemento = String(delDia[delDia.length - 1]?.r?.implemento ?? '');
  return { fecha, implemento, seriesTodas, series };
}

/** «116,5», «100» o «12 345»: coma decimal, sin ceros sobrantes y espacio de miles desde 10 000 (Spec 106: `formatearDecimal`). */
export function formatearKg(valor, { decimales = 1 } = {}) {
  return formatearDecimal(aNumero(valor), { decimales });
}
