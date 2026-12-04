/**
 * Peso de tendencia, ritmo semanal y fecha estimada de meta (Spec 081).
 * Lógica pura: fechas locales YYYY-MM-DD; nunca se convierten a UTC (CLAUDE.md).
 */
import { esFechaValida, NOMBRES_MESES, obtenerFechaLocal } from './dateUtilsLocal';

export const ALFA_TENDENCIA = 0.1;
export const UMBRAL_META_KG = 0.3;
export const RITMO_MINIMO = 0.05;
export const SEMANAS_MAXIMAS = 104;
export const DIAS_MINIMOS_RITMO = 7;
export const DIAS_OBJETIVO_RITMO = 14;
export const DIAS_DATO_VIEJO = 21;
/** Spec 105 (D4): cuánto puede mover un peso la tendencia por cada día desde el anterior (hasta 7 días). */
export const SALTO_MAX_TENDENCIA_KG = 1.5;
/** Spec 105 (D4): días mínimos entre el primer y el último peso para estimar la fecha de la meta. */
export const DIAS_MINIMOS_FECHA_META = 14;

const redondear1 = (n) => Math.round(n * 10) / 10;
const redondear2 = (n) => Math.round(n * 100) / 100;

const aFechaLocal = (fecha) => {
  const [a, m, d] = String(fecha).split('-').map(Number);
  return new Date(a, m - 1, d);
};

/** Días enteros de `a` a `b` (b − a), contados en fechas locales. */
export function diasEntre(a, b) {
  return Math.round((aFechaLocal(b) - aFechaLocal(a)) / 86400000);
}

/** `fecha` + `dias` días, en fecha local. */
export function sumarDias(fecha, dias) {
  const base = aFechaLocal(fecha);
  return obtenerFechaLocal(new Date(base.getFullYear(), base.getMonth(), base.getDate() + dias));
}

/**
 * Media móvil exponencial sobre la serie diaria de `seriePeso` (ascendente). Con `g` días entre registros,
 * α_g = 1 − (1 − α)^g. `tendenciaExacta` va sin redondear (para calcular); `tendenciaKg`, a 1 decimal.
 *
 * Spec 105 (D4): el peso que entra en la media se acota a ±1,5 kg × min(g, 7) de la tendencia previa.
 * Un día hinchado (o un dato mal tecleado) no cambia la tendencia ni la fecha de la meta; quien se pesa
 * cada 2–3 semanas conserva su ritmo real (10,5 kg de margen). `pesoKg` del punto sigue siendo el real.
 */
export function serieTendencia(puntos) {
  if (!Array.isArray(puntos)) return [];
  let previa = null;
  let fechaPrevia = null;
  return puntos.map(({ fecha, pesoKg }) => {
    let exacta;
    if (previa === null) {
      exacta = pesoKg;
    } else {
      const g = Math.max(1, diasEntre(fechaPrevia, fecha));
      const alfa = 1 - (1 - ALFA_TENDENCIA) ** g;
      const tope = SALTO_MAX_TENDENCIA_KG * Math.min(g, 7);
      const salto = Math.min(tope, Math.max(-tope, pesoKg - previa));
      exacta = previa + alfa * salto;
    }
    previa = exacta;
    fechaPrevia = fecha;
    return { fecha, pesoKg, tendenciaExacta: exacta, tendenciaKg: redondear1(exacta) };
  });
}

// Spec 307: punto de comparación del ritmo (compartido con `diasDelRitmo`).
function candidatoRitmo(serie) {
  if (!Array.isArray(serie) || serie.length < 3) return null;
  const ultimo = serie[serie.length - 1];
  let elegido = null;
  let mejor = Infinity;
  for (let i = 0; i < serie.length - 1; i += 1) {
    const p = serie[i];
    const d = diasEntre(p.fecha, ultimo.fecha);
    if (d < DIAS_MINIMOS_RITMO) continue;
    const distancia = Math.abs(d - DIAS_OBJETIVO_RITMO);
    // Recorre de antiguo a nuevo: con `<` estricto, en empate se queda el más antiguo.
    if (distancia < mejor) {
      mejor = distancia;
      elegido = { p, d };
    }
  }
  return elegido ? { ...elegido, ultimo } : null;
}

/**
 * Kg por semana (2 decimales) entre el último punto y el candidato con ≥ 7 días de separación más cercano a
 * 14 días (en empate, el más antiguo). null con menos de 3 puntos o sin candidato.
 */
export function ritmoSemanal(serie) {
  const elegido = candidatoRitmo(serie);
  if (!elegido) return null;
  const ritmo = (elegido.ultimo.tendenciaExacta - elegido.p.tendenciaExacta) / (elegido.d / 7);
  const r = redondear2(ritmo);
  return r === 0 ? 0 : r; // evita -0
}

/** Spec 307 (CA-6d): días que abarca el ritmo de `ritmoSemanal` (para nombrar el periodo), o null. */
export function diasDelRitmo(serie) {
  return candidatoRitmo(serie)?.d ?? null;
}

/**
 * Estado de la meta de peso. `desde` es la fecha del último registro (la proyección parte de ahí) y `hoy`
 * acota la fecha resultante para que nunca caiga en el pasado.
 */
export function estimarFechaMeta({ tendenciaKg, ritmoKgSemana, pesoObjetivoKg, desde, hoy }) {
  const t = Number(tendenciaKg);
  const meta = Number(pesoObjetivoKg);
  if (
    tendenciaKg === null ||
    tendenciaKg === undefined ||
    pesoObjetivoKg === null ||
    pesoObjetivoKg === undefined ||
    !Number.isFinite(t) ||
    !Number.isFinite(meta) ||
    !esFechaValida(String(desde ?? '')) ||
    !esFechaValida(String(hoy ?? ''))
  ) {
    return null;
  }
  const distancia = meta - t;
  if (Math.abs(distancia) <= UMBRAL_META_KG) return { estado: 'alcanzada' };
  if (ritmoKgSemana === null || ritmoKgSemana === undefined || !Number.isFinite(Number(ritmoKgSemana))) return null;
  const ritmo = Number(ritmoKgSemana);
  if (Math.abs(ritmo) < RITMO_MINIMO) return { estado: 'estable' };
  if (Math.sign(ritmo) !== Math.sign(distancia)) return { estado: 'sentidoContrario' };
  // Redondeo a 6 decimales antes de comparar y de `ceil`: 10,4 / 0,1 da 104,00000000000001.
  const semanas = Math.round((Math.abs(distancia) / Math.abs(ritmo)) * 1e6) / 1e6;
  if (semanas > SEMANAS_MAXIMAS) return { estado: 'lejos' };
  const dias = Math.ceil(Math.round(semanas * 7 * 1e6) / 1e6);
  const fecha = sumarDias(desde, dias);
  return { estado: 'fecha', fecha: fecha < hoy ? hoy : fecha };
}

/** «0,45» con coma, sin «−0». */
export function formatearRitmo(valor) {
  const n = redondear2(Math.abs(Number(valor) || 0));
  return String(n).replace('.', ',');
}

/** «14 mar 2027». */
export function fechaCortaConAnio(fecha) {
  const [a, m, d] = String(fecha).split('-').map(Number);
  return `${d} ${String(NOMBRES_MESES[m - 1] || '').toLowerCase()} ${a}`;
}
