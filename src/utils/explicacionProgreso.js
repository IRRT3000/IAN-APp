/**
 * «Explicar mi progreso» con IA en la gráfica de cada ejercicio (Spec 124, RF-5): clave de la caché, contexto,
 * prompt, esquema y validación. Funciones puras.
 * Viajan el nombre del ejercicio, la métrica y los puntos visibles (fecha y valor, como mucho 60) y, desde la
 * Spec 268, las series de la última sesión (peso y repeticiones, como mucho 10). Nunca notas, otros datos del usuario
 * ni la clave.
 */
import { formatearDecimal } from './formatoNumero';
import { EJEMPLO_NUMEROS_CON_CIFRAS, REGLA_NUMEROS_CON_CIFRAS, REGLA_ORTOGRAFIA, recortarTextoIA } from './textoIA';
import { fechaLegibleIA, humanizarFechasISO } from './dateUtilsLocal';
import { normalizarNombre } from './progresoEjercicio';
import { cuentaParaRecords, esSerieSegundos, pesoEfectivo } from './tipoSerie';
import { nombreCanonicoEjercicio } from './nombresEjercicio';

export const PREFIJO_EXPLICACION_PROGRESO = '@fitness_tracker_explicacion_progreso_v1:';
/** Como mucho 30 explicaciones guardadas: al guardar y al restaurar se quitan las de `creadoEn` más antiguo. */
export const MAX_EXPLICACIONES_PROGRESO = 30;
export const LARGO_RESUMEN_PROGRESO = 240;
export const LARGO_CONSEJO_PROGRESO = 160;
export const MAX_PUNTOS_EXPLICACION = 60;
const LARGO_NOMBRE_CLAVE = 80;
/** Spec 268 (CA-7): series de la última sesión que viajan, como mucho. */
const MAX_SERIES_ULTIMA_SESION = 10;

export const METRICAS_EXPLICACION = Object.freeze(['mejor1RM', 'pesoMaximo', 'volumen', 'maxReps', 'maxSegundos']);
const NOMBRE_METRICA = Object.freeze({
  mejor1RM: '1RM estimado',
  pesoMaximo: 'peso máximo',
  volumen: 'volumen (kg × repeticiones)',
  // Spec 260 (CA-5): peso corporal y ejercicios por tiempo.
  maxReps: 'repeticiones (la mejor serie de cada sesión)',
  maxSegundos: 'tiempo (la serie más larga de cada sesión)',
});
/** Spec 260 (CA-5): unidad de cada punto del prompt. */
const UNIDAD_METRICA = Object.freeze({ maxReps: 'repeticiones', maxSegundos: 'segundos' });

/** Sufijo estricto de la clave en el respaldo (B3): `<nombre sin «:»>:<métrica>:<AAAA-MM-DD>`. */
export const SUFIJO_EXPLICACION_PROGRESO = /^[^:]{1,80}:(mejor1RM|pesoMaximo|volumen|maxReps|maxSegundos):\d{4}-\d{2}-\d{2}$/;

/** Nombre del ejercicio para la clave: normalizado, sin «:» (cambiados por un espacio) y con 80 caracteres como mucho. */
export function nombreParaClave(nombre) {
  return normalizarNombre(nombre).replace(/:/g, ' ').replace(/\s+/g, ' ').trim().slice(0, LARGO_NOMBRE_CLAVE).trim();
}

/** `@fitness_tracker_explicacion_progreso_v1:<ejercicio>:<metrica>:<fecha del último punto>`, o null. */
export function claveExplicacionProgreso(nombre, metrica, fecha) {
  const ejercicio = nombreParaClave(nombre);
  if (!ejercicio || !METRICAS_EXPLICACION.includes(metrica) || typeof fecha !== 'string') return null;
  const sufijo = `${ejercicio}:${metrica}:${fecha}`;
  return SUFIJO_EXPLICACION_PROGRESO.test(sufijo) ? `${PREFIJO_EXPLICACION_PROGRESO}${sufijo}` : null;
}

export const RANGOS_EXPLICACION = Object.freeze(['ultimas', '3m', '1a', 'todo']);

/**
 * Firma corta de los puntos enviados (M2): FNV-1a de 32 bits sobre «fecha:valor» en base 36. Si cambian las
 * sesiones del rango (aunque la última fecha sea la misma), la explicación guardada ya no vale.
 */
export function firmaPuntos(puntos) {
  const texto = (Array.isArray(puntos) ? puntos : []).map((p) => `${p?.fecha}:${p?.valor}`).join('|');
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i += 1) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

const textoValido = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;

/**
 * Forma del valor guardado (y del que llega en un respaldo): `{ resumen ≤ 240, consejo ≤ 160, creadoEn }` y, opcionales,
 * `firma` (texto de 1 a 16 caracteres) y `rango` (de `RANGOS_EXPLICACION`).
 */
export function esExplicacionProgresoValida(valor) {
  return (
    Boolean(valor) &&
    typeof valor === 'object' &&
    !Array.isArray(valor) &&
    textoValido(valor.resumen, LARGO_RESUMEN_PROGRESO) &&
    textoValido(valor.consejo, LARGO_CONSEJO_PROGRESO) &&
    typeof valor.creadoEn === 'number' &&
    Number.isFinite(valor.creadoEn) &&
    valor.creadoEn > 0 &&
    (valor.firma === undefined || (typeof valor.firma === 'string' && /^[0-9a-z]{1,16}$/.test(valor.firma))) &&
    (valor.rango === undefined || RANGOS_EXPLICACION.includes(valor.rango))
  );
}

/** Esquema de respuesta en el formato OpenAPI de Gemini. */
export const ESQUEMA_EXPLICACION_PROGRESO = Object.freeze({
  type: 'OBJECT',
  properties: {
    // Sin `maxLength` (M7): ningún otro esquema lo usa y no está probado con la API; `validarExplicacionProgreso` recorta.
    resumen: { type: 'STRING' },
    consejo: { type: 'STRING' },
  },
  required: ['resumen', 'consejo'],
  propertyOrdering: ['resumen', 'consejo'],
});

/**
 * Spec 268 (CA-7): `{ fecha, series }` con las series de la última sesión que cuentan para récords (de `seriesTodas`
 * de `ultimaSesionEjercicio`), o null.
 */
function seriesUltimaSesion(ultimaSesion) {
  if (typeof ultimaSesion?.fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(ultimaSesion.fecha)) return null;
  if (!Array.isArray(ultimaSesion.seriesTodas)) return null;
  const series = ultimaSesion.seriesTodas
    .filter(cuentaParaRecords)
    .slice(0, MAX_SERIES_ULTIMA_SESION)
    .map((s) => ({ peso: pesoEfectivo(s), repeticiones: s.repeticiones, ...(esSerieSegundos(s) ? { segundos: true } : {}) }));
  return series.length > 0 ? { fecha: ultimaSesion.fecha, series } : null;
}

/**
 * Contexto que se envía: el nombre visible del ejercicio, la métrica, los puntos visibles y (Spec 268) las series de
 * la última sesión.
 * @param {{ nombre: string, metrica: string, puntos: Array<{ fecha: string, valor: number }>, ultimaSesion?: object }} datos
 */
export function construirContextoProgreso({ nombre, metrica, puntos, ultimaSesion } = {}) {
  const lista = (Array.isArray(puntos) ? puntos : [])
    .filter((p) => typeof p?.fecha === 'string' && Number.isFinite(p?.valor) && p.valor > 0)
    .slice(-MAX_PUNTOS_EXPLICACION)
    .map((p) => ({ fecha: p.fecha, valor: p.valor }));
  const ejercicio = String(nombreCanonicoEjercicio(nombre) || '').replace(/\s+/g, ' ').trim().slice(0, LARGO_NOMBRE_CLAVE);
  if (!ejercicio || !METRICAS_EXPLICACION.includes(metrica) || lista.length === 0) return null;
  const agrupado = Array.isArray(puntos) && puntos[0]?.agrupado ? puntos[0].agrupado : null;
  const ultima = seriesUltimaSesion(ultimaSesion);
  return { ejercicio, metrica, puntos: lista, agrupado, ...(ultima ? { ultimaSesion: ultima } : {}) };
}

/** Spec 268 (CA-7): «80 kg × 8», «peso corporal × 10» o «40 s». */
export const textoSerieProgreso = (s) =>
  s.segundos
    ? `${s.repeticiones} s`
    : s.peso > 0
      ? `${formatearDecimal(s.peso, { decimales: 2 })} kg × ${s.repeticiones}`
      : `peso corporal × ${s.repeticiones}`;

/** Prompt de la explicación. El nombre del ejercicio va entre comillas como dato, no como instrucción. */
export function construirPromptExplicacionProgreso(c) {
  const nombreMetrica = NOMBRE_METRICA[c.metrica];
  const unidad = UNIDAD_METRICA[c.metrica] ?? 'kg';
  const lineas = c.puntos.map((p) => `- ${fechaLegibleIA(p.fecha)}: ${formatearDecimal(p.valor, { decimales: 2 })} ${unidad}`);
  const grupo =
    c.agrupado === 'semana'
      ? 'Cada punto es la mejor sesión de su semana.'
      : c.agrupado === 'mes'
        ? 'Cada punto es la mejor sesión de su mes.'
        : 'Cada punto es una sesión.';
  // Spec 256 (CA-5): el 1RM estimado es un cálculo, no un peso levantado. La Spec 260 debe conservar esta línea.
  const nota1RM =
    c.metrica === 'mejor1RM'
      ? '\nEl valor es un 1RM estimado: un cálculo a partir del peso y las repeticiones, no un peso levantado. Nunca digas que la persona levantó esa cifra (nada de «levantaste»).'
      : '';
  const lineaUltima = c.ultimaSesion
    ? `\n\nÚLTIMA SESIÓN (${fechaLegibleIA(c.ultimaSesion.fecha)}): ${c.ultimaSesion.series.map(textoSerieProgreso).join(', ')}`
    : '';
  return `Actúa como un entrenador de fuerza cercano y prudente.
Explica en español sencillo la evolución de ${nombreMetrica} en el ejercicio "${c.ejercicio}" con estos puntos. No inventes datos. Si hay estancamiento de 3 o más sesiones, sugiere un cambio concreto y prudente.

PUNTOS (fecha: valor). ${grupo}${nota1RM}
${lineas.join('\n')}${lineaUltima}

REGLAS:
1. Usa solo los datos de arriba; no inventes cifras, fechas ni ejercicios.
2. Sin reproches, sin culpa y nada médico. Sin emojis. Español neutro, en segunda persona.
3. "resumen": cómo ha ido, máximo ${LARGO_RESUMEN_PROGRESO} caracteres.
4. "consejo": una sola idea concreta para las próximas sesiones, con una cifra sacada de los datos, máximo ${LARGO_CONSEJO_PROGRESO} caracteres. Si en la última sesión hizo las mismas repeticiones en todas las series con el mismo peso, propón un paso de peso pequeño (2,5 kg, o de 1 a 2 kg en mancuernas) o una repetición más; si no, las repeticiones objetivo con el mismo peso. En peso corporal, una o dos repeticiones más; en tiempo, unos segundos más. Nunca un consejo sin cifras como «mantén la constancia» o «cuida la técnica».
5. Si mencionas una fecha, escríbela como «el domingo 29 de noviembre»; nunca en formato AAAA-MM-DD.
6. ${REGLA_NUMEROS_CON_CIFRAS} ${EJEMPLO_NUMEROS_CON_CIFRAS}
7. ${REGLA_ORTOGRAFIA}

Devuelve solo el objeto JSON del esquema.`;
}

/** Valida y normaliza la respuesta: corta a 240/160 caracteres y devuelve null si falta un campo o está vacío. */
export function validarExplicacionProgreso(json) {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return null;
  if (typeof json.resumen !== 'string' || typeof json.consejo !== 'string') return null;
  const resumen = recortarTextoIA(humanizarFechasISO(json.resumen), LARGO_RESUMEN_PROGRESO);
  const consejo = recortarTextoIA(humanizarFechasISO(json.consejo), LARGO_CONSEJO_PROGRESO);
  if (!resumen || !consejo) return null;
  return { resumen, consejo };
}
