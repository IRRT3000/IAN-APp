/**
 * Gráfica de progreso por ejercicio (Spec 124): puntos por rango, agrupación, escala del eje y textos.
 * Lógica pura con fechas locales `YYYY-MM-DD` (nunca `toISOString` ni `new Date("YYYY-MM-DD")`).
 * El historial llega de `historialEjercicio` (Spec 030), que ya cuenta solo las series de cálculo
 * (`seriesDeRegistro`, Spec 121: sin calentamientos y la asistida a 0 kg).
 */
import { diasEntre } from './tendenciaPeso';
import { inicioSemana } from './estadisticasEstudio';
import { etiquetaFechaConAnioSiOtro } from './etiquetasFecha';
import { formatearDecimal, formatearPesoSerie } from './formatoNumero';
import { formatearKg } from './progresoEjercicio';

export const RANGOS_EJERCICIO = Object.freeze([
  { clave: 'ultimas', titulo: '12 sesiones', nombre: '12 sesiones', sesiones: 12 },
  { clave: '3m', titulo: '3 meses', nombre: '3 meses', dias: 90, frase: 'en los últimos 3 meses' },
  { clave: '1a', titulo: '1 año', nombre: '1 año', dias: 365, frase: 'en el último año' },
  { clave: 'todo', titulo: 'Todo', nombre: 'Todo el historial', dias: 0, frase: 'en todo el historial' },
]);

export const RANGO_POR_DEFECTO = 'ultimas';
/** RF-2 (B1): como mucho 60 puntos, siempre. */
export const MAX_PUNTOS_GRAFICA = 60;
export const METRICAS_GRAFICA = Object.freeze(['mejor1RM', 'pesoMaximo', 'volumen']);

/** Nombre de la métrica en los textos que se leen («1RM 93,5 kilos»). */
export const NOMBRE_METRICA_PUNTO = Object.freeze({
  mejor1RM: '1RM',
  pesoMaximo: 'Peso máximo',
  volumen: 'Volumen',
  maxReps: 'Repeticiones',
  maxSegundos: 'Tiempo',
});

/** Spec 260 (CA-5): unidad de cada métrica, corta («kg») y leída («kilos»). Las de peso, en kg. */
export const unidadMetrica = (metrica) =>
  metrica === 'maxReps'
    ? { corta: 'reps', leida: 'repeticiones' }
    : metrica === 'maxSegundos'
      ? { corta: 's', leida: 'segundos' }
      : { corta: 'kg', leida: 'kilos' };

/** El 1RM va con 1 decimal; peso y volumen con 2 (Spec 106). */
export const formatearMetrica = (metrica) => (metrica === 'mejor1RM' ? formatearKg : formatearPesoSerie);

const valorDe = (dia, metrica) => {
  const v = Number(dia?.[metrica]);
  return Number.isFinite(v) && v > 0 ? v : 0;
};

/** Mejor punto de una lista: mayor valor; si empatan, el más antiguo (como `recordsEjercicio`). */
const mejorPunto = (lista) =>
  lista.reduce((mejor, p) => (!mejor || p.valor > mejor.valor || (p.valor === mejor.valor && p.fecha < mejor.fecha) ? p : mejor), null);

/** Agrupa por la clave dada y deja la mejor sesión de cada grupo, en orden de fecha. */
function agruparPor(puntos, claveDe) {
  const grupos = new Map();
  puntos.forEach((p) => {
    const k = claveDe(p.fecha);
    grupos.set(k, [...(grupos.get(k) ?? []), p]);
  });
  return [...grupos.values()].map(mejorPunto).sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0));
}

/** Índice del mes desde el año 0 (para agrupar de N en N meses). */
const indiceMes = (fecha) => Number(fecha.slice(0, 4)) * 12 + Number(fecha.slice(5, 7)) - 1;

/**
 * Puntos de la gráfica (RF-2, B1).
 * - `rango`: 'ultimas' (las 12 últimas sesiones con dato), '3m' (90 días), '1a' (365) o 'todo'.
 * - Quita las sesiones con valor 0 en la métrica.
 * - Con más de 60, agrupa por semana (lunes); si siguen siendo más de 60, por mes. En cada grupo queda la mejor
 *   sesión con su fecha real, y el récord del periodo siempre está (si en su grupo no ganó, lo sustituye).
 * - Con más de 60 meses (más de 5 años), agrupa de N en N meses para no pasar de 60 (`meses` = N).
 * @returns {Array<{ fecha: string, valor: number, esRecord: boolean, agrupado: null|'semana'|'mes', meses?: number }>}
 */
export function puntosGrafica(historial, { rango = RANGO_POR_DEFECTO, metrica = 'mejor1RM', hoy } = {}) {
  const datos = (Array.isArray(historial) ? historial : [])
    .filter((d) => typeof d?.fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.fecha))
    .map((d) => ({ fecha: d.fecha, valor: valorDe(d, metrica) }))
    .filter((p) => p.valor > 0)
    .sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0));
  const def = RANGOS_EJERCICIO.find((r) => r.clave === rango) ?? RANGOS_EJERCICIO[0];
  let enRango = datos;
  if (def.sesiones) enRango = datos.slice(-def.sesiones);
  else if (def.dias > 0 && typeof hoy === 'string') enRango = datos.filter((p) => diasEntre(p.fecha, hoy) < def.dias);
  if (enRango.length === 0) return [];

  const record = mejorPunto(enRango);
  let puntos = enRango;
  let agrupado = null;
  let meses = 1;
  if (puntos.length > MAX_PUNTOS_GRAFICA) {
    puntos = agruparPor(enRango, inicioSemana);
    agrupado = 'semana';
  }
  if (puntos.length > MAX_PUNTOS_GRAFICA) {
    const mesesTotales = indiceMes(enRango[enRango.length - 1].fecha) - indiceMes(enRango[0].fecha) + 1;
    meses = Math.max(1, Math.ceil(mesesTotales / MAX_PUNTOS_GRAFICA));
    const base = indiceMes(enRango[0].fecha);
    puntos = agruparPor(enRango, (f) => Math.floor((indiceMes(f) - base) / meses));
    agrupado = 'mes';
  }
  // El récord siempre está: si en su grupo ganó otro (no pasa con «mayor valor», pero se asegura), lo sustituye.
  if (!puntos.includes(record)) {
    const claveGrupo =
      agrupado === 'semana'
        ? inicioSemana
        : (f) => Math.floor((indiceMes(f) - indiceMes(enRango[0].fecha)) / meses);
    const k = claveGrupo(record.fecha);
    puntos = puntos.map((p) => (claveGrupo(p.fecha) === k ? record : p));
  }
  return puntos.map((p) => ({
    fecha: p.fecha,
    valor: p.valor,
    esRecord: p === record,
    agrupado,
    ...(agrupado === 'mes' && meses > 1 ? { meses } : null),
  }));
}

/** Texto bajo la gráfica cuando se agrupa: «Mejor sesión de cada semana» o «… de cada mes». */
export function textoAgrupado(puntos) {
  const p = Array.isArray(puntos) ? puntos[0] : null;
  if (!p?.agrupado) return '';
  if (p.agrupado === 'semana') return 'Mejor sesión de cada semana';
  return p.meses > 1 ? `Mejor sesión de cada ${p.meses} meses` : 'Mejor sesión de cada mes';
}

// Spec 173 (CA-1): con 3 y 4, datos de 40 a 113 van de 40 a 120 (antes de 0 a 200, la línea quedaba aplastada).
const PASOS_BASE = [1, 2, 2.5, 3, 4, 5];
const limpiar = (n) => Math.round(n * 1e6) / 1e6;

/** Pasos «bonitos» {1, 2, 2,5, 3, 4, 5} × 10ⁿ en orden creciente, desde 0,01 hasta 10⁹. */
const pasosBonitos = (() => {
  const lista = [];
  for (let e = -2; e <= 9; e += 1) PASOS_BASE.forEach((b) => lista.push(limpiar(b * 10 ** e)));
  return lista;
})();

/**
 * Escala del eje Y con 3 marcas (RF-1, B2).
 * - Paso: el menor de {1, 2, 2,5, 3, 4, 5} × 10ⁿ con el que `min`, `min + paso` y `min + 2·paso` (con
 *   `min = floor(vmin / paso) · paso`) cubren el máximo y `2·paso ≥ rangoMinimo`.
 * - Un solo valor (o todos iguales): la marca central es el múltiplo del paso más cercano y las otras dos quedan
 *   a un paso; nunca por debajo de 0.
 * - `rangoMinimo`: 10 para el 1RM y el peso máximo (medio kilo no parece un salto), 0 para el volumen.
 * @returns {{ min: number, max: number, marcas: number[] }}
 */
export function escalaEje(valores, { rangoMinimo = 10 } = {}) {
  const lista = (Array.isArray(valores) ? valores : []).map(Number).filter((v) => Number.isFinite(v) && v >= 0);
  const minimoRango = Number.isFinite(Number(rangoMinimo)) && rangoMinimo > 0 ? Number(rangoMinimo) : 0;
  const armar = (min, paso) => {
    const marcas = [min, limpiar(min + paso), limpiar(min + 2 * paso)];
    return { min, max: marcas[2], marcas };
  };
  if (lista.length === 0) {
    const paso = pasosBonitos.find((p) => 2 * p >= Math.max(minimoRango, 2)) ?? 1;
    return armar(0, paso);
  }
  const vmin = Math.min(...lista);
  const vmax = Math.max(...lista);
  if (vmin === vmax) {
    // Sin rango mínimo, el paso es ~10 % del valor (y al menos 1).
    const objetivo = minimoRango > 0 ? minimoRango / 2 : Math.max(1, vmax * 0.1);
    const paso = pasosBonitos.find((p) => p >= objetivo) ?? pasosBonitos[pasosBonitos.length - 1];
    const centro = limpiar(Math.round(vmax / paso) * paso);
    const min = Math.max(0, limpiar(centro - paso));
    // Si el centro quedó en 0, el valor sigue dentro: [0, paso, 2·paso] con paso ≥ objetivo.
    return armar(min, paso);
  }
  const paso =
    pasosBonitos.find((p) => {
      if (2 * p < minimoRango) return false;
      const min = limpiar(Math.floor(limpiar(vmin / p)) * p);
      return limpiar(min + 2 * p) >= vmax;
    }) ?? pasosBonitos[pasosBonitos.length - 1];
  return armar(limpiar(Math.floor(limpiar(vmin / paso)) * paso), paso);
}

/** Texto de una marca del eje («80», «92,5», «12 000»). */
export const textoMarca = (n) => formatearDecimal(n, { decimales: 2 });

/** Fecha de un punto en los textos leídos: «12 de noviembre» (con el año si no es el de hoy). */
export const fechaPunto = (fecha, hoy) => etiquetaFechaConAnioSiOtro(fecha, hoy, { conDiaSemana: false });

/**
 * Lo que se anuncia al recorrer un punto (RF-4): «12 de noviembre: 1RM 93,5 kilos. Récord».
 * @param {{ fecha: string, valor: number, esRecord?: boolean }} punto
 */
export function textoPunto(punto, metrica, { hoy } = {}) {
  if (!punto) return '';
  const valor = formatearMetrica(metrica)(punto.valor);
  const base = `${fechaPunto(punto.fecha, hoy)}: ${NOMBRE_METRICA_PUNTO[metrica] ?? ''} ${valor} ${unidadMetrica(metrica).leida}`;
  return punto.esRecord ? `${base}. Récord` : base;
}

/** Nombre de la zona táctil de un punto (CA-3): «Abrir sesión del 12 de noviembre». */
export const etiquetaAbrirSesion = (fecha, hoy) => `Abrir sesión del ${fechaPunto(fecha, hoy)}`;
