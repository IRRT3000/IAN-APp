/** Spec 091, CA-2: servicio de Open Food Facts con fetch simulado. */
import '../test-utils/setupComponentes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ErrorProducto,
  MAX_PRODUCTOS_CACHE,
  STORAGE_KEY_PRODUCTOS,
  TIEMPO_LIMITE_MS,
  buscarProducto,
} from '../src/services/openFoodFacts';
import { esClavePermitida } from '../src/services/respaldo';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const CODIGO = '3017624010701';
const json = (cuerpo, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => cuerpo });
const PRODUCTO = { status: 1, product: { product_name: 'Crema', nutriments: { 'energy-kcal_100g': 539 } } };
const tipoDe = async (promesa) => {
  try {
    await promesa;
    return 'sin error';
  } catch (e) {
    return e instanceof ErrorProducto ? e.tipo : `otro: ${e}`;
  }
};

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.useRealTimers();
});

it('éxito: llama a la API con el código y guarda en caché', async () => {
  const fetchImpl = jest.fn(async () => json(PRODUCTO));
  const p = await buscarProducto(CODIGO, { fetchImpl });
  expect(p).toMatchObject({ codigo: CODIGO, nombre: 'Crema', por100: { calorias: 539 } });
  expect(fetchImpl.mock.calls[0][0]).toMatch(`/api/v2/product/${CODIGO}.json?fields=`);
  expect(fetchImpl.mock.calls[0][0]).toMatch('app_name=IXN');
  const cache = JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_PRODUCTOS));
  expect(cache[0].codigo).toBe(CODIGO);
});

it('usa la caché sin red', async () => {
  await buscarProducto(CODIGO, { fetchImpl: async () => json(PRODUCTO) });
  const sinRed = jest.fn(async () => {
    throw new Error('offline');
  });
  expect((await buscarProducto(CODIGO, { fetchImpl: sinRed })).nombre).toBe('Crema');
  expect(sinRed).not.toHaveBeenCalled();
});

it('código inválido no llama a fetch', async () => {
  const fetchImpl = jest.fn();
  expect(await tipoDe(buscarProducto('123', { fetchImpl }))).toBe('invalido');
  expect(fetchImpl).not.toHaveBeenCalled();
});

it('404 o status 0 → no encontrado; sin kcal → sin datos', async () => {
  expect(await tipoDe(buscarProducto(CODIGO, { fetchImpl: async () => json({}, 404) }))).toBe('no-encontrado');
  expect(await tipoDe(buscarProducto(CODIGO, { fetchImpl: async () => json({ status: 0 }) }))).toBe('no-encontrado');
  const sinKcal = { status: 1, product: { product_name: 'X', nutriments: {} } };
  expect(await tipoDe(buscarProducto(CODIGO, { fetchImpl: async () => json(sinKcal) }))).toBe('sin-datos');
});

it('fallo de red, 500 o JSON roto → red', async () => {
  const caida = async () => {
    throw new TypeError('Network request failed');
  };
  expect(await tipoDe(buscarProducto(CODIGO, { fetchImpl: caida }))).toBe('red');
  expect(await tipoDe(buscarProducto(CODIGO, { fetchImpl: async () => json({}, 500) }))).toBe('red');
  const roto = { ok: true, status: 200, json: async () => JSON.parse('{') };
  expect(await tipoDe(buscarProducto(CODIGO, { fetchImpl: async () => roto }))).toBe('red');
});

it('tiempo límite → red', async () => {
  jest.useFakeTimers();
  const colgado = (url, { signal }) =>
    new Promise((_, rechazar) => signal.addEventListener('abort', () => rechazar(new Error('abort'))));
  const promesa = tipoDe(buscarProducto(CODIGO, { fetchImpl: colgado }));
  await jest.advanceTimersByTimeAsync(TIEMPO_LIMITE_MS - 1);
  expect(jest.getTimerCount()).toBe(1);
  await jest.advanceTimersByTimeAsync(1);
  expect(await promesa).toBe('red');
});

it('la caché guarda como mucho 50 productos, sin duplicados', async () => {
  const item = (codigo) => ({
    codigo,
    nombre: 'P',
    faltan: [],
    por100: { calorias: 1, proteinas: 0, carbohidratos: 0, grasas: 0 },
  });
  const lista = Array.from({ length: MAX_PRODUCTOS_CACHE }, (_, i) => item(`c${i}`));
  await AsyncStorage.setItem(STORAGE_KEY_PRODUCTOS, JSON.stringify(lista));
  await buscarProducto(CODIGO, { fetchImpl: async () => json(PRODUCTO) });
  // Una entrada vieja del mismo código (p. ej. de otra versión) no se duplica al guardar de nuevo.
  const actual = JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_PRODUCTOS));
  await AsyncStorage.setItem(STORAGE_KEY_PRODUCTOS, JSON.stringify([...actual.slice(1), { ...actual[0], nombre: 7 }]));
  await buscarProducto(CODIGO, { fetchImpl: async () => json(PRODUCTO) });
  const cache = JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_PRODUCTOS));
  expect(cache).toHaveLength(MAX_PRODUCTOS_CACHE);
  expect(cache[0].codigo).toBe(CODIGO);
  expect(cache.filter((p) => p.codigo === CODIGO)).toHaveLength(1);
});

it('caché con JSON roto o entradas mal formadas se ignora', async () => {
  await AsyncStorage.setItem(STORAGE_KEY_PRODUCTOS, '{roto');
  expect((await buscarProducto(CODIGO, { fetchImpl: async () => json(PRODUCTO) })).nombre).toBe('Crema');
  await AsyncStorage.setItem(STORAGE_KEY_PRODUCTOS, JSON.stringify([{ codigo: CODIGO, por100: { calorias: 'x' } }]));
  const fetchImpl = jest.fn(async () => json(PRODUCTO));
  await buscarProducto(CODIGO, { fetchImpl });
  expect(fetchImpl).toHaveBeenCalledTimes(1);
});

it('signal ya cancelado → no llama a fetch', async () => {
  const control = new AbortController();
  control.abort();
  const fetchImpl = jest.fn();
  expect(await tipoDe(buscarProducto(CODIGO, { fetchImpl, signal: control.signal }))).toBe('red');
  expect(fetchImpl).not.toHaveBeenCalled();
});

it('la caché no viaja en el respaldo', () => {
  expect(esClavePermitida(STORAGE_KEY_PRODUCTOS)).toBe(false);
});
