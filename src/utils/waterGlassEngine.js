import { TOKENS } from '../theme/tokens';

/**
 * Motor del llenado diario del mapa de calor (Spec 004, ampliado en la Spec 077).
 * Cuatro áreas con el mismo peso: entreno o descanso, comida, agua y estudio.
 * Fotos de progreso se tratan como insignia sin penalizar el score.
 */

const numeroPositivo = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/**
 * Fracción 0–1 de cada área del día (Spec 077, RF-1). El agua y el estudio valen `null`
 * cuando todavía no cuentan (RF-2: antes del primer registro), así no apagan los días antiguos.
 *
 * @param {Object} [dia]
 * @param {{ metaKcal?: number|null, metaAgua?: number|null, aguaCuenta?: boolean, estudioCuenta?: boolean }} [contexto]
 * @returns {{ entreno: number, comida: number, agua: number|null, estudio: number|null }}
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

  return { entreno, comida, agua, estudio };
}

const fechaValida = (f) => typeof f === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f);

/**
 * Corte de RF-2 y metas con las que se mide cada día (Spec 077). Lo usan el resumen anual
 * y el resumen de un día vacío, para que ambos digan lo mismo.
 *
 * @param {{ agua?: Record<string, number>, sesionesEstudio?: Array, metaKcal?: number|null, metaAgua?: number|null }} datos
 * @returns {{ primeraFechaAgua: string|null, primeraFechaEstudio: string|null, metaKcal: number|null, metaAgua: number|null }}
 */
export function calcularContextoHabitos({ agua = {}, sesionesEstudio = [], metaKcal = null, metaAgua = null } = {}) {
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
  return { primeraFechaAgua, primeraFechaEstudio, metaKcal, metaAgua };
}

/** Contexto de `calcularAreasDia` para una fecha concreta. */
export function contextoDeFecha(contextoHabitos, fecha) {
  const c = contextoHabitos || {};
  return {
    metaKcal: c.metaKcal ?? null,
    metaAgua: c.metaAgua ?? null,
    aguaCuenta: Boolean(c.primeraFechaAgua) && fecha >= c.primeraFechaAgua,
    estudioCuenta: Boolean(c.primeraFechaEstudio) && fecha >= c.primeraFechaEstudio,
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

const nivelDeTokens = (n, etiqueta, descripcion) => {
  const t = TOKENS.colors.heatmap[`level${n}`];
  return { fondo: t.bg, borde: t.border, texto: t.text, etiqueta, descripcion };
};

/**
 * Paleta de los 5 niveles (Spec 077, RF-4): sale de los tonos cálidos v3 «Grafito y salvia».
 */
export const PALETA_NIVELES_VASO = {
  0: nivelDeTokens(0, '0 de 4 áreas', 'Sin actividad'),
  1: nivelDeTokens(1, '1 de 4 áreas', 'Progreso inicial'),
  2: nivelDeTokens(2, '2 de 4 áreas', 'Medio día'),
  3: nivelDeTokens(3, '3 de 4 áreas', 'Casi completo'),
  4: nivelDeTokens(4, '4 de 4 áreas', 'Día completo'),
};
