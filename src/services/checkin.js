/**
 * Check-in diario de ánimo y sueño (Spec 088). `{ 'AAAA-MM-DD': { animo?: 1–5, suenoHoras?: 0,5–14 } }`.
 * Viaja en el respaldo con validador estricto y saneado (como el agua).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { esFechaValida } from '../utils/dateUtilsLocal';
import { avisarCambioHabitos } from '../utils/avisoHabitos';

export const STORAGE_KEY_CHECKIN = '@fitness_tracker_checkin_v1';
export const ANIMO_MIN = 1;
export const ANIMO_MAX = 5;
export const SUENO_MIN = 0.5;
export const SUENO_MAX = 14;

const esAnimo = (v) => Number.isInteger(v) && v >= ANIMO_MIN && v <= ANIMO_MAX;
const esSueno = (v) =>
  typeof v === 'number' && Number.isFinite(v) && v >= SUENO_MIN && v <= SUENO_MAX && Number.isInteger(v * 2);

/** ¿Entrada válida? Fecha local y un objeto con `animo` y/o `suenoHoras`, sin otras claves. */
export const esEntradaCheckinValida = (fecha, valor) => {
  if (typeof fecha !== 'string' || fecha === '__proto__' || !esFechaValida(fecha)) return false;
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return false;
  const claves = Object.keys(valor);
  if (claves.length === 0 || claves.some((c) => c !== 'animo' && c !== 'suenoHoras')) return false;
  if ('animo' in valor && !esAnimo(valor.animo)) return false;
  if ('suenoHoras' in valor && !esSueno(valor.suenoHoras)) return false;
  return true;
};

/** ¿La entrada de un día tiene ánimo o sueño? (Spec 090) */
export const hayCheckinRegistrado = (c) =>
  Boolean(c) && typeof c === 'object' && (Number.isInteger(c.animo) || Number(c.suenoHoras) > 0);

/** Validador estricto del mapa entero (respaldo). */
export const esMapaCheckinValido = (v) =>
  v !== null &&
  typeof v === 'object' &&
  !Array.isArray(v) &&
  Object.entries(v).every(([fecha, valor]) => esEntradaCheckinValida(fecha, valor));

/** Lee y descarta las entradas inválidas; un fallo de lectura se propaga. */
const leer = async () => {
  const crudo = await AsyncStorage.getItem(STORAGE_KEY_CHECKIN);
  if (!crudo) return {};
  let datos;
  try {
    datos = JSON.parse(crudo);
  } catch {
    return {};
  }
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) return {};
  return Object.fromEntries(Object.entries(datos).filter(([f, v]) => esEntradaCheckinValida(f, v)));
};

/** Mapa de check-ins; `{}` si falla. */
export const cargarCheckins = async () => {
  try {
    return await leer();
  } catch {
    return {};
  }
};

let cola = Promise.resolve();

/**
 * Mezcla `cambios` en el día (serializado: dos toques seguidos no se pisan). Si la lectura falla no escribe
 * (guardar sobre `{}` borraría los demás días). Devuelve el mapa nuevo.
 */
export const guardarCheckin = (fecha, cambios) => {
  const tarea = cola.then(async () => {
    if (typeof fecha !== 'string' || fecha === '__proto__' || !esFechaValida(fecha)) {
      throw new Error('Fecha no válida para el check-in');
    }
    const actuales = await leer();
    const entrada = { ...(actuales[fecha] || {}), ...cambios };
    if (!esEntradaCheckinValida(fecha, entrada)) throw new Error('Check-in no válido');
    const nuevo = { ...actuales, [fecha]: entrada };
    await AsyncStorage.setItem(STORAGE_KEY_CHECKIN, JSON.stringify(nuevo));
    return nuevo;
  });
  cola = tarea.catch(() => {});
  // Spec 090: el mapa y los recordatorios se recalculan. Aparte de `tarea`: un fallo del aviso no cambia el guardado.
  tarea.then(() => avisarCambioHabitos()).catch(() => {});
  return tarea;
};
