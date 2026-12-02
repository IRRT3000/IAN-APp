/**
 * «Plan de repaso» de Estudio (Spec 117, RF-4, I5, I6): contexto, prompt, esquema y validación. Funciones puras.
 * Mira las sesiones de los últimos 14 días (todas las de `cargarSesionesEstudio`): materia (por su `nombre`),
 * tema, minutos, último día y comprensión. Nunca los apuntes ni la clave. Complementa el análisis del día
 * (que necesita apuntes de hoy y mira 7 días): este no usa apuntes y dice cuándo repasar.
 */
import { esFechaValida } from './dateUtilsLocal';
import { REGLA_ORTOGRAFIA } from './textoIA';
import { diasEntre, sumarDias } from './tendenciaPeso';

export const PREFIJO_PLAN_REPASO = '@fitness_tracker_plan_repaso_v1:';
export const MAX_DIAS_PLAN_REPASO = 30;
export const DIAS_VENTANA_REPASO = 14;
export const MAX_ITEMS_REPASO = 5;
export const LARGO_MOTIVO_REPASO = 100;
export const CUANDO_REPASO = Object.freeze(['hoy', 'mañana', 'esta semana']);
/** Tope de temas distintos que viajan (los más recientes). */
export const MAX_TEMAS_CONTEXTO = 30;
const LARGO_MATERIA = 80;
const LARGO_TEMA = 120;
const LARGO_FIRMA = 400;
export const SIN_INDICAR = 'sin indicar';

/** Esquema de respuesta en el formato OpenAPI de Gemini. */
export const ESQUEMA_PLAN_REPASO = Object.freeze({
  type: 'OBJECT',
  properties: {
    items: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          materia: { type: 'STRING' },
          tema: { type: 'STRING' },
          cuando: { type: 'STRING', enum: [...CUANDO_REPASO] },
          motivo: { type: 'STRING' },
        },
        required: ['materia', 'tema', 'cuando', 'motivo'],
        propertyOrdering: ['materia', 'tema', 'cuando', 'motivo'],
      },
    },
  },
  required: ['items'],
  propertyOrdering: ['items'],
});

/**
 * Mismo criterio que `limpiarTextoUsuario` de `gemini.js` (sin importarlo: evita el ciclo con el servicio):
 * recorte por puntos de código y comillas dobles cambiadas por simples. Además junta los espacios.
 */
export const limpiarTextoRepaso = (texto, max) =>
  Array.from(String(texto ?? '').replace(/\s+/g, ' ').trim())
    .slice(0, max)
    .join('')
    .replace(/"/g, "'");

/** Clave para comparar sin mayúsculas, acentos ni espacios de más. */
const normalizar = (t) =>
  String(t ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

/**
 * Contexto del plan: un tema por (materia, tema) de los últimos 14 días, el más reciente primero.
 * @param {Array} sesiones - todas las sesiones de estudio
 * @param {string} hoy - «YYYY-MM-DD» local
 * @param {Array} materias - para nombrar cada materia por su `nombre`
 */
export function contextoRepaso(sesiones, hoy, materias = []) {
  if (!esFechaValida(hoy)) return { hoy, temas: [], firma: '' };
  const desde = sumarDias(hoy, -(DIAS_VENTANA_REPASO - 1));
  const nombrePorId = new Map(
    (Array.isArray(materias) ? materias : []).filter((m) => m && m.id != null).map((m) => [m.id, m.nombre])
  );
  const grupos = new Map();
  (Array.isArray(sesiones) ? sesiones : []).forEach((s) => {
    if (!s || !esFechaValida(s.fecha) || s.fecha < desde || s.fecha > hoy) return;
    const materia = limpiarTextoRepaso(nombrePorId.get(s.materiaId) ?? '', LARGO_MATERIA);
    const tema = limpiarTextoRepaso(s.tema, LARGO_TEMA);
    if (!materia || !tema) return;
    const clave = `${normalizar(materia)}|${normalizar(tema)}`;
    const minutos = Number.isFinite(Number(s.minutos)) && Number(s.minutos) > 0 ? Math.round(Number(s.minutos)) : 0;
    const previo = grupos.get(clave);
    if (!previo) {
      grupos.set(clave, {
        materia,
        tema,
        minutos,
        sesiones: 1,
        ultimaFecha: s.fecha,
        comprension: typeof s.comprension === 'string' && s.comprension ? s.comprension : null,
      });
      return;
    }
    const masReciente = s.fecha > previo.ultimaFecha;
    grupos.set(clave, {
      ...previo,
      minutos: previo.minutos + minutos,
      sesiones: previo.sesiones + 1,
      ultimaFecha: masReciente ? s.fecha : previo.ultimaFecha,
      // La comprensión que cuenta es la de la sesión más reciente que la indicó.
      comprension:
        masReciente && typeof s.comprension === 'string' && s.comprension
          ? s.comprension
          : previo.comprension ?? (typeof s.comprension === 'string' && s.comprension ? s.comprension : null),
    });
  });
  const temas = [...grupos.values()]
    .sort((a, b) => (a.ultimaFecha === b.ultimaFecha ? 0 : a.ultimaFecha > b.ultimaFecha ? -1 : 1))
    .slice(0, MAX_TEMAS_CONTEXTO)
    .map((t) => ({ ...t, diasDesde: diasEntre(t.ultimaFecha, hoy) }));
  return {
    hoy,
    temas,
    firma: temas
      .map((t) => `${normalizar(t.materia)}|${normalizar(t.tema)}|${t.ultimaFecha}`)
      .join(';')
      .slice(0, LARGO_FIRMA),
  };
}

/** Prompt del plan. La comprensión `null` viaja como «sin indicar» y no cuenta como baja (I5). */
export function construirPromptPlanRepaso(c) {
  const lineas = c.temas
    .map(
      (t, i) =>
        `${i + 1}. Materia "${t.materia}", tema "${t.tema}": ${t.sesiones} ${t.sesiones === 1 ? 'sesión' : 'sesiones'}, ${t.minutos} min, último repaso hace ${t.diasDesde} ${t.diasDesde === 1 ? 'día' : 'días'}, comprensión: ${t.comprension ?? SIN_INDICAR}.`
    )
    .join('\n');
  return `Actúa como un tutor de estudio sobrio y cercano. Arma un plan de repaso corto con los temas que esta persona estudió en los últimos ${DIAS_VENTANA_REPASO} días.

HOY ES ${c.hoy}. TEMAS:
${lineas}

REGLAS:
1. Da prioridad a los temas con comprensión baja («No tanto» o «Nada») o que hace más días que no se repasan.
2. «${SIN_INDICAR}» significa que no lo marcó: no lo trates como comprensión baja.
3. Usa solo materias y temas de la lista, escritos exactamente como aparecen entre comillas. No inventes temas.
4. "items": de 1 a ${MAX_ITEMS_REPASO} elementos, sin repetir tema.
5. "cuando": exactamente uno de ${CUANDO_REPASO.map((c2) => `"${c2}"`).join(', ')}.
6. "motivo": por qué repasarlo, máximo ${LARGO_MOTIVO_REPASO} caracteres. Sin emojis, español neutro, en segunda persona, sin reproches.
7. ${REGLA_ORTOGRAFIA}

Devuelve solo el objeto JSON del esquema.`;
}

/** Corte por puntos de código (no parte emojis), igual que mide `esTextoHasta`. */
const recortar = (v, max) => {
  const limpio = v.replace(/\s+/g, ' ').trim();
  const puntos = Array.from(limpio);
  return puntos.length > max ? `${puntos.slice(0, max - 1).join('').trimEnd()}…` : limpio;
};

/**
 * Valida y normaliza la respuesta (I6). Compara contra los valores ya limpiados tal como se enviaron: la
 * pareja materia y tema debe estar en `temas`; si no, el elemento se descarta. Un `cuando` fuera de la lista
 * también. Quita los repetidos y corta a 5. `null` si no queda ninguno o la forma no sirve.
 * @param {Object} json
 * @param {Array<{materia: string, tema: string}>} temas - los enviados
 */
export function validarPlanRepaso(json, temas = []) {
  if (!json || typeof json !== 'object' || Array.isArray(json) || !Array.isArray(json.items)) return null;
  const enviados = new Map(
    (Array.isArray(temas) ? temas : []).map((t) => [`${normalizar(t.materia)}|${normalizar(t.tema)}`, t])
  );
  const vistos = new Set();
  const items = [];
  json.items.forEach((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return;
    if (typeof item.materia !== 'string' || typeof item.tema !== 'string' || typeof item.motivo !== 'string') return;
    const clave = `${normalizar(item.materia)}|${normalizar(item.tema)}`;
    const enviado = enviados.get(clave);
    if (!enviado || vistos.has(clave)) return;
    if (!CUANDO_REPASO.includes(item.cuando)) return;
    const motivo = recortar(item.motivo, LARGO_MOTIVO_REPASO);
    if (!motivo) return;
    vistos.add(clave);
    items.push({ materia: enviado.materia, tema: enviado.tema, cuando: item.cuando, motivo });
  });
  const cortados = items.slice(0, MAX_ITEMS_REPASO);
  return cortados.length ? { items: cortados } : null;
}

// Mismo criterio que el corte (`limpiarTextoRepaso` cuenta puntos de código con Array.from).
const esTextoHasta = (v, max) => typeof v === 'string' && v.trim().length > 0 && Array.from(v).length <= max;
const esObjetoPlano = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const sinProto = (v) => !Object.prototype.hasOwnProperty.call(v, '__proto__');

/**
 * ¿Es una entrada guardada válida? `{ fecha, plan: { items }, creadoEn, firma }` (lectura y respaldo, I2).
 * Con `clave`, la fecha debe coincidir con la de la clave.
 */
export function esPlanRepasoValido(entrada, clave) {
  if (!esObjetoPlano(entrada) || !sinProto(entrada)) return false;
  if (!esFechaValida(entrada.fecha)) return false;
  if (typeof clave === 'string' && clave !== `${PREFIJO_PLAN_REPASO}${entrada.fecha}`) return false;
  if (!Number.isFinite(entrada.creadoEn)) return false;
  if (entrada.firma !== undefined && !(typeof entrada.firma === 'string' && entrada.firma.length <= LARGO_FIRMA)) return false;
  const p = entrada.plan;
  if (!esObjetoPlano(p) || !sinProto(p) || !Array.isArray(p.items)) return false;
  if (p.items.length < 1 || p.items.length > MAX_ITEMS_REPASO) return false;
  return p.items.every(
    (i) =>
      esObjetoPlano(i) &&
      sinProto(i) &&
      esTextoHasta(i.materia, LARGO_MATERIA) &&
      esTextoHasta(i.tema, LARGO_TEMA) &&
      CUANDO_REPASO.includes(i.cuando) &&
      esTextoHasta(i.motivo, LARGO_MOTIVO_REPASO)
  );
}
