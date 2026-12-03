/**
 * «Mi próxima sesión»: el porqué redactado con IA (Spec 272). Clave de la caché, firma, contexto, prompt, esquema y
 * validación. Funciones puras.
 * La IA solo redacta el porqué: la decisión la toma la regla de la Spec 271 y nunca cambia.
 * Viajan el nombre del ejercicio, el tipo y el modo de la decisión, las series sugeridas, las 3 últimas sesiones
 * válidas (como mucho 10 series cada una), el objetivo y los días de entreno por semana. Nunca notas, nombre de la
 * persona, fecha de nacimiento, edad, peso corporal, 1RM ni la clave.
 */
import { REGLA_NUMEROS_CON_CIFRAS, EJEMPLO_NUMEROS_CON_CIFRAS, REGLA_ORTOGRAFIA, recortarTextoIA } from './textoIA';
import { fechaLegibleIA, humanizarFechasISO } from './dateUtilsLocal';
import { nombreParaClave, textoSerieProgreso } from './explicacionProgreso';
import { nombreCanonicoEjercicio } from './nombresEjercicio';
import { etiquetaObjetivo } from './textosObjetivo';
import { textoProgresion } from './progresionSugerida';

export const PREFIJO_PROGRESION_IA = '@fitness_tracker_progresion_ia_v1:';
/** Como mucho 30 frases guardadas: al guardar se quitan las de `creadoEn` más antiguo. */
export const MAX_PROGRESIONES_IA = 30;
export const LARGO_PORQUE = 160;
const LARGO_NOMBRE = 80;
const MAX_SESIONES = 3;
const MAX_SERIES = 10;
const TIPOS = Object.freeze(['subirPeso', 'subirReps', 'repetir', 'descarga']);
const MODOS = Object.freeze(['carga', 'corporal', 'tiempo']);
const RE_FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** `@fitness_tracker_progresion_ia_v1:<ejercicio>:<AAAA-MM-DD de la última sesión>`, o null. */
export function claveProgresionIA(nombre, fecha) {
  const ejercicio = nombreParaClave(nombre);
  if (!ejercicio || typeof fecha !== 'string' || !RE_FECHA.test(fecha)) return null;
  return `${PREFIJO_PROGRESION_IA}${ejercicio}:${fecha}`;
}

const serieLimpia = (s) => ({
  peso: Number(s?.peso) || 0,
  repeticiones: Number(s?.repeticiones) || 0,
  ...(s?.segundos === true ? { segundos: true } : {}),
});

/**
 * CA-1: contexto que se envía, o null con `pocosDatos` o sin sesiones.
 * @param {{ nombre: string, decision: object, sesiones: Array<{ fecha: string, series: Array }>, perfil?: object }} datos
 */
export function construirContextoProgresion({ nombre, decision, sesiones, perfil } = {}) {
  if (!decision || !TIPOS.includes(decision.tipo) || !MODOS.includes(decision.modo)) return null;
  const ejercicio = String(nombreCanonicoEjercicio(nombre) || '').replace(/\s+/g, ' ').trim().slice(0, LARGO_NOMBRE);
  const lista = (Array.isArray(sesiones) ? sesiones : [])
    .filter((s) => typeof s?.fecha === 'string' && RE_FECHA.test(s.fecha) && Array.isArray(s.series) && s.series.length > 0)
    .slice(-MAX_SESIONES)
    .map((s) => ({ fecha: s.fecha, series: s.series.slice(0, MAX_SERIES).map(serieLimpia) }));
  const series = [...(decision.previas ?? []), ...(Array.isArray(decision.series) ? decision.series : [])]
    .slice(0, MAX_SERIES)
    .map(serieLimpia);
  if (!ejercicio || lista.length === 0 || series.length === 0) return null;
  const objetivo =
    typeof perfil?.objetivo === 'string' && perfil.objetivo.trim() ? etiquetaObjetivo(perfil.objetivo.trim()) : null;
  const dias = perfil?.diasEntrenoSemana;
  const diasEntrenoSemana = Number.isInteger(dias) && dias >= 0 && dias <= 7 ? dias : null;
  return {
    ejercicio,
    tipo: decision.tipo,
    modo: decision.modo,
    series,
    porque: textoProgresion(decision).porque,
    sesiones: lista,
    objetivo,
    diasEntrenoSemana,
  };
}

/**
 * Firma corta (FNV-1a de 32 bits en base 36) del tipo, el modo, las series sugeridas y las series de las sesiones
 * del contexto: si cambia la decisión o se edita una sesión anterior, la frase guardada ya no vale.
 * Copia consciente del bucle de `firmaPuntos` (no se toca la caché de «Explicar mi progreso»).
 */
export function firmaProgresionIA(contexto) {
  const texto = JSON.stringify({
    tipo: contexto?.tipo,
    modo: contexto?.modo,
    series: contexto?.series,
    porque: contexto?.porque,
    sesiones: (contexto?.sesiones ?? []).map((s) => s.series),
  });
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i += 1) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

/** Forma del valor guardado: `{ porque ≤ 160, firma, creadoEn }`. */
export function esProgresionIAValida(valor) {
  return (
    Boolean(valor) &&
    typeof valor === 'object' &&
    !Array.isArray(valor) &&
    typeof valor.porque === 'string' &&
    valor.porque.trim().length > 0 &&
    valor.porque.length <= LARGO_PORQUE &&
    typeof valor.firma === 'string' &&
    /^[0-9a-z]{1,16}$/.test(valor.firma) &&
    typeof valor.creadoEn === 'number' &&
    Number.isFinite(valor.creadoEn) &&
    valor.creadoEn > 0
  );
}

/** CA-3: esquema de respuesta en el formato OpenAPI de Gemini. */
export const ESQUEMA_PROGRESION_IA = Object.freeze({
  type: 'OBJECT',
  properties: { porque: { type: 'STRING' } },
  required: ['porque'],
  propertyOrdering: ['porque'],
});

const TEXTO_TIPO = Object.freeze({
  subirPeso: 'subir peso',
  subirReps: 'sumar repeticiones',
  repetir: 'repetir las mismas series de la última vez',
  descarga: 'una sesión ligera, con menos peso',
});
const TEXTO_MODO = Object.freeze({ carga: 'con peso', corporal: 'con peso corporal', tiempo: 'por tiempo' });

const lineaSeries = (series) => series.map((s) => textoSerieProgreso(s)).join(', ');

/** CA-2: prompt del porqué. El nombre del ejercicio va entre comillas como dato, no como instrucción. */
export function construirPromptProgresion(c) {
  const sesiones = c.sesiones.map((s) => `- ${fechaLegibleIA(s.fecha)}: ${lineaSeries(s.series)}`).join('\n');
  const extra = [
    c.objetivo ? `OBJETIVO DE LA PERSONA: ${c.objetivo}` : null,
    c.diasEntrenoSemana !== null ? `DÍAS DE ENTRENO POR SEMANA: ${c.diasEntrenoSemana}` : null,
  ]
    .filter(Boolean)
    .join('\n');
  const reglaSubir =
    c.tipo === 'subirPeso'
      ? ''
      : ' Esta vez la sugerencia no es subir peso: no hables de subir peso.';
  return `Actúa como un entrenador de fuerza cercano y prudente.
La app ya decidió la sugerencia para la próxima sesión del ejercicio "${c.ejercicio}". Explica en una o dos frases, en español sencillo y en segunda persona, por qué la app sugiere esto, con las cifras de abajo. No cambies la sugerencia ni propongas otra.

SUGERENCIA DE LA APP (${TEXTO_MODO[c.modo]}): ${TEXTO_TIPO[c.tipo]}. Próxima vez: ${lineaSeries(c.series)}
MOTIVO DE LA APP: ${c.porque}

ÚLTIMAS SESIONES:
${sesiones}${extra ? `\n\n${extra}` : ''}

REGLAS:
1. Usa solo estos datos; no inventes cifras, fechas ni ejercicios. Si nombras un peso, usa solo los pesos de arriba. Explica la sugerencia con ese motivo; no des otro y no digas cuántas series o repeticiones logró si no está en los datos.
2. Llámala siempre «sugerencia».
3. No hables de dolor, lesiones, salud, medicamentos ni suplementos, ni del 1RM.${reglaSubir}
4. Escribe los pesos con cifras y «kg» después de un espacio, como «80 kg»; nunca en libras.
5. Si mencionas una fecha, escríbela como «el domingo 29 de noviembre»; nunca en formato AAAA-MM-DD.
6. "porque": máximo ${LARGO_PORQUE} caracteres. Sin emojis, sin reproches y nada médico.
7. ${REGLA_NUMEROS_CON_CIFRAS} ${EJEMPLO_NUMEROS_CON_CIFRAS}
8. ${REGLA_ORTOGRAFIA}

Devuelve solo el objeto JSON del esquema.`;
}

const sinTildes = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const PROHIBIDAS = ['dolor', 'lesion', 'medic', 'medicament', 'suplement', '1rm'];
const RE_KG = /(\d+(?:[.,]\d+)?)\s*(?:kg|kilogramos?|kilos?)(?![\p{L}])/giu;
const RE_LIBRAS = /\d\s*(?:lb|lbs|libras?)(?![\p{L}])/u;
const RE_SUBIR = /(?:^|[^\p{L}])(?:sube|subir|subes|subas|subamos)(?![\p{L}])/u;
const redondear2 = (n) => Math.round(n * 100) / 100;

/**
 * CA-4: `{ porque }` o null. Pasa por `humanizarFechasISO`, deja los pesos como «N kg» y recorta a 160 caracteres.
 * Null si falta el campo, si queda vacío, si nombra algo prohibido, un peso en libras, un peso que no está en el
 * contexto o (si la decisión no es subir peso) «sube»/«subir» en la misma frase que un peso en kg.
 */
export function validarProgresionIA(json, contexto) {
  if (!json || typeof json !== 'object' || Array.isArray(json) || typeof json.porque !== 'string') return null;
  const normalizado = humanizarFechasISO(json.porque).replace(RE_KG, '$1 kg');
  const comparable = sinTildes(normalizado);
  if (PROHIBIDAS.some((p) => comparable.includes(p)) || RE_LIBRAS.test(comparable)) return null;
  const permitidos = new Set(
    [...(contexto?.series ?? []), ...(contexto?.sesiones ?? []).flatMap((s) => s.series)]
      .map((s) => redondear2(Number(s?.peso) || 0))
      .filter((p) => p > 0)
  );
  for (const m of normalizado.matchAll(RE_KG)) {
    if (!permitidos.has(redondear2(Number(m[1].replace(',', '.'))))) return null;
  }
  if (contexto?.tipo !== 'subirPeso') {
    const frases = comparable.split(/[.!?]+/);
    if (frases.some((f) => RE_SUBIR.test(f) && /\d\s*kg/.test(f))) return null;
  }
  const porque = recortarTextoIA(normalizado, LARGO_PORQUE);
  return porque ? { porque } : null;
}
