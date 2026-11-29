/**
 * Búsqueda de productos en Open Food Facts por código de barras (Spec 091).
 * Solo sale el código de barras. Caché local de los últimos productos (no viaja en el respaldo).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { esCodigoValido, limpiarCodigo, normalizarProducto } from '../utils/codigoBarras';

export const STORAGE_KEY_PRODUCTOS = '@fitness_tracker_productos_v1';
export const MAX_PRODUCTOS_CACHE = 50;
export const TIEMPO_LIMITE_MS = 8000;
const CAMPOS =
  'product_name,product_name_es,brands,nutriments,serving_quantity,serving_quantity_unit,product_quantity_unit';

export class ErrorProducto extends Error {
  /** @param {'invalido'|'no-encontrado'|'sin-datos'|'red'} tipo */
  constructor(tipo) {
    super(tipo);
    this.name = 'ErrorProducto';
    this.tipo = tipo;
  }
}

const urlProducto = (codigo) =>
  `https://world.openfoodfacts.org/api/v2/product/${codigo}.json?fields=${CAMPOS}&app_name=IXN`;

const numeroValido = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0;
const esProductoCacheValido = (p) =>
  Boolean(p) &&
  typeof p.codigo === 'string' &&
  typeof p.nombre === 'string' &&
  Array.isArray(p.faltan) &&
  Boolean(p.por100) &&
  ['calorias', 'proteinas', 'carbohidratos', 'grasas'].every((k) => numeroValido(p.por100[k]));

const leerCache = async () => {
  try {
    const crudo = await AsyncStorage.getItem(STORAGE_KEY_PRODUCTOS);
    const lista = crudo ? JSON.parse(crudo) : [];
    return Array.isArray(lista) ? lista.filter(esProductoCacheValido) : [];
  } catch {
    return [];
  }
};

let cola = Promise.resolve();
const guardarEnCache = (producto) => {
  const tarea = cola.then(async () => {
    const actuales = await leerCache();
    const nueva = [producto, ...actuales.filter((p) => p.codigo !== producto.codigo)].slice(0, MAX_PRODUCTOS_CACHE);
    await AsyncStorage.setItem(STORAGE_KEY_PRODUCTOS, JSON.stringify(nueva));
  });
  cola = tarea.catch(() => {});
  return cola;
};

/**
 * @returns {Promise<Object>} producto normalizado; lanza `ErrorProducto`.
 * @param {string} entrada código tal como se leyó o escribió
 * @param {{ fetchImpl?: Function, signal?: AbortSignal }} [opciones]
 */
export async function buscarProducto(entrada, { fetchImpl = globalThis.fetch, signal } = {}) {
  const codigo = limpiarCodigo(entrada);
  if (!esCodigoValido(codigo)) throw new ErrorProducto('invalido');

  const enCache = (await leerCache()).find((p) => p.codigo === codigo);
  if (enCache) return enCache;

  if (signal?.aborted) throw new ErrorProducto('red');
  const control = new AbortController();
  const temporizador = setTimeout(() => control.abort(), TIEMPO_LIMITE_MS);
  const alCancelar = () => control.abort();
  signal?.addEventListener?.('abort', alCancelar);
  let json;
  try {
    const respuesta = await fetchImpl(urlProducto(codigo), {
      // En el navegador `User-Agent` forzaría un preflight (Firefox): ahí basta `app_name` en la URL.
      headers: Platform.OS === 'web' ? { Accept: 'application/json' } : { Accept: 'application/json', 'User-Agent': 'IXN/3.0' },
      signal: control.signal,
    });
    if (respuesta.status === 404) throw new ErrorProducto('no-encontrado');
    if (!respuesta.ok) throw new ErrorProducto('red');
    try {
      json = await respuesta.json();
    } catch {
      throw new ErrorProducto('red');
    }
  } catch (error) {
    if (error instanceof ErrorProducto) throw error;
    throw new ErrorProducto('red');
  } finally {
    clearTimeout(temporizador);
    signal?.removeEventListener?.('abort', alCancelar);
  }

  if (json?.status !== 1 || !json?.product) throw new ErrorProducto('no-encontrado');
  const producto = normalizarProducto(codigo, json);
  if (!producto) throw new ErrorProducto('sin-datos');
  await guardarEnCache(producto);
  return producto;
}
