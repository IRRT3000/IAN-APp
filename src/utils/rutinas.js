/**
 * Rutinas propias y plantillas (Spec 101). Lógica pura: sin AsyncStorage ni objetos Date.
 * Una rutina es `{ id, nombre, ejercicios: [{ ejercicio, grupoMuscular, implemento, series, repeticiones }], creadoEn, actualizadoEn }`.
 * La rutina en curso viaja en el borrador de Live Mode como `{ id, nombre, ejercicios, indice }`.
 * Las rutinas son solo de fuerza: el cardio se filtra con `soloFuerza` (Spec 097).
 */
import { aNumero, normalizarNombre, seriesDeRegistro } from './progresoEjercicio';
import { MAX_SERIES, REPS_MAX } from './entradaNumerica';
import { soloFuerza } from './cardio';
import { nombreCanonicoEjercicio } from './nombresEjercicio';

export const MAX_RUTINAS = 20;
export const MAX_EJERCICIOS_RUTINA = 12;
export const NOMBRE_RUTINA_MAX = 40;
export const NOMBRE_EJERCICIO_MAX = 120;
export const ETIQUETA_EJERCICIO_MAX = 40;
export const SERIES_POR_DEFECTO = 3;
export const PREFIJO_PLANTILLA = 'plantilla-';

export const MENSAJES_RUTINA = {
  nombreVacio: 'Escribe un nombre para la rutina.',
  nombreLargo: `El nombre admite hasta ${NOMBRE_RUTINA_MAX} caracteres.`,
  nombreRepetido: 'Ya tienes una rutina con ese nombre.',
  sinEjercicios: 'Añade al menos un ejercicio.',
  maximoRutinas: `Ya tienes ${MAX_RUTINAS} rutinas. Borra una para guardar otra.`,
  limiteRutinas: `Máximo ${MAX_RUTINAS} rutinas`,
  limiteEjercicios: `Máximo ${MAX_EJERCICIOS_RUTINA} ejercicios`,
  recortados: `Se guardan los primeros ${MAX_EJERCICIOS_RUTINA} ejercicios.`,
  restaurarLleno: `No se pudo recuperar: ya tienes ${MAX_RUTINAS} rutinas.`,
  noExiste: 'La rutina ya no existe.',
  noValida: 'La rutina no es válida.',
  borrada: 'Rutina borrada',
  vacio: 'Aún no tienes rutinas. Guarda el entreno de un día o crea una nueva.',
};

/** Longitud en caracteres visibles (como el catálogo): un emoji o una letra con tilde cuentan 1. */
export const largoTexto = (texto) => Array.from(String(texto ?? '')).length;
const recortarTexto = (texto, max) => Array.from(String(texto ?? '')).slice(0, Math.max(0, max)).join('');

const esObjeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const esTextoObligatorio = (t, max) => typeof t === 'string' && t.trim().length > 0 && largoTexto(t) <= max;
const esEtiqueta = (t) => typeof t === 'string' && largoTexto(t) <= ETIQUETA_EJERCICIO_MAX;
const esEntero = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;

/** Ejercicio de una rutina con los topes del RF-8. */
export const esEjercicioRutinaValido = (e) =>
  esObjeto(e) &&
  esTextoObligatorio(e.ejercicio, NOMBRE_EJERCICIO_MAX) &&
  esEtiqueta(e.grupoMuscular) &&
  esEtiqueta(e.implemento) &&
  esEntero(e.series, 1, MAX_SERIES) &&
  (e.repeticiones === null || esEntero(e.repeticiones, 1, REPS_MAX));

const sonEjerciciosValidos = (lista) =>
  Array.isArray(lista) &&
  lista.length >= 1 &&
  lista.length <= MAX_EJERCICIOS_RUTINA &&
  lista.every(esEjercicioRutinaValido);

/** Rutina guardada (o plantilla resuelta): id de texto, nombre, de 1 a 12 ejercicios y marcas numéricas. */
export const esRutinaValida = (r) =>
  esObjeto(r) &&
  typeof r.id === 'string' &&
  r.id.trim().length > 0 &&
  esTextoObligatorio(r.nombre, NOMBRE_RUTINA_MAX) &&
  sonEjerciciosValidos(r.ejercicios) &&
  typeof r.creadoEn === 'number' &&
  Number.isFinite(r.creadoEn) &&
  typeof r.actualizadoEn === 'number' &&
  Number.isFinite(r.actualizadoEn);

/** Lista entera (respaldo): arreglo de 20 como mucho, todas válidas y sin `id` repetidos. */
export const esListaRutinasValida = (v) => {
  if (!Array.isArray(v) || v.length > MAX_RUTINAS) return false;
  if (!v.every(esRutinaValida)) return false;
  return new Set(v.map((r) => r.id)).size === v.length;
};

/** Filtra las válidas, quita los `id` repetidos (se queda la primera) y corta en 20. */
export const sanearListaRutinas = (v) => {
  if (!Array.isArray(v)) return [];
  const vistos = new Set();
  const resultado = [];
  v.forEach((r) => {
    if (!esRutinaValida(r) || vistos.has(r.id)) return;
    vistos.add(r.id);
    resultado.push(r);
  });
  return resultado.slice(0, MAX_RUTINAS);
};

/** Copia limpia de un ejercicio (solo los campos conocidos). */
export const copiarEjercicioRutina = (e) => ({
  ejercicio: String(e?.ejercicio ?? '').trim(),
  grupoMuscular: String(e?.grupoMuscular ?? '').trim(),
  implemento: String(e?.implemento ?? '').trim(),
  series: e?.series,
  repeticiones: e?.repeticiones === undefined ? null : e.repeticiones,
});

/**
 * Nombre de una rutina propia: obligatorio, de 1 a 40 caracteres sin contar los espacios de los extremos
 * y distinto de las demás rutinas propias (sin mayúsculas, acentos ni espacios dobles).
 * @returns {{ valido: true, nombre: string } | { valido: false, error: string }}
 */
export function validarNombreRutina(texto, rutinas = [], idPropio = null) {
  const nombre = String(texto ?? '').trim();
  if (!nombre) return { valido: false, error: MENSAJES_RUTINA.nombreVacio };
  if (largoTexto(nombre) > NOMBRE_RUTINA_MAX) return { valido: false, error: MENSAJES_RUTINA.nombreLargo };
  const clave = normalizarNombre(nombre);
  const repetido = (Array.isArray(rutinas) ? rutinas : []).some(
    (r) => r && r.id !== idPropio && normalizarNombre(r.nombre) === clave
  );
  if (repetido) return { valido: false, error: MENSAJES_RUTINA.nombreRepetido };
  return { valido: true, nombre };
}

/** «Torso», «Torso 2», «Torso 3»…: el primer nombre libre entre las rutinas propias, de 40 caracteres como mucho. */
export function nombreDisponible(base, rutinas = []) {
  const limpio = String(base ?? '').trim();
  const usados = new Set((Array.isArray(rutinas) ? rutinas : []).map((r) => normalizarNombre(r?.nombre)));
  const primero = recortarTexto(limpio, NOMBRE_RUTINA_MAX).trimEnd();
  if (!usados.has(normalizarNombre(primero))) return primero;
  for (let n = 2; n <= MAX_RUTINAS + 1; n += 1) {
    const sufijo = ` ${n}`;
    const candidato = `${recortarTexto(limpio, NOMBRE_RUTINA_MAX - sufijo.length).trimEnd()}${sufijo}`;
    if (!usados.has(normalizarNombre(candidato))) return candidato;
  }
  return primero;
}

/**
 * Ejercicios de fuerza de un día en el orden en que se hicieron (`creadoEn` ascendente).
 * Un ejercicio repetido va una vez con la suma de sus series (tope 20); `repeticiones` son las de su
 * primera serie (null si son 0). Sin `creadoEn` se desempata por posición: la lista guardada va de
 * la más nueva a la más antigua, así que un índice mayor es anterior.
 * @returns {{ ejercicios: Array<Object>, recortados: number }}
 */
export function rutinaDesdeRegistros(registros) {
  const ordenados = soloFuerza(registros)
    .map((registro, posicion) => ({ registro, posicion }))
    .sort((a, b) => {
      const ca = Number(a.registro?.creadoEn);
      const cb = Number(b.registro?.creadoEn);
      if (Number.isFinite(ca) && Number.isFinite(cb) && ca !== cb) return ca - cb;
      return b.posicion - a.posicion;
    });

  const porNombre = new Map();
  const orden = [];
  ordenados.forEach(({ registro }) => {
    // Spec 112 (B1): la rutina nueva usa el nombre actual del catálogo aunque el registro sea viejo.
    const nombre = recortarTexto(String(nombreCanonicoEjercicio(registro?.ejercicio) ?? '').trim(), NOMBRE_EJERCICIO_MAX).trim();
    if (!nombre) return;
    const clave = normalizarNombre(nombre);
    const series = seriesDeRegistro(registro);
    const existente = porNombre.get(clave);
    if (existente) {
      porNombre.set(clave, { ...existente, series: Math.min(MAX_SERIES, existente.series + series.length) });
      return;
    }
    // Reps de la primera serie sin truncar: un registro antiguo con «8,6» da 9 (seriesDeRegistro las trunca).
    const crudo = Array.isArray(registro?.seriesDetalle) && registro.seriesDetalle.length > 0
      ? registro.seriesDetalle[0]?.repeticiones
      : registro?.repeticiones;
    const reps = Math.min(REPS_MAX, Math.round(aNumero(crudo)));
    porNombre.set(clave, {
      ejercicio: nombre,
      grupoMuscular: recortarTexto(String(registro?.grupoMuscular ?? '').trim() || 'General', ETIQUETA_EJERCICIO_MAX),
      implemento: recortarTexto(String(registro?.implemento ?? '').trim() || 'Otro', ETIQUETA_EJERCICIO_MAX),
      series: Math.max(1, Math.min(MAX_SERIES, series.length)),
      repeticiones: reps > 0 ? reps : null,
    });
    orden.push(clave);
  });

  const todos = orden.map((clave) => porNombre.get(clave));
  return {
    ejercicios: todos.slice(0, MAX_EJERCICIOS_RUTINA),
    recortados: Math.max(0, todos.length - MAX_EJERCICIOS_RUTINA),
  };
}

/** Rutina en curso del borrador: `{ id, nombre, ejercicios, indice }` válida (copia nueva) o null. */
export function sanearRutinaEnCurso(r) {
  if (!esObjeto(r)) return null;
  if (typeof r.id !== 'string' || !r.id.trim()) return null;
  if (!esTextoObligatorio(r.nombre, NOMBRE_RUTINA_MAX)) return null;
  if (!sonEjerciciosValidos(r.ejercicios)) return null;
  if (!Number.isInteger(r.indice) || r.indice < 0 || r.indice > r.ejercicios.length - 1) return null;
  return {
    id: r.id,
    nombre: r.nombre.trim(),
    ejercicios: r.ejercicios.map(copiarEjercicioRutina),
    indice: r.indice,
  };
}

/** El `ejercicioActivo` de Live Mode para el ejercicio actual de la rutina en curso. */
export function ejercicioActivoDeRutina(rc) {
  const e = rc?.ejercicios?.[rc?.indice];
  if (!e) return null;
  return {
    id: `${rc.id}-${rc.indice}`,
    nombre: nombreCanonicoEjercicio(e.ejercicio),
    grupoMuscular: e.grupoMuscular,
    implemento: e.implemento,
  };
}

/** «1 ejercicio» o «5 ejercicios». */
export const textoEjerciciosRutina = (n) => (n === 1 ? '1 ejercicio' : `${Number(n) || 0} ejercicios`);

/** «3 series · 10 reps», «1 serie» o «3 series» si no tiene reps. */
export function textoSeriesRutina(e) {
  const series = Number(e?.series) || 0;
  const texto = series === 1 ? '1 serie' : `${series} series`;
  return Number.isInteger(e?.repeticiones) && e.repeticiones > 0 ? `${texto} · ${e.repeticiones} reps` : texto;
}

/** Primeros nombres de una rutina en una línea: «Press de banca, Remo, Sentadilla». */
export const resumenNombresRutina = (rutina, cuantos = 3) =>
  (Array.isArray(rutina?.ejercicios) ? rutina.ejercicios : [])
    .slice(0, cuantos)
    .map((e) => nombreCanonicoEjercicio(e.ejercicio))
    .join(', ');

export const esPlantilla = (rutina) => typeof rutina?.id === 'string' && rutina.id.startsWith(PREFIJO_PLANTILLA);
