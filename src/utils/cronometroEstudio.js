/**
 * Cronómetro de estudio (Spec 100): lógica pura e inmutable.
 * El tiempo sale de marcas de hora (Date.now), nunca de contar ticks.
 * Estado: { version: 1, fechaInicio: 'YYYY-MM-DD', desdeMs: number | null, acumuladoMs }.
 * `desdeMs` es null en pausa. Fechas siempre locales (prohibido toISOString y el constructor con texto).
 */
import { esFechaValida, obtenerFechaLocal } from './dateUtilsLocal';
import { MINUTOS_MAX } from './validacionEstudio';

export const VERSION_CRONOMETRO = 1;
export const TOPE_MS = MINUTOS_MAX * 60000;
export const TEXTO_TOPE_CRONOMETRO =
  'El cronómetro llegó a 12 horas, el máximo de una sesión, y se detuvo.';

const esNumero = (n) => typeof n === 'number' && Number.isFinite(n);

/** Nuevo cronómetro en marcha desde `ahora` (ms), con la fecha local de ese instante y la materia elegida (Spec 269). */
export function iniciarCronometro(ahora, materiaId = null) {
  return {
    version: VERSION_CRONOMETRO,
    fechaInicio: obtenerFechaLocal(new Date(ahora)),
    desdeMs: ahora,
    acumuladoMs: 0,
    ...(materiaId ? { materiaId } : {}),
  };
}

/** Materia de la sesión más reciente (fecha y luego `creadaEn`) que siga en `materias`; si no, la primera (Spec 269). */
export function ultimaMateriaUsada(sesiones, materias) {
  const ids = new Set((materias || []).map((m) => m.id));
  const candidatas = (sesiones || []).filter((s) => s && ids.has(s.materiaId));
  const ordenadas = [...candidatas].sort((a, b) => {
    const fa = String(a.fecha || '');
    const fb = String(b.fecha || '');
    if (fa !== fb) return fa < fb ? 1 : -1;
    return (Number(b.creadaEn) || 0) - (Number(a.creadaEn) || 0);
  });
  return ordenadas[0]?.materiaId ?? materias?.[0]?.id ?? null;
}

/** Milisegundos medidos: acumulado más el tramo en curso (nunca negativo), acotado al tope. */
export function transcurridoMs(estado, ahora) {
  if (!estado) return 0;
  const acumulado = Math.max(0, Number(estado.acumuladoMs) || 0);
  const tramo = estado.desdeMs === null || estado.desdeMs === undefined ? 0 : Math.max(0, ahora - estado.desdeMs);
  return Math.min(TOPE_MS, acumulado + tramo);
}

export const estaEnPausa = (estado) => Boolean(estado) && (estado.desdeMs === null || estado.desdeMs === undefined);

/** Spec 310 (CA-5): más de 3 h corriendo sin pausa parece un cronómetro olvidado. */
export const OLVIDO_MS = 3 * 60 * 60000;
export const TEXTO_SIGUES_ESTUDIANDO = '¿Sigues estudiando?';
export const pareceOlvidado = (estado, ms) => Boolean(estado) && !estaEnPausa(estado) && ms > OLVIDO_MS;
export const TEXTO_AVISO_OLVIDO = 'Llevas más de 3 h: revisa el tiempo antes de guardar';

export const alcanzoTope = (estado, ahora) => Boolean(estado) && transcurridoMs(estado, ahora) >= TOPE_MS;

/** En pausa y en el tope (sin depender del reloj). */
export const enTopePausado = (estado) => estaEnPausa(estado) && Number(estado.acumuladoMs) >= TOPE_MS;

export function pausarCronometro(estado, ahora) {
  if (!estado || estaEnPausa(estado)) return estado;
  return { ...estado, desdeMs: null, acumuladoMs: transcurridoMs(estado, ahora) };
}

/** En el tope no se puede reanudar: devuelve el mismo estado. */
export function reanudarCronometro(estado, ahora) {
  if (!estado || !estaEnPausa(estado) || alcanzoTope(estado, ahora)) return estado;
  return { ...estado, desdeMs: ahora };
}

/** Estado pausado exactamente en el tope (12:00:00). */
export function aplicarTope(estado) {
  if (!estado) return estado;
  return { ...estado, desdeMs: null, acumuladoMs: TOPE_MS };
}

/** Minutos para el formulario: al más cercano, de 1 a 720. */
export function minutosDeCronometro(ms) {
  const n = Math.round((Number(ms) || 0) / 60000);
  return Math.min(MINUTOS_MAX, Math.max(1, n));
}

const dos = (n) => String(n).padStart(2, '0');

/** «MM:SS», o «H:MM:SS» a partir de una hora. */
export function formatearCronometro(ms) {
  const total = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0 ? `${h}:${dos(m)}:${dos(s)}` : `${dos(m)}:${dos(s)}`;
}

/** Duración leída por minutos (nunca por segundos): «1 hora y 5 minutos»; con `enPausa`, «…, en pausa». */
export function textoCronometroLeido(ms, enPausa = false) {
  const minutosTotales = Math.max(0, Math.floor((Number(ms) || 0) / 60000));
  let texto;
  if (minutosTotales < 1) {
    texto = 'menos de un minuto';
  } else {
    const h = Math.floor(minutosTotales / 60);
    const m = minutosTotales % 60;
    const partes = [];
    if (h > 0) partes.push(h === 1 ? '1 hora' : `${h} horas`);
    if (m > 0) partes.push(m === 1 ? '1 minuto' : `${m} minutos`);
    texto = partes.join(' y ');
  }
  return enPausa ? `${texto}, en pausa` : texto;
}

const materiaIdValido = (id) => typeof id === 'string' && id.length >= 1 && id.length <= 64;

const diaSiguiente = (fecha) => {
  const [a, m, d] = fecha.split('-').map(Number);
  return obtenerFechaLocal(new Date(a, m - 1, d + 1));
};

/**
 * Valida un estado guardado (texto JSON u objeto). Devuelve el estado saneado o null.
 * - `acumuladoMs` mayor que el tope se acota al tope; negativo o no numérico, null.
 * - `desdeMs` en el futuro se trata como `ahora` (tramo 0); NaN, null del estado.
 * - `fechaInicio` hasta 1 día después de hoy se acepta (cambio de zona horaria); más allá, null.
 */
export function leerEstadoCronometro(json, hoy = obtenerFechaLocal(), ahora = Date.now()) {
  let obj = json;
  if (typeof json === 'string') {
    try {
      obj = JSON.parse(json);
    } catch {
      return null;
    }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
  if (obj.version !== VERSION_CRONOMETRO) return null;
  // Ya registrado como sesión (no se pudo borrar tras guardar): no se vuelve a ofrecer.
  if (obj.registradoEn !== undefined) return null;
  if (!esFechaValida(obj.fechaInicio)) return null;
  if (esFechaValida(hoy) && obj.fechaInicio > diaSiguiente(hoy)) return null;
  if (!esNumero(obj.acumuladoMs) || obj.acumuladoMs < 0) return null;
  let desdeMs = null;
  if (obj.desdeMs !== null) {
    if (!esNumero(obj.desdeMs) || obj.desdeMs < 0) return null;
    desdeMs = Math.min(obj.desdeMs, ahora);
  }
  return {
    version: VERSION_CRONOMETRO,
    fechaInicio: obj.fechaInicio,
    desdeMs,
    acumuladoMs: Math.min(TOPE_MS, obj.acumuladoMs),
    ...(materiaIdValido(obj.materiaId) ? { materiaId: obj.materiaId } : {}),
  };
}
