import { TOKENS } from '../theme/tokens';
import { conNumero } from './plural';

/**
 * Motor del llenado diario del mapa de calor (Spec 004, ampliado en la Spec 077).
 * Seis áreas con el mismo peso: entreno o descanso, comida, agua, estudio, ánimo y sueño (Spec 090).
 * Fotos de progreso se tratan como insignia sin penalizar el score.
 */

const fechaValida = (f) => typeof f === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f);

/**
 * Las áreas de cada día (Spec 104, RF-6), en el orden de `calcularAreasDia`. Es la única lista:
 * la leyenda del mapa y «Tu año» toman de aquí el número y los nombres.
 */
export const AREAS_DEL_DIA = Object.freeze([
  { clave: 'entreno', nombre: 'entreno o descanso' },
  { clave: 'comida', nombre: 'comida' },
  { clave: 'agua', nombre: 'agua' },
  { clave: 'estudio', nombre: 'estudio' },
  { clave: 'animo', nombre: 'ánimo' },
  { clave: 'sueno', nombre: 'sueño' },
]);

const CLAVES_AREAS = AREAS_DEL_DIA.map((a) => a.clave);

/** Claves válidas en el orden de `AREAS_DEL_DIA`, sin repetidas (Spec 123). `null` si no hay ninguna. */
export const ordenarAreas = (lista) => {
  if (!Array.isArray(lista)) return null;
  const ordenadas = CLAVES_AREAS.filter((clave) => lista.includes(clave));
  return ordenadas.length > 0 ? ordenadas : null;
};

/**
 * «Cada día suma 6 áreas: entreno o descanso, comida, agua, estudio, ánimo y sueño.»
 * Spec 123 (RF-3): con una lista de claves, solo esas («Cada día suma 1 área: estudio.»).
 * Sin argumento (o con una lista no válida), las seis, como antes.
 */
export const textoAreasDelDia = (areas) => {
  const claves = ordenarAreas(areas) || CLAVES_AREAS;
  const nombres = AREAS_DEL_DIA.filter((a) => claves.includes(a.clave)).map((a) => a.nombre);
  const lista = nombres.length === 1 ? nombres[0] : `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`;
  return `Cada día suma ${conNumero(nombres.length, 'área', 'áreas')}: ${lista}.`;
};

/** Horas de sueño con las que el área se llena (Spec 090; las mismas que `UMBRAL_SUENO` de los descubrimientos). */
export const HORAS_SUENO_AREA = 7;

const numeroPositivo = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/**
 * Fracción 0–1 de cada área del día (Spec 077, RF-1). Agua, estudio, ánimo y sueño valen `null`
 * cuando todavía no cuentan (RF-2: antes del primer registro), así no apagan los días antiguos.
 * Spec 090: el ánimo suma por registrarlo (no por ser bueno); el sueño, horas / 7 con tope.
 *
 * @param {Object} [dia]
 * Spec 123 (RF-3): con `areasActivas`, las áreas que no están en la lista valen `null` (entreno y comida
 * incluidas). Sin `areasActivas`, el resultado es el de siempre.
 *
 * @param {{ metaKcal?: number|null, metaAgua?: number|null, aguaCuenta?: boolean, estudioCuenta?: boolean, animoCuenta?: boolean, suenoCuenta?: boolean, areasActivas?: string[] }} [contexto]
 * @returns {{ entreno: number|null, comida: number|null, agua: number|null, estudio: number|null, animo: number|null, sueno: number|null }}
 */
export function calcularAreasDia(dia = {}, contexto = {}) {
  const d = dia && typeof dia === 'object' ? dia : {};
  const c = contexto && typeof contexto === 'object' ? contexto : {};

  const entreno = d.hasWorkout || d.isRestDay ? 1 : 0;

  const porComidas = Math.min(numeroPositivo(d.comidasCount) / 3, 1);
  const metaKcal = numeroPositivo(c.metaKcal);
  const kcal = numeroPositivo(d.calorias);
  let porKcal = 0;
  if (metaKcal > 0) porKcal = kcal >= 0.9 * metaKcal ? 1 : kcal / metaKcal;
  const comida = Math.max(porComidas, porKcal);

  const metaAgua = numeroPositivo(c.metaAgua);
  const agua = c.aguaCuenta && metaAgua > 0 ? Math.min(numeroPositivo(d.aguaMl) / metaAgua, 1) : null;

  const estudio = c.estudioCuenta ? (numeroPositivo(d.minutosEstudio) > 0 ? 1 : 0) : null;

  const animo = c.animoCuenta ? (Number.isInteger(d.animo) ? 1 : 0) : null;
  const sueno = c.suenoCuenta ? Math.min(numeroPositivo(d.suenoHoras) / HORAS_SUENO_AREA, 1) : null;

  const areas = { entreno, comida, agua, estudio, animo, sueno };
  const activas = ordenarAreas(c.areasActivas);
  if (!activas) return areas;
  return Object.fromEntries(Object.entries(areas).map(([clave, valor]) => [clave, activas.includes(clave) ? valor : null]));
}

/**
 * Corte de RF-2 y metas con las que se mide cada día (Spec 077). Lo usan el resumen anual
 * y el resumen de un día vacío, para que ambos digan lo mismo.
 *
 * Spec 123: `areasActivas` (opcional) se devuelve tal cual; sin ella, el objeto es el de siempre.
 *
 * @param {{ agua?: Record<string, number>, sesionesEstudio?: Array, checkins?: Record<string, Object>, metaKcal?: number|null, metaAgua?: number|null, areasActivas?: string[] }} datos
 * @returns {{ primeraFechaAgua: string|null, primeraFechaEstudio: string|null, primeraFechaAnimo: string|null, primeraFechaSueno: string|null, metaKcal: number|null, metaAgua: number|null }}
 */
export function calcularContextoHabitos({
  agua = {},
  sesionesEstudio = [],
  checkins = {},
  metaKcal = null,
  metaAgua = null,
  areasActivas,
} = {}) {
  let primeraFechaAgua = null;
  Object.entries(agua && typeof agua === 'object' ? agua : {}).forEach(([fecha, ml]) => {
    if (!(Number(ml) > 0) || !fechaValida(fecha)) return;
    if (primeraFechaAgua === null || fecha < primeraFechaAgua) primeraFechaAgua = fecha;
  });
  let primeraFechaEstudio = null;
  (Array.isArray(sesionesEstudio) ? sesionesEstudio : []).forEach((s) => {
    if (!fechaValida(s?.fecha) || !(Number(s?.minutos) > 0)) return;
    if (primeraFechaEstudio === null || s.fecha < primeraFechaEstudio) primeraFechaEstudio = s.fecha;
  });
  // Spec 090: el corte del ánimo y del sueño es su primer registro, cada uno por separado.
  let primeraFechaAnimo = null;
  let primeraFechaSueno = null;
  Object.entries(checkins && typeof checkins === 'object' ? checkins : {}).forEach(([fecha, c]) => {
    if (!fechaValida(fecha) || !c || typeof c !== 'object') return;
    if (Number.isInteger(c.animo) && (primeraFechaAnimo === null || fecha < primeraFechaAnimo)) primeraFechaAnimo = fecha;
    if (Number(c.suenoHoras) > 0 && (primeraFechaSueno === null || fecha < primeraFechaSueno)) primeraFechaSueno = fecha;
  });
  const base = { primeraFechaAgua, primeraFechaEstudio, primeraFechaAnimo, primeraFechaSueno, metaKcal, metaAgua };
  return areasActivas === undefined ? base : { ...base, areasActivas };
}

/** Contexto de `calcularAreasDia` para una fecha concreta. */
export function contextoDeFecha(contextoHabitos, fecha) {
  const c = contextoHabitos || {};
  return {
    metaKcal: c.metaKcal ?? null,
    metaAgua: c.metaAgua ?? null,
    aguaCuenta: Boolean(c.primeraFechaAgua) && fecha >= c.primeraFechaAgua,
    estudioCuenta: Boolean(c.primeraFechaEstudio) && fecha >= c.primeraFechaEstudio,
    animoCuenta: Boolean(c.primeraFechaAnimo) && fecha >= c.primeraFechaAnimo,
    suenoCuenta: Boolean(c.primeraFechaSueno) && fecha >= c.primeraFechaSueno,
    // Spec 123: solo si viene, para que sin áreas elegidas el contexto sea idéntico al de antes.
    ...(c.areasActivas !== undefined ? { areasActivas: c.areasActivas } : {}),
  };
}

/**
 * Llenado del día (0.0 a 1.0): la media de las áreas que cuentan (Spec 077).
 * Sin contexto solo cuentan entreno y comida, al 50 % cada uno, como antes (Spec 004).
 *
 * @param {Object} [resumenDia={}]
 * @param {Object} [contexto={}] - ver `calcularAreasDia`
 * @returns {number} Score entre 0.0 y 1.0 (redondeado a 2 decimales)
 */
export function calcularScoreVaso(resumenDia = {}, contexto = {}) {
  if (!resumenDia || typeof resumenDia !== 'object') {
    return 0.0;
  }
  const valores = Object.values(calcularAreasDia(resumenDia, contexto)).filter((v) => v !== null);
  // Spec 123: si ninguna área marcada cuenta todavía ese día, el día queda vacío.
  if (valores.length === 0) return 0.0;
  const media = valores.reduce((a, b) => a + b, 0) / valores.length;
  return Math.max(0, Math.min(Number(media.toFixed(2)), 1));
}

/**
 * Mapea el score continuo (0.0 a 1.0) a uno de los 5 niveles de color visual (0 a 4).
 * - Nivel 0: score === 0.0 (vacío)
 * - Nivel 1: 0.0 < score <= 0.35 (tenue)
 * - Nivel 2: 0.35 < score <= 0.65 (medio)
 * - Nivel 3: 0.65 < score < 1.0 (intenso)
 * - Nivel 4: score >= 1.0 (vaso lleno 100%)
 * 
 * @param {number} score
 * @returns {number} Nivel entero entre 0 y 4
 */
export function obtenerNivelColor(score) {
  const num = Number(score) || 0;
  if (num <= 0) return 0;
  if (num <= 0.35) return 1;
  if (num <= 0.65) return 2;
  if (num < 1.0) return 3;
  return 4;
}

const H = TOKENS.colors.heatmap;
// Spec 104: color del porcentaje y de la barra del resumen del día. Va de más apagado a más claro, es
// distinto en cada nivel (el borde de los niveles 0 a 2 ahora es el mismo) y da ≥ 4,5:1 sobre surface.
const TINTA_NIVEL = [TOKENS.colors.textMuted, TOKENS.colors.textSecondary, H.level3.border, H.level1.text, TOKENS.colors.textPrimary];

const nivelDeTokens = (n, etiqueta, descripcion, leyenda) => {
  const t = H[`level${n}`];
  // Spec 110 (RF-5): con actividad (nivel 1 a 4) el borde es `bordeActividad` (≥ 3:1 frente al nivel 0).
  const borde = n >= 1 ? H.bordeActividad : t.border;
  return { fondo: t.bg, borde, texto: t.text, tinta: TINTA_NIVEL[n], etiqueta, descripcion, leyenda };
};

/**
 * Paleta de los 5 niveles (Spec 077, RF-4): sale de los tonos cálidos v3 «Grafito y salvia».
 * Spec 104: `leyenda` es el texto corto de cada nivel en `LeyendaNiveles`.
 */
export const PALETA_NIVELES_VASO = {
  0: nivelDeTokens(0, 'Nivel 0 de 4', 'Sin actividad', 'Nada'),
  1: nivelDeTokens(1, 'Nivel 1 de 4', 'Progreso inicial', 'Poco'),
  2: nivelDeTokens(2, 'Nivel 2 de 4', 'Medio día', 'La mitad'),
  3: nivelDeTokens(3, 'Nivel 3 de 4', 'Casi completo', 'Casi'),
  4: nivelDeTokens(4, 'Nivel 4 de 4', 'Día completo', 'Completo'),
};
