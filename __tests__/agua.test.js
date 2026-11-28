/**
 * Registro de agua en storage (Spec 063, CA-1).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  MAX_AGUA_ML,
  STORAGE_KEY_AGUA,
  cargarAgua,
  esMapaAguaValido,
  sumarAgua,
} from '../src/services/storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const leerCrudo = async () => JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_AGUA));

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.restoreAllMocks();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

describe('CA-1: sumar y restar', () => {
  test('sin datos devuelve {}', async () => {
    expect(await cargarAgua()).toEqual({});
  });

  test('suma y resta en el día indicado sin tocar los demás', async () => {
    await sumarAgua('2026-11-27', 500);
    expect(await sumarAgua('2026-11-28', 250)).toEqual({ '2026-11-27': 500, '2026-11-28': 250 });
    expect(await sumarAgua('2026-11-28', 250)).toEqual({ '2026-11-27': 500, '2026-11-28': 500 });
    expect(await sumarAgua('2026-11-28', -250)).toEqual({ '2026-11-27': 500, '2026-11-28': 250 });
    expect(await cargarAgua()).toEqual({ '2026-11-27': 500, '2026-11-28': 250 });
    expect(await leerCrudo()).toEqual({ '2026-11-27': 500, '2026-11-28': 250 });
  });

  test('es inmutable: el mapa devuelto antes no cambia', async () => {
    const antes = await sumarAgua('2026-11-28', 250);
    const copia = { ...antes };
    await sumarAgua('2026-11-28', 250);
    expect(antes).toEqual(copia);
  });
});

describe('CA-1: topes', () => {
  test('no baja de 0 y al llegar a 0 borra la entrada', async () => {
    await sumarAgua('2026-11-27', 750);
    await sumarAgua('2026-11-28', 250);
    expect(await sumarAgua('2026-11-28', -250)).toEqual({ '2026-11-27': 750 });
    expect(await sumarAgua('2026-11-28', -250)).toEqual({ '2026-11-27': 750 });
    expect(await leerCrudo()).toEqual({ '2026-11-27': 750 });
    expect(await sumarAgua('2026-11-27', -5000)).toEqual({});
  });

  test('no sube de 10000', async () => {
    await sumarAgua('2026-11-28', 9900);
    expect(await sumarAgua('2026-11-28', 250)).toEqual({ '2026-11-28': MAX_AGUA_ML });
    expect(await sumarAgua('2026-11-28', 250)).toEqual({ '2026-11-28': 10000 });
  });
});

describe('CA-1: fechas inválidas', () => {
  test.each([['2026-02-30'], ['28/11/2026'], [''], ['__proto__'], [undefined], [20261128]])(
    '%p lanza y no escribe',
    async (fecha) => {
      const setItem = jest.spyOn(AsyncStorage, 'setItem');
      setItem.mockClear();
      await expect(sumarAgua(fecha, 250)).rejects.toThrow();
      expect(setItem).not.toHaveBeenCalled();
    }
  );
});

describe('CA-1: datos dañados y fallos', () => {
  test.each([
    ['JSON roto', '{roto'],
    ['una lista', '[1,2]'],
    ['null', 'null'],
    ['una cadena', '"hola"'],
  ])('%s devuelve {}', async (_, crudo) => {
    await AsyncStorage.setItem(STORAGE_KEY_AGUA, crudo);
    expect(await cargarAgua()).toEqual({});
  });

  test('las entradas inválidas se descartan al leer', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY_AGUA,
      JSON.stringify({
        '2026-11-28': 500,
        '2026-02-30': 250,
        '28/11/2026': 250,
        '2026-11-27': 0,
        '2026-11-26': 12.5,
        '2026-11-25': '250',
        '2026-11-24': 20000,
        '2026-11-23': -250,
      })
    );
    expect(await cargarAgua()).toEqual({ '2026-11-28': 500 });
  });

  test('un fallo de lectura en cargarAgua devuelve {}', async () => {
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('lectura fallida'));
    expect(await cargarAgua()).toEqual({});
  });

  test('un fallo de escritura lanza el error', async () => {
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disco lleno'));
    await expect(sumarAgua('2026-11-28', 250)).rejects.toThrow('disco lleno');
  });

  test('si falla la lectura al sumar, lanza y no pisa los demás días', async () => {
    await sumarAgua('2026-11-27', 750);
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('lectura fallida'));
    const setItem = jest.spyOn(AsyncStorage, 'setItem');
    setItem.mockClear();
    await expect(sumarAgua('2026-11-28', 250)).rejects.toThrow('lectura fallida');
    expect(setItem).not.toHaveBeenCalled();
    expect(await leerCrudo()).toEqual({ '2026-11-27': 750 });
  });
});

describe('esMapaAguaValido', () => {
  test('acepta el mapa vacío y valores de 1 a 10000', () => {
    expect(esMapaAguaValido({})).toBe(true);
    expect(esMapaAguaValido({ '2026-11-28': 1, '2026-11-27': 10000 })).toBe(true);
  });

  test('rechaza el 0, los decimales, las fechas inválidas y __proto__', () => {
    expect(esMapaAguaValido({ '2026-11-28': 0 })).toBe(false);
    expect(esMapaAguaValido({ '2026-11-28': 1.5 })).toBe(false);
    expect(esMapaAguaValido({ '2026-13-01': 250 })).toBe(false);
    expect(esMapaAguaValido(JSON.parse('{"__proto__": 250}'))).toBe(false);
    expect(esMapaAguaValido([])).toBe(false);
    expect(esMapaAguaValido(null)).toBe(false);
  });
});
