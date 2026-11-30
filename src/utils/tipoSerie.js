/**
 * Tipos de serie, RPE y peso corporal asistido (Spec 121). Lógica pura, sin storage ni componentes.
 * Una serie guardada puede llevar tres campos opcionales:
 * - `tipo`: 'calentamiento' | 'dropset' | 'fallo'. Si falta, la serie es normal (nunca se escribe 'normal').
 * - `rpe`: de 6 a 10 en pasos de 0,5.
 * - `asistida: true`: solo en peso corporal; el peso es la ayuda de la máquina que se resta.
 * - `segundos: true` (Spec 126): la serie se mide en segundos (planchas del plan); `repeticiones` guarda los segundos.
 * Lo guardado antes no se reescribe: una serie sin esos campos es normal. Un valor no válido se quita.
 */
import { formatearDecimal, formatearPesoSerie } from './formatoNumero';
import { conNumero } from './plural';

export const TIPOS_SERIE = Object.freeze(['calentamiento', 'dropset', 'fallo']);

/** Nombre visible de cada tipo (el normal no se guarda). */
export const ETIQUETAS_TIPO = Object.freeze({
  normal: 'Normal',
  calentamiento: 'Calentamiento',
  dropset: 'Dropset',
  fallo: 'Al fallo',
});

/** Nota corta bajo cada opción de la hoja. */
export const NOTAS_TIPO = Object.freeze({
  normal: 'Una serie de trabajo',
  calentamiento: 'No cuenta para tus récords',
  dropset: 'Bajas el peso sin descansar',
  fallo: 'Hasta no poder más',
});

/** Letra del círculo de la serie en lugar del número. */
export const LETRA_TIPO = Object.freeze({ calentamiento: 'C', dropset: 'D', fallo: 'F' });

/** Tipo en minúsculas para las etiquetas accesibles y el CSV. */
const NOMBRE_TIPO = Object.freeze({ calentamiento: 'calentamiento', dropset: 'dropset', fallo: 'al fallo' });

export const RPE_MIN = 6;
export const RPE_MAX = 10;
export const RPE_VALORES = Object.freeze(
  Array.from({ length: (RPE_MAX - RPE_MIN) * 2 + 1 }, (_, i) => RPE_MIN + i / 2)
);

/** Signo menos tipográfico (U+2212) del peso asistido. */
export const SIGNO_MENOS = '−';

export const esTipoValido = (t) => TIPOS_SERIE.includes(t);

/** Número finito, múltiplo de 0,5 y entre 6 y 10. Un texto («8») no vale. */
export const esRpeValido = (n) =>
  typeof n === 'number' && Number.isFinite(n) && Number.isInteger(n * 2) && n >= RPE_MIN && n <= RPE_MAX;

/** Los opcionales válidos de una serie (objeto nuevo, solo con las claves que valen). */
export function opcionalesValidos(s, { corporal = false } = {}) {
  if (!s || typeof s !== 'object') return {};
  return {
    ...(esTipoValido(s.tipo) ? { tipo: s.tipo } : {}),
    ...(esRpeValido(s.rpe) ? { rpe: s.rpe } : {}),
    ...(corporal && s.asistida === true ? { asistida: true } : {}),
    ...(s.segundos === true ? { segundos: true } : {}),
  };
}

/**
 * Copia de la serie sin los opcionales no válidos. No toca `peso`, `repeticiones` ni ninguna otra clave:
 * una serie antigua sale idéntica (lo usan la carga del historial y del borrador).
 */
export function quitarOpcionalesInvalidos(s, { corporal = false } = {}) {
  // Como el `{ ...s }` de antes: una entrada que no es objeto (null, un número) queda como `{}`.
  if (!s || typeof s !== 'object') return {};
  const copia = { ...s };
  if ('tipo' in copia && !esTipoValido(copia.tipo)) delete copia.tipo;
  if ('rpe' in copia && !esRpeValido(copia.rpe)) delete copia.rpe;
  if ('asistida' in copia && !(corporal && copia.asistida === true)) delete copia.asistida;
  if ('segundos' in copia && copia.segundos !== true) delete copia.segundos;
  return copia;
}

/**
 * Serie lista para guardar: `{ serie, peso, repeticiones }` como números (Spec 031) más los opcionales válidos.
 * `idx` da el número si falta.
 */
export function sanearCamposSerie(s, idx = 0, { corporal = false } = {}) {
  return {
    serie: Number(s?.serie) || idx + 1,
    peso: Math.max(0, parseFloat(s?.peso) || 0),
    repeticiones: Math.max(0, parseInt(s?.repeticiones, 10) || 0),
    ...opcionalesValidos(s, { corporal }),
  };
}

/** El calentamiento no cuenta para volumen, máximos, 1RM, récords, objetivo ni estancamiento. */
export const cuentaParaRecords = (s) => s?.tipo !== 'calentamiento';

const numero = (v) => {
  const n = typeof v === 'number' ? v : Number(String(v ?? '').replace(',', '.').trim());
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/** Serie medida en segundos (Spec 126). Sin el campo, la serie es de repeticiones. */
export const esSerieSegundos = (s) => s?.segundos === true;

/**
 * Peso que cuenta en volumen y máximos: una serie asistida cuenta 0 kg, y una en segundos también
 * (Spec 126: no suma volumen, 1RM ni récords de peso).
 */
export const pesoEfectivo = (s) => (s?.asistida === true || esSerieSegundos(s) ? 0 : numero(s?.peso));

/**
 * Peso para mostrar. Fuera del peso corporal, «60 kg». En peso corporal (Spec 142: «Mi peso» en vez de «PC»): «Mi peso»
 * (vacío o 0), «Mi peso + 10 kg» (lastre) o «Mi peso − 20 kg» (asistida).
 */
export function textoPesoSerie(s, { corporal = false } = {}) {
  const peso = numero(s?.peso);
  if (!corporal) return `${formatearPesoSerie(peso)} kg`;
  if (peso <= 0) return 'Mi peso';
  return `Mi peso ${s?.asistida === true ? SIGNO_MENOS : '+'} ${formatearPesoSerie(peso)} kg`;
}

/**
 * Texto de una serie (Spec 126). En segundos: «40 s» (`leido`: «40 segundos»). Si no: «60 kg × 8» o «Mi peso × 8» (Spec 142)
 * (`leido`: «60 kg por 8»). Devuelve `{ texto, leido }`.
 */
export function textoSerie(s, { corporal = false } = {}) {
  const valor = Math.max(0, parseInt(s?.repeticiones, 10) || 0);
  if (esSerieSegundos(s)) {
    return { texto: `${valor}\u00A0s`, leido: conNumero(valor, 'segundo', 'segundos') };
  }
  const peso = textoPesoSerie(s, { corporal });
  return { texto: `${peso} × ${valor}`, leido: `${peso} por ${valor}` };
}

/** «@ 8» o «@ 7,5»; '' sin RPE válido. */
export const textoRpe = (s) => (esRpeValido(s?.rpe) ? `@ ${formatearDecimal(s.rpe, { decimales: 1 })}` : '');

/** «calentamiento», «dropset» o «al fallo»; '' si es normal. */
export const nombreTipo = (s) => (esTipoValido(s?.tipo) ? NOMBRE_TIPO[s.tipo] : '');

/**
 * Nombre accesible del círculo de la serie. Nunca dice «hecha» por su cuenta del estado: eso lo anuncia
 * `aria-checked`. Fuera de edición es el nombre de la casilla de la Spec 120 («Serie 2 hecha»), con el tipo
 * detrás («Serie 2 hecha, calentamiento»). En edición, donde el círculo es texto: «Serie 2» o «Serie 2, calentamiento».
 */
export function etiquetaCirculoSerie(s, { numero: n, edicion = false } = {}) {
  const num = n ?? s?.serie;
  const base = edicion ? `Serie ${num}` : `Serie ${num} hecha`;
  const tipo = nombreTipo(s);
  return tipo ? `${base}, ${tipo}` : base;
}

/** « (calentamiento)», « (asistida)» o « (al fallo, asistida)» para el detalle del CSV; '' si no hay nada. */
export function sufijoDetalleSerie(s, { corporal = false } = {}) {
  const partes = [nombreTipo(s), corporal && s?.asistida === true ? 'asistida' : ''].filter(Boolean);
  return partes.length > 0 ? ` (${partes.join(', ')})` : '';
}
