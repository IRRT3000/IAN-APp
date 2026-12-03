/**
 * Gasto calórico adaptativo y meta propuesta (Spec 089). Lógica pura; fechas locales YYYY-MM-DD.
 * Gasto = media de kcal del tramo − cambio de peso × 7700 / días del tramo. El cambio de peso sale de la
 * pendiente por mínimos cuadrados de los pesos crudos (no arrastra el retraso de la media exponencial).
 */
import { esFechaValida } from './dateUtilsLocal';
import { diasEntre, sumarDias } from './tendenciaPeso';
import { seriePeso } from './evolucionPeso';
import { conNumero, plural } from './plural';
import {
  KCAL_POR_KG,
  aplicarPisoKcal,
  caloriasConObjetivo,
  detalleMetaNutricional,
  pesoReferencia,
  proteinaPrudente,
  repartoMacros,
  sinPesas,
} from './metaNutricional';
import { perfilCompleto } from './useMetaNutricionActiva';
import { OBJETIVOS_PERFIL_VALIDOS, PERFIL_USUARIO_BASE, SEXOS_PERFIL_VALIDOS } from '../services/storage';

export const DIAS_PESO = 28;
export const MIN_DIAS_TRAMO = 14;
export const MIN_PESOS = 4;
export const MIN_DIAS_COMIDA = 10;
export const PROPORCION_COMIDA = 0.7;
export const KCAL_DIA_COMPLETO = 800;
export const GASTO_MIN = 1000;
export const GASTO_MAX = 6000;
export const TOPE_CAMBIO = 300;
export const UMBRAL_PROPUESTA = 100;
const MAX_MACRO = 1000;

/** Pendiente (kg/día) por mínimos cuadrados, con x = días desde el primer punto. */
function pendiente(puntos) {
  const xs = puntos.map((p) => diasEntre(puntos[0].fecha, p.fecha));
  const ys = puntos.map((p) => p.pesoKg);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  let num = 0;
  let den = 0;
  xs.forEach((x, i) => {
    num += (x - mx) * (ys[i] - my);
    den += (x - mx) ** 2;
  });
  return den > 0 ? num / den : 0;
}

/**
 * @param {{ comidas: Array, registrosPeso: Array, hoy: string, metaKcal?: number }} datos
 * Spec 102: cuando falta algo, dice cuánto lleva la persona: `{ falta: 'peso', pesos, diasTramo }` o
 * `{ falta: 'comidas', diasComida, necesarios }` (necesarios = lo que de verdad pide la condición).
 * @returns {{ gasto, mediaKcal, diasComida, diasTramo, cambioKg }
 *   | { falta: 'peso', pesos: number, diasTramo: number }
 *   | { falta: 'comidas', diasComida: number, necesarios: number }
 *   | { falta: 'datos' }}
 */
export function estimarGasto({ comidas, registrosPeso, hoy, metaKcal = 0 }) {
  if (!esFechaValida(String(hoy ?? ''))) return { falta: 'peso', pesos: 0, diasTramo: 0 };
  const desde = sumarDias(hoy, -DIAS_PESO);
  // Spec 135 (D3): el peso de hoy también cuenta (las kcal siguen excluyendo el día del último pesaje).
  const pesos = seriePeso(registrosPeso, { dias: 0, hoy }).filter((p) => p.fecha >= desde);
  const tramoDe = (lista) => (lista.length > 0 ? diasEntre(lista[0].fecha, lista[lista.length - 1].fecha) : 0);
  if (pesos.length < MIN_PESOS) return { falta: 'peso', pesos: pesos.length, diasTramo: tramoDe(pesos) };
  const primero = pesos[0].fecha;
  const ultimo = pesos[pesos.length - 1].fecha;
  const diasTramo = diasEntre(primero, ultimo);
  if (diasTramo < MIN_DIAS_TRAMO) return { falta: 'peso', pesos: pesos.length, diasTramo };

  // Kcal del tramo: del primer pesaje (incluido) al último (excluido).
  const kcalPorDia = new Map();
  (Array.isArray(comidas) ? comidas : []).forEach((c) => {
    const f = c?.fecha;
    if (!esFechaValida(f) || f < primero || f >= ultimo) return;
    kcalPorDia.set(f, (kcalPorDia.get(f) || 0) + Math.max(0, Number(c?.calorias) || 0));
  });
  const minimo = Math.max(KCAL_DIA_COMPLETO, 0.5 * (Number(metaKcal) || 0));
  const completos = [...kcalPorDia.values()].filter((k) => k >= minimo);
  if (completos.length < MIN_DIAS_COMIDA || completos.length < PROPORCION_COMIDA * diasTramo) {
    return {
      falta: 'comidas',
      diasComida: completos.length,
      necesarios: Math.max(MIN_DIAS_COMIDA, Math.ceil(PROPORCION_COMIDA * diasTramo)),
    };
  }
  const mediaKcal = completos.reduce((a, b) => a + b, 0) / completos.length;
  const cambioKg = pendiente(pesos) * diasTramo;
  const gasto = Math.round((mediaKcal - (cambioKg * KCAL_POR_KG) / diasTramo) / 10) * 10;
  if (!Number.isFinite(gasto) || gasto < GASTO_MIN || gasto > GASTO_MAX) return { falta: 'datos' };
  return {
    gasto,
    mediaKcal: Math.round(mediaKcal),
    diasComida: completos.length,
    diasTramo,
    cambioKg: Math.round(cambioKg * 10) / 10,
  };
}

const acotar = (n, min, max) => Math.min(max, Math.max(min, n));

/**
 * Meta con el gasto medido. null sin perfil completo, en menores, sin estimación o si la diferencia con la meta
 * activa es menor de 100 kcal. `topado` (Spec 102) dice si el cambio quedó recortado por el tope de ±300 kcal (y el
 * piso no lo movió después); no forma parte de la meta que se guarda.
 */
export function metaPropuesta({ estimacion, perfil, metaActiva, fechaReferencia = new Date() }) {
  if (!estimacion?.gasto || !perfilCompleto(perfil)) return null;
  const detalle = detalleMetaNutricional(perfil, fechaReferencia);
  if (detalle.menor) return null;
  const actual = Number(metaActiva?.calorias) || 0;
  const sexo = SEXOS_PERFIL_VALIDOS.includes(perfil.sexo) ? perfil.sexo : PERFIL_USUARIO_BASE.sexo;
  const objetivo = OBJETIVOS_PERFIL_VALIDOS.includes(perfil.objetivo) ? perfil.objetivo : 'Mantenimiento';
  const base = { gasto: estimacion.gasto, basal: detalle.basal, sexo, menor: false };
  const sinTope = caloriasConObjetivo({ objetivo, ritmo: perfil.ritmoKgSemana, ...base });
  let kcal = actual > 0 ? acotar(sinTope, actual - TOPE_CAMBIO, actual + TOPE_CAMBIO) : sinTope;
  const conPiso = aplicarPisoKcal(kcal, base);
  const topado = actual > 0 && kcal !== sinTope && conPiso === kcal;
  kcal = acotar(Math.round(conPiso / 10) * 10, 800, 8000);
  if (actual > 0 && Math.abs(kcal - actual) < UMBRAL_PROPUESTA) return null;
  const peso = Number(perfil.pesoKgActual ?? perfil.pesoKgBase);
  // Spec 144: la revisión semanal usa la misma proteína prudente (60+ sedentario).
  const macros = repartoMacros({
    peso,
    // Spec 257 (CA-2): proteína y grasa mínima con el peso de referencia.
    pesoRef: pesoReferencia(perfil, fechaReferencia),
    objetivo,
    preferencia: perfil.preferenciaProteina,
    calorias: kcal,
    prudente: proteinaPrudente(perfil, fechaReferencia),
    // Spec 267 (CA-2): misma proteína sin pesas que la meta automática.
    sinPesas: sinPesas(perfil),
  });
  return {
    calorias: kcal,
    proteinas: Math.min(MAX_MACRO, macros.proteinas),
    carbohidratos: Math.min(MAX_MACRO, macros.carbohidratos),
    grasas: Math.min(MAX_MACRO, macros.grasas),
    topado,
  };
}

const coma1 = (n) => String(Math.abs(n)).replace('.', ',');

export const textoGasto = (e) => `Tu gasto real estimado: ${e.gasto} kcal al día`;

export const textoDetalleGasto = (e) => {
  const peso =
    e.cambioKg === 0
      ? 'tu peso de tendencia se mantuvo'
      : `tu peso de tendencia ${e.cambioKg < 0 ? 'bajó' : 'subió'} ${coma1(e.cambioKg)} kg`;
  return `En ${e.diasTramo} días comiste ${e.mediaKcal} kcal de media y ${peso}.`;
};

const entero = (n) => {
  // Spec 111: null o ausente es «sin dato», no 0 (INC-019).
  if (n === null || n === undefined || n === '') return null;
  const v = Number(n);
  return Number.isFinite(v) ? Math.max(0, Math.round(v)) : null;
};

/**
 * Qué falta para estimar el gasto. Acepta el objeto de `estimarGasto` (Spec 102: dice cuánto lleva y cuánto
 * falta) o, por compatibilidad, solo el texto de `falta` (frase general). Nunca muestra un número negativo.
 */
export const textoFalta = (entrada) => {
  const e = entrada && typeof entrada === 'object' ? entrada : { falta: entrada };
  if (e.falta === 'datos') {
    return 'Tus registros de esta temporada dan un gasto poco realista; revisa el peso y las comidas de las últimas semanas.';
  }
  if (e.falta === 'comidas') {
    const llevas = entero(e.diasComida);
    const necesarios = entero(e.necesarios);
    if (llevas === null || necesarios === null) {
      return `Para calcular tu gasto real, registra todo lo que comes la mayoría de los días (al menos ${MIN_DIAS_COMIDA} en 2 semanas).`;
    }
    return `Llevas ${llevas} de ${Math.max(necesarios, MIN_DIAS_COMIDA)} días con todo lo que comiste registrado (al menos ${KCAL_DIA_COMPLETO} kcal el día). Sigue registrando.`;
  }
  // Spec 111 (RF-3): la misma regla en todos los casos y, después, cuánto lleva.
  const pesos = entero(e.pesos);
  const dias = entero(e.diasTramo);
  // Spec 183: se cuentan días con peso (varios pesos de un día son uno) y los días entre el primero y el último;
  // antes decía «Llevas 2 pesos en 1 día» a quien anotó 3 pesos en 2 días.
  // Spec 206 (CA-3): la misma regla en palabras de todos los días (14 días = 2 semanas).
  const base = `Anota tu peso al menos ${MIN_PESOS} días, repartidos en ${MIN_DIAS_TRAMO / 7} semanas o más.`;
  if (pesos === null) return base;
  const llevas =
    pesos >= 2 && dias !== null
      ? `Llevas ${conNumero(pesos, 'día', 'días')} con peso, con ${conNumero(dias, 'día', 'días')} entre el primero y el último.`
      : `Llevas ${conNumero(pesos, 'día', 'días')} con peso.`;
  if (pesos >= MIN_PESOS && dias !== null && dias < MIN_DIAS_TRAMO) {
    const faltan = MIN_DIAS_TRAMO - dias;
    return `${base} ${llevas} Te ${plural(faltan, 'falta', 'faltan')} ${conNumero(faltan, 'día', 'días')}.`;
  }
  return `${base} ${llevas}`;
};

/**
 * Por qué se propone la cifra (Spec 102): 2 o 3 frases. Sin meta actual (0 o ausente) no hay «sube/baja»: solo la
 * nota del gasto estimado. La del tope sale cuando `metaPropuesta` marcó la propuesta como `topado`.
 */
export const textoMotivoPropuesta = ({ propuesta, metaActual } = {}) => {
  const nota = 'El peso sube y baja con el agua; la cifra se afina cada semana.';
  const kcal = Number(propuesta?.calorias);
  const actual = Number(metaActual);
  if (!Number.isFinite(kcal) || !(actual > 0)) return [nota];
  const frases = [
    kcal > actual
      ? 'Tu gasto real es mayor de lo que calculaba la fórmula, así que puedes comer más y seguir con tu objetivo.'
      : 'Tu gasto real es menor de lo que calculaba la fórmula; con la meta actual irías más lento de lo que buscas.',
    nota,
  ];
  if (propuesta?.topado === true) frases.push(`El cambio se limita a ${TOPE_CAMBIO} kcal por semana.`);
  return frases;
};
