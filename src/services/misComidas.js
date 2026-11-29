/**
 * Mis comidas (Spec 122, RF-4): platos propios guardados para añadirlos en dos toques.
 * `@fitness_tracker_mis_comidas_v1` guarda como mucho 50, de la más nueva a la más antigua, sin foto.
 * Las escrituras van en la cola por clave de `storage.js` (`encolarClave`, M8) y crean listas nuevas; un fallo de
 * escritura se lanza (INC-014). Si la lectura falla, no se escribe (se perderían las demás).
 * Viaja en el respaldo (las entradas no válidas se omiten al restaurar) y «Borrar todo» la borra por prefijo.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { encolarClave } from './storage';
import { normalizarBusqueda } from '../utils/buscarPlatos';

export const STORAGE_KEY_MIS_COMIDAS = '@fitness_tracker_mis_comidas_v1';
export const MAX_MIS_COMIDAS = 50;
export const MAX_NOMBRE_MI_COMIDA = 80;
export const AVISO_TOPE_MIS_COMIDAS = `Ya tienes ${MAX_MIS_COMIDAS}. Quita alguna para guardar otra.`;

export class ErrorTopeMisComidas extends Error {
  constructor() {
    super(AVISO_TOPE_MIS_COMIDAS);
    this.name = 'ErrorTopeMisComidas';
  }
}

const enRango = (v, min, max) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

/** Entrada válida: id, nombre de 1 a 80, kcal 0–10 000 y macros 0–1000. */
export const esMiComidaValida = (c) => {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return false;
  if (typeof c.id !== 'string' || !c.id || c.id.length > 80) return false;
  if (typeof c.nombre !== 'string') return false;
  const largo = Array.from(c.nombre.trim()).length;
  if (largo < 1 || largo > MAX_NOMBRE_MI_COMIDA) return false;
  if (!enRango(c.kcal, 0, 10000)) return false;
  if (!['proteinas', 'carbohidratos', 'grasas'].every((k) => enRango(c[k], 0, 1000))) return false;
  if (c.creadoEn !== undefined && !enRango(c.creadoEn, 0, Number.MAX_SAFE_INTEGER)) return false;
  return true;
};

const copiar = (c) => ({
  id: c.id,
  nombre: c.nombre,
  kcal: c.kcal,
  proteinas: c.proteinas,
  carbohidratos: c.carbohidratos,
  grasas: c.grasas,
  ...(c.creadoEn !== undefined ? { creadoEn: c.creadoEn } : {}),
});

const nuevoId = () => `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

/**
 * Lee y descarta las entradas no válidas. Un fallo de lectura, un JSON roto o algo que no es una lista se lanzan:
 * así una escritura nunca pisa en silencio una clave dañada (`cargarMisComidas` sí es tolerante).
 */
const leer = async () => {
  const crudo = await AsyncStorage.getItem(STORAGE_KEY_MIS_COMIDAS);
  if (!crudo) return [];
  const datos = JSON.parse(crudo);
  if (!Array.isArray(datos)) throw new Error('Mis comidas está dañada.');
  return datos.filter(esMiComidaValida).map(copiar);
};

const escribir = async (lista) => {
  await AsyncStorage.setItem(STORAGE_KEY_MIS_COMIDAS, JSON.stringify(lista));
  return lista.map(copiar);
};

/** Tolerante: ante cualquier fallo devuelve []. */
export const cargarMisComidas = async () => {
  try {
    return await leer();
  } catch {
    return [];
  }
};

const redondear1 = (n) => Math.round((Number(n) || 0) * 10) / 10;
const acotar = (n, max) => Math.min(max, Math.max(0, n));

/** Valores de una comida del día (o de un formulario) listos para guardar. */
const aMiComida = (comida) => {
  const nombre = Array.from(String(comida?.nombre ?? '').trim()).slice(0, MAX_NOMBRE_MI_COMIDA).join('');
  if (!nombre) throw new Error('La comida necesita un nombre.');
  return {
    nombre,
    kcal: acotar(Math.round(Number(comida?.calorias ?? comida?.kcal) || 0), 10000),
    proteinas: acotar(redondear1(comida?.proteinas ?? comida?.macros?.proteinas), 1000),
    carbohidratos: acotar(redondear1(comida?.carbohidratos ?? comida?.macros?.carbohidratos), 1000),
    grasas: acotar(redondear1(comida?.grasas ?? comida?.macros?.grasas), 1000),
  };
};

/**
 * Guarda una comida. Si ya hay una con el mismo nombre (sin acentos ni mayúsculas) la actualiza.
 * @returns {Promise<{ lista: Array<object>, accion: 'creada'|'actualizada' }>}
 * @throws {ErrorTopeMisComidas} con 50 guardadas y un nombre nuevo
 */
export const guardarEnMisComidas = (comida) =>
  encolarClave(STORAGE_KEY_MIS_COMIDAS, async () => {
    const valores = aMiComida(comida);
    const actuales = await leer();
    const clave = normalizarBusqueda(valores.nombre);
    const indice = actuales.findIndex((c) => normalizarBusqueda(c.nombre) === clave);
    if (indice >= 0) {
      const lista = actuales.map((c, i) => (i === indice ? { ...c, ...valores } : c));
      return { lista: await escribir(lista), accion: 'actualizada' };
    }
    if (actuales.length >= MAX_MIS_COMIDAS) throw new ErrorTopeMisComidas();
    const lista = [{ id: nuevoId(), ...valores, creadoEn: Date.now() }, ...actuales];
    return { lista: await escribir(lista), accion: 'creada' };
  });

/**
 * Quita una comida al momento (B2).
 * @returns {Promise<{ lista: Array<object>, item: object|null, indice: number }>}
 */
export const quitarDeMisComidas = (id) =>
  encolarClave(STORAGE_KEY_MIS_COMIDAS, async () => {
    const actuales = await leer();
    const indice = actuales.findIndex((c) => c.id === String(id));
    if (indice < 0) return { lista: actuales, item: null, indice: -1 };
    const item = actuales[indice];
    const lista = await escribir(actuales.filter((_, i) => i !== indice));
    return { lista, item: copiar(item), indice };
  });

/** «Deshacer»: vuelve a ponerla en su sitio, sin duplicarla. Con 50 ya guardadas lanza el tope. */
export const restaurarEnMisComidas = (item, indice) =>
  encolarClave(STORAGE_KEY_MIS_COMIDAS, async () => {
    const actuales = await leer();
    if (!esMiComidaValida(item) || actuales.some((c) => c.id === item.id)) return actuales;
    if (actuales.length >= MAX_MIS_COMIDAS) throw new ErrorTopeMisComidas();
    const n = Number.isInteger(indice) && indice >= 0 ? Math.min(indice, actuales.length) : actuales.length;
    return escribir([...actuales.slice(0, n), copiar(item), ...actuales.slice(n)]);
  });
