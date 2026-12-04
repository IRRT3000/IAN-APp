/**
 * Rutinas propias y plantillas (Spec 101). Lógica pura: sin AsyncStorage ni objetos Date.
 * Una rutina es `{ id, nombre, ejercicios: [{ ejercicio, grupoMuscular, implemento, series, repeticiones }], creadoEn, actualizadoEn }`.
 * La rutina en curso viaja en el borrador de Live Mode como `{ id, nombre, ejercicios, indice }`
 * (Spec 139: más `iniciadaEn` y `hechos` opcionales para el resumen al terminar).
 * Las rutinas son solo de fuerza: el cardio se filtra con `soloFuerza` (Spec 097).
 */
import {
  aNumero,
  indexarHistoriales,
  normalizarNombre,
  registroEsRecord,
  seriesCompletasDeRegistro,
  seriesDeRegistro,
} from './progresoEjercicio';
import { cuentaParaRecords } from './tipoSerie';
import { MAX_SERIES, REPS_MAX } from './entradaNumerica';
import { soloFuerza } from './cardio';
import { nombreCanonicoEjercicio } from './nombresEjercicio';
import { formatearPesoSerie } from './formatoNumero';

export const MAX_RUTINAS = 20;
export const MAX_EJERCICIOS_RUTINA = 12;
export const NOMBRE_RUTINA_MAX = 40;
export const NOMBRE_EJERCICIO_MAX = 120;
export const ETIQUETA_EJERCICIO_MAX = 40;
export const SERIES_POR_DEFECTO = 3;
export const PREFIJO_PLANTILLA = 'plantilla-';
// Spec 121 (RF-6): una superserie junta como mucho 3 ejercicios seguidos.
export const MAX_SUPERSERIE = 3;
// Spec 121 (B3): la rutina en curso expandida en rondas tiene como mucho 12 ejercicios × 20 series pasos.
export const MAX_PASOS_RUTINA = MAX_EJERCICIOS_RUTINA * MAX_SERIES;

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
// Spec 261 (CA-1): peso objetivo de un ejercicio de rutina, más de 0 y hasta 500 kg con 2 decimales como mucho.
export const PESO_RUTINA_MAX = 500;
export const esPesoRutina = (n) =>
  typeof n === 'number' && Number.isFinite(n) && n > 0 && n <= PESO_RUTINA_MAX && Math.abs(Math.round(n * 100) - n * 100) < 1e-6;

/** Ejercicio de una rutina con los topes del RF-8. */
export const esEjercicioRutinaValido = (e) =>
  esObjeto(e) &&
  esTextoObligatorio(e.ejercicio, NOMBRE_EJERCICIO_MAX) &&
  esEtiqueta(e.grupoMuscular) &&
  esEtiqueta(e.implemento) &&
  esEntero(e.series, 1, MAX_SERIES) &&
  (e.repeticiones === null || esEntero(e.repeticiones, 1, REPS_MAX)) &&
  // Spec 261 (CA-1): peso objetivo opcional (ausente, null o válido).
  (e.pesoKg === undefined || e.pesoKg === null || esPesoRutina(e.pesoKg)) &&
  // Spec 125: marcas del plan «Empiezo de cero» (booleanas o ausentes).
  (e.plan === undefined || typeof e.plan === 'boolean') &&
  (e.segundos === undefined || typeof e.segundos === 'boolean');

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

/** Spec 121: un `superserie` que no sea `true` se quita (el resto del ejercicio queda igual). */
const sinSuperserieInvalida = (e) => {
  if (!esObjeto(e) || !('superserie' in e) || e.superserie === true) return e;
  const { superserie: _quitada, ...resto } = e;
  return resto;
};

/**
 * Filtra las válidas, quita los `id` repetidos (se queda la primera) y corta en 20. Spec 121: un `superserie` no
 * booleano se quita sin rechazar la rutina; una rutina sin esa clave sale igual (el mismo objeto).
 */
export const sanearListaRutinas = (v) => {
  if (!Array.isArray(v)) return [];
  const vistos = new Set();
  const resultado = [];
  v.forEach((r) => {
    if (!esRutinaValida(r) || vistos.has(r.id)) return;
    vistos.add(r.id);
    const conMarca = r.ejercicios.some((e) => 'superserie' in e && e.superserie !== true);
    resultado.push(conMarca ? { ...r, ejercicios: r.ejercicios.map(sinSuperserieInvalida) } : r);
  });
  return resultado.slice(0, MAX_RUTINAS);
};

/**
 * Copia limpia de un ejercicio (solo los campos conocidos). Spec 121: `superserie` solo si es `true`.
 * Spec 125: `plan` y `segundos` (plan «Empiezo de cero») también solo si son `true`.
 * Spec 261: `pesoKg` solo si es un número.
 */
export const copiarEjercicioRutina = (e) => ({
  ejercicio: String(e?.ejercicio ?? '').trim(),
  grupoMuscular: String(e?.grupoMuscular ?? '').trim(),
  implemento: String(e?.implemento ?? '').trim(),
  series: e?.series,
  repeticiones: e?.repeticiones === undefined ? null : e.repeticiones,
  // Spec 261 (CA-1): el peso objetivo solo viaja si es un número (una rutina sin peso sale igual que antes).
  ...(typeof e?.pesoKg === 'number' ? { pesoKg: e.pesoKg } : {}),
  ...(e?.superserie === true ? { superserie: true } : {}),
  ...(e?.plan === true ? { plan: true } : {}),
  ...(e?.segundos === true ? { segundos: true } : {}),
});

/**
 * Spec 121 (RF-6): grupos de superserie `{ inicio, fin }` (índices incluidos, de 2 a 3 ejercicios). `superserie: true`
 * en un ejercicio lo une con el siguiente. Un grupo se corta en 3: la marca que formaría un 4.º se ignora, y la del
 * último ejercicio también.
 */
export function gruposSuperserie(ejercicios) {
  const lista = Array.isArray(ejercicios) ? ejercicios : [];
  const grupos = [];
  let i = 0;
  while (i < lista.length) {
    let fin = i;
    while (lista[fin]?.superserie === true && fin + 1 < lista.length && fin + 1 - i + 1 <= MAX_SUPERSERIE) fin += 1;
    if (fin > i) grupos.push({ inicio: i, fin });
    i = fin + 1;
  }
  return grupos;
}

/** Spec 121: ¿activar la superserie entre `indice` y el siguiente formaría un grupo de más de 3? */
export function superserieExcedeMaximo(ejercicios, indice) {
  const lista = Array.isArray(ejercicios) ? ejercicios : [];
  if (indice < 0 || indice + 1 >= lista.length) return true;
  let atras = 1;
  for (let k = indice - 1; k >= 0 && lista[k]?.superserie === true; k -= 1) atras += 1;
  let adelante = 1;
  for (let k = indice + 1; k + 1 < lista.length && lista[k]?.superserie === true; k += 1) adelante += 1;
  return atras + adelante > MAX_SUPERSERIE;
}

/** Spec 121: el último ejercicio no se une con nadie; su marca colgante se quita (al borrar o mover). */
export function limpiarSuperseries(ejercicios) {
  const lista = Array.isArray(ejercicios) ? ejercicios : [];
  if (lista.length === 0) return lista;
  const ultimo = lista[lista.length - 1];
  if (ultimo?.superserie !== true) return lista;
  const { superserie: _quitada, ...resto } = ultimo;
  return [...lista.slice(0, -1), resto];
}

/**
 * Spec 121 (B3): pasos de la rutina en curso. Cada grupo de superserie se convierte en rondas: A (3 series) + B (4)
 * da A, B, A, B, A, B, B. Cada paso conserva el ejercicio con `series: 1`, `ronda` (1…n), `rondas` (n), `grupo`
 * (el número del grupo, desde 0) y `descansoTras` (true solo en el último de cada ronda). Los ejercicios fuera de
 * un grupo no cambian (sin la marca `superserie`).
 */
export function expandirSuperseries(ejercicios) {
  const lista = Array.isArray(ejercicios) ? ejercicios : [];
  const grupos = gruposSuperserie(lista);
  const pasos = [];
  const limpio = (e) => {
    const { superserie: _marca, ...resto } = e;
    return resto;
  };
  let i = 0;
  grupos.forEach((g, numeroGrupo) => {
    for (; i < g.inicio; i += 1) pasos.push(limpio(lista[i]));
    const miembros = lista.slice(g.inicio, g.fin + 1);
    const rondas = Math.max(...miembros.map((e) => Math.max(1, Number(e.series) || 1)));
    for (let ronda = 1; ronda <= rondas; ronda += 1) {
      const enRonda = miembros.filter((e) => Math.max(1, Number(e.series) || 1) >= ronda);
      enRonda.forEach((e, k) => {
        pasos.push({ ...limpio(e), series: 1, ronda, rondas, grupo: numeroGrupo, descansoTras: k === enRonda.length - 1 });
      });
    }
    i = g.fin + 1;
  });
  for (; i < lista.length; i += 1) pasos.push(limpio(lista[i]));
  return pasos;
}

/** Spec 121: campos de un paso de superserie (si están): enteros en rango y booleano. */
const sonCamposPasoValidos = (e) =>
  (e.ronda === undefined || esEntero(e.ronda, 1, MAX_SERIES)) &&
  (e.rondas === undefined || esEntero(e.rondas, 1, MAX_SERIES)) &&
  (e.grupo === undefined || esEntero(e.grupo, 0, MAX_EJERCICIOS_RUTINA)) &&
  (e.descansoTras === undefined || typeof e.descansoTras === 'boolean') &&
  (e.ronda === undefined || e.rondas === undefined || e.ronda <= e.rondas);

const copiarPaso = (e) => ({
  ...copiarEjercicioRutina(e),
  ...(e.ronda !== undefined ? { ronda: e.ronda } : {}),
  ...(e.rondas !== undefined ? { rondas: e.rondas } : {}),
  ...(e.grupo !== undefined ? { grupo: e.grupo } : {}),
  ...(e.descansoTras !== undefined ? { descansoTras: e.descansoTras } : {}),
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
    // Spec 121: cuenta todas las series (con su tipo); las reps salen de la primera que cuenta para los récords.
    const series = seriesCompletasDeRegistro(registro);
    const existente = porNombre.get(clave);
    if (existente) {
      porNombre.set(clave, { ...existente, series: Math.min(MAX_SERIES, existente.series + series.length) });
      return;
    }
    // Reps de la primera serie sin truncar: un registro antiguo con «8,6» da 9 (seriesDeRegistro las trunca).
    const detalle = Array.isArray(registro?.seriesDetalle) ? registro.seriesDetalle : [];
    const crudo = detalle.length > 0
      ? (detalle.find(cuentaParaRecords) ?? detalle[0])?.repeticiones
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

const FECHA_LOCAL_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Spec 318: día más reciente anterior a `fechaHoy` con algún ejercicio de fuerza que se pueda repetir
 * (`rutinaDesdeRegistros` da al menos 1). Compara fechas `YYYY-MM-DD` como texto; ignora fechas malformadas.
 * @returns {{ fecha: string, registros: Array<Object> } | null}
 */
export function ultimoDiaConFuerza(entrenamientos, fechaHoy) {
  if (!Array.isArray(entrenamientos) || typeof fechaHoy !== 'string' || !FECHA_LOCAL_RE.test(fechaHoy)) return null;
  const porFecha = new Map();
  soloFuerza(entrenamientos).forEach((r) => {
    const fecha = r?.fecha;
    if (typeof fecha !== 'string' || !FECHA_LOCAL_RE.test(fecha) || fecha >= fechaHoy) return;
    porFecha.set(fecha, [...(porFecha.get(fecha) ?? []), r]);
  });
  const fechas = [...porFecha.keys()].sort().reverse();
  const fecha = fechas.find((f) => rutinaDesdeRegistros(porFecha.get(f)).ejercicios.length > 0);
  return fecha ? { fecha, registros: porFecha.get(fecha) } : null;
}

/**
 * Rutina en curso del borrador: `{ id, nombre, ejercicios, indice }` válida (copia nueva) o null.
 * Spec 121 (B3): `ejercicios` son los pasos ya expandidos (`expandirSuperseries`), hasta 240, con `ronda`,
 * `rondas`, `grupo` y `descansoTras` validados cuando están.
 */
export function sanearRutinaEnCurso(r) {
  if (!esObjeto(r)) return null;
  if (typeof r.id !== 'string' || !r.id.trim()) return null;
  if (!esTextoObligatorio(r.nombre, NOMBRE_RUTINA_MAX)) return null;
  const pasos = r.ejercicios;
  if (!Array.isArray(pasos) || pasos.length < 1 || pasos.length > MAX_PASOS_RUTINA) return null;
  if (!pasos.every((e) => esEjercicioRutinaValido(e) && sonCamposPasoValidos(e))) return null;
  if (!Number.isInteger(r.indice) || r.indice < 0 || r.indice > pasos.length - 1) return null;
  const hechos = sanearHechos(r.hechos);
  return {
    id: r.id,
    nombre: r.nombre.trim(),
    ejercicios: pasos.map(copiarPaso),
    indice: r.indice,
    // Spec 139: campos opcionales del resumen; solo aparecen si existen (sin `undefined`).
    ...(Number.isInteger(r.iniciadaEn) && r.iniciadaEn > 0 ? { iniciadaEn: r.iniciadaEn } : {}),
    // Spec 246: hora real de inicio (la 238 no la desplaza); sirve para unir las rondas de una superserie.
    ...(Number.isInteger(r.empezadaEn) && r.empezadaEn > 0 ? { empezadaEn: r.empezadaEn } : {}),
    ...(hechos ? { hechos } : {}),
  };
}

/** Spec 139: un ejercicio hecho del resumen `{ ejercicio, series, volumen, record }` válido o null. */
const esHechoValido = (h) =>
  esObjeto(h) &&
  esTextoObligatorio(h.ejercicio, NOMBRE_EJERCICIO_MAX) &&
  Number.isInteger(h.series) &&
  h.series >= 0 &&
  typeof h.volumen === 'number' &&
  Number.isFinite(h.volumen) &&
  h.volumen >= 0 &&
  typeof h.record === 'boolean';

/** Spec 139: `hechos` saneado (copia, lo inválido se descarta, hasta 12) o null si no es un array. */
function sanearHechos(hechos) {
  if (!Array.isArray(hechos)) return null;
  return hechos
    .filter(esHechoValido)
    .slice(0, MAX_EJERCICIOS_RUTINA)
    .map((h) => ({ ejercicio: h.ejercicio, series: h.series, volumen: h.volumen, record: h.record }));
}

/**
 * Spec 139: suma un ejercicio guardado a `hechos` (copia nueva). Acumula por nombre normalizado, porque una
 * superserie tiene un paso por ronda: suma series y volumen y hace OR de `record`.
 * @param {Array} hechos
 * @param {{ ejercicio: string, series: number, volumen: number, record: boolean }} entrada
 */
export function sumarHecho(hechos, entrada) {
  const lista = sanearHechos(hechos) ?? [];
  const nombre = typeof entrada?.ejercicio === 'string' ? entrada.ejercicio.trim() : '';
  if (!nombre) return lista;
  const series = Number.isInteger(entrada.series) && entrada.series > 0 ? entrada.series : 0;
  const volumen = Number.isFinite(entrada.volumen) && entrada.volumen > 0 ? entrada.volumen : 0;
  const record = entrada.record === true;
  const clave = normalizarNombre(nombre);
  const i = lista.findIndex((h) => normalizarNombre(h.ejercicio) === clave);
  if (i >= 0) {
    return lista.map((h, j) =>
      j === i ? { ...h, series: h.series + series, volumen: h.volumen + volumen, record: h.record || record } : h
    );
  }
  if (lista.length >= MAX_EJERCICIOS_RUTINA) return lista;
  return [...lista, { ejercicio: recortarTexto(nombre, NOMBRE_EJERCICIO_MAX), series, volumen, record }];
}

/** Spec 139 (CA-8): más de 5 horas no se muestra el tiempo. */
export const MAX_MINUTOS_RESUMEN_RUTINA = 300;

/**
 * Spec 139: resumen de la rutina en curso al terminar.
 * `minutos` es null si falta `iniciadaEn` o pasan más de 300 minutos.
 * @returns {{ nombre: string, minutos: number|null, ejercicios: number, series: number, volumen: number, records: string[] }}
 */
export function resumenRutina(rc, ahora) {
  const hechos = sanearHechos(rc?.hechos) ?? [];
  let minutos = null;
  if (Number.isInteger(rc?.iniciadaEn) && rc.iniciadaEn > 0 && Number.isFinite(ahora)) {
    const m = Math.max(0, Math.round((ahora - rc.iniciadaEn) / 60000));
    minutos = m > MAX_MINUTOS_RESUMEN_RUTINA ? null : m;
  }
  return {
    nombre: typeof rc?.nombre === 'string' ? rc.nombre.trim() : '',
    minutos,
    ejercicios: hechos.length,
    series: hechos.reduce((t, h) => t + h.series, 0),
    volumen: hechos.reduce((t, h) => t + h.volumen, 0),
    records: hechos.filter((h) => h.record).map((h) => h.ejercicio),
  };
}

/** Spec 261 (CA-4): el resumen guarda como mucho 50 ids de registros. */
export const MAX_IDS_RESUMEN_RUTINA = 50;

/**
 * Spec 261 (CA-4): ids de los registros de fuerza que guardó la rutina `rc`: los de `fecha` creados desde que empezó
 * (`empezadaEn`; `iniciadaEn` no sirve porque una pausa larga lo desplaza). Sin `empezadaEn`, `[]` (el resumen se
 * queda con sus cifras guardadas).
 */
export function idsRegistrosRutina(lista, rc, fecha) {
  const desde = rc?.empezadaEn;
  if (!Array.isArray(lista) || !Number.isInteger(desde)) return [];
  return soloFuerza(lista)
    .filter((r) => r?.fecha === fecha && typeof r.id === 'string' && Number(r.creadoEn) >= desde)
    .map((r) => r.id)
    .slice(0, MAX_IDS_RESUMEN_RUTINA);
}

/**
 * Spec 278 (CA-6): ¿es la primera vez con estos ejercicios? True si ninguno de los ejercicios de los registros con
 * esos `ids` tiene un registro de fuerza con fecha anterior a `fecha` (por `normalizarNombre`). Sin ids, false.
 */
export function primeraVezEjercicios(lista, ids, fecha) {
  if (!Array.isArray(lista) || !Array.isArray(ids) || ids.length === 0) return false;
  const fuerza = soloFuerza(lista);
  const nombres = new Set(
    fuerza.filter((r) => ids.includes(r?.id)).map((r) => normalizarNombre(r.ejercicio))
  );
  if (nombres.size === 0) return false;
  return !fuerza.some((r) => r?.fecha < fecha && nombres.has(normalizarNombre(r.ejercicio)));
}

/**
 * Spec 261 (CA-4): series y volumen de la tarjeta «Rutina terminada» con los registros que siguen existiendo (misma
 * cuenta que `hechos`: todas las series y el volumen de las que cuentan). Un resumen sin `ids` da lo guardado.
 * @returns {{ series: number, volumen: number }}
 */
export function cifrasResumenRutina(resumen, entrenamientos) {
  if (!Array.isArray(resumen?.ids) || !Array.isArray(entrenamientos)) {
    return { series: resumen?.series ?? 0, volumen: resumen?.volumen ?? 0 };
  }
  const ids = new Set(resumen.ids);
  const registros = soloFuerza(entrenamientos).filter((r) => ids.has(r?.id));
  return {
    series: registros.reduce((t, r) => t + seriesCompletasDeRegistro(r).length, 0),
    volumen: registros.reduce((t, r) => t + seriesDeRegistro(r).reduce((v, s) => v + s.peso * s.repeticiones, 0), 0),
  };
}

/**
 * Spec 268 (CA-5): nombres de la línea «Récords» de la tarjeta «Rutina terminada» con los registros que siguen
 * existiendo: los que son récord frente a los días anteriores, sin repetir ejercicio y en el orden en que se hicieron.
 * Un resumen sin `ids` da lo guardado.
 * @returns {string[]}
 */
export function recordsResumenRutina(resumen, entrenamientos) {
  if (!Array.isArray(resumen?.ids) || !Array.isArray(entrenamientos)) {
    return Array.isArray(resumen?.records) ? [...resumen.records] : [];
  }
  const ids = new Set(resumen.ids);
  const indice = indexarHistoriales(entrenamientos);
  const vistos = new Set();
  return soloFuerza(entrenamientos)
    .filter((r) => ids.has(r?.id))
    .sort((a, b) => (Number(a.creadoEn) || 0) - (Number(b.creadoEn) || 0))
    .filter((r) => registroEsRecord(entrenamientos, r, indice))
    .map((r) => r.ejercicio)
    .filter((nombre) => {
      const clave = normalizarNombre(nombre);
      if (vistos.has(clave)) return false;
      vistos.add(clave);
      return true;
    });
}

/**
 * Spec 121 (RF-6): datos de la superserie del paso actual, o null fuera de un grupo.
 * `{ ronda, rondas, nombres }` con los ejercicios de esa ronda en orden.
 */
export function superserieDelPaso(rc) {
  const paso = rc?.ejercicios?.[rc?.indice];
  if (!paso || paso.grupo === undefined) return null;
  const nombres = rc.ejercicios
    .filter((e) => e.grupo === paso.grupo && e.ronda === paso.ronda)
    .map((e) => nombreCanonicoEjercicio(e.ejercicio));
  return { ronda: paso.ronda, rondas: paso.rondas, nombres };
}

/**
 * Spec 121 (re-revisión, menor 4): «Ejercicio N de total» cuenta por ejercicio original, no por paso.
 * @returns {{ numero: number, total: number }}
 */
export function posicionOriginalRutina(rc) {
  const pasos = Array.isArray(rc?.ejercicios) ? rc.ejercicios : [];
  const claves = [];
  let actual = null;
  pasos.forEach((e, i) => {
    const clave = e.grupo === undefined ? `p${i}` : `g${e.grupo}:${normalizarNombre(e.ejercicio)}`;
    if (!claves.includes(clave)) claves.push(clave);
    if (i === rc?.indice) actual = clave;
  });
  return { numero: Math.max(1, claves.indexOf(actual) + 1), total: claves.length };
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

/**
 * «3 series · 10 reps», «1 serie» o «3 series» si no tiene reps. Spec 268 (CA-2): en segundos, «3 series · 40 s».
 * Spec 261 (CA-2): con peso objetivo, «3 series · 10 reps · 60 kg».
 */
export function textoSeriesRutina(e) {
  const series = Number(e?.series) || 0;
  const texto = series === 1 ? '1 serie' : `${series} series`;
  if (e?.segundos === true && Number.isInteger(e?.repeticiones) && e.repeticiones > 0) {
    return `${texto} · ${e.repeticiones} s`;
  }
  const conReps = Number.isInteger(e?.repeticiones) && e.repeticiones > 0 ? `${texto} · ${e.repeticiones} reps` : texto;
  return esPesoRutina(e?.pesoKg) ? `${conReps} · ${formatearPesoSerie(e.pesoKg)} kg` : conReps;
}

/** Primeros nombres de una rutina en una línea: «Press de banca, Remo, Sentadilla». */
export const resumenNombresRutina = (rutina, cuantos = 3) =>
  (Array.isArray(rutina?.ejercicios) ? rutina.ejercicios : [])
    .slice(0, cuantos)
    .map((e) => nombreCanonicoEjercicio(e.ejercicio))
    .join(', ');

export const esPlantilla = (rutina) => typeof rutina?.id === 'string' && rutina.id.startsWith(PREFIJO_PLANTILLA);

/**
 * Spec 246: la ficha de este ejercicio que ya guardó la rutina en curso (ronda anterior de la superserie):
 * mismo día, nombre e implemento, creada desde `desde`. La más reciente, o null.
 */
export function fichaDeRondaAnterior(lista, { ejercicio, implemento, fecha, desde } = {}) {
  if (!Array.isArray(lista) || !Number.isFinite(desde)) return null;
  const clave = normalizarNombre(String(ejercicio ?? ''));
  const impl = String(implemento ?? '').trim();
  let mejor = null;
  lista.forEach((r) => {
    if (!r || r.tipo === 'cardio' || r.fecha !== fecha || !Array.isArray(r.seriesDetalle)) return;
    if (normalizarNombre(String(r.ejercicio ?? '')) !== clave || String(r.implemento ?? '').trim() !== impl) return;
    const creado = Number(r.creadoEn);
    if (!(creado >= desde)) return;
    if (!mejor || creado > Number(mejor.creadoEn)) mejor = r;
  });
  return mejor;
}

/** Spec 246: las series de la ficha seguidas de las de esta ronda, numeradas a continuación (copias nuevas). */
export const unirSeriesRonda = (previas, nuevas) => {
  const antes = Array.isArray(previas) ? previas : [];
  return [...antes.map((s) => ({ ...s })), ...(Array.isArray(nuevas) ? nuevas : []).map((s, i) => ({ ...s, serie: antes.length + i + 1 }))];
};
