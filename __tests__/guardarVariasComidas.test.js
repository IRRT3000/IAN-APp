/**
 * Guardar varias comidas de una vez (Spec 052, CA-2).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  STORAGE_KEY_COMIDAS,
  cargarComidas,
  guardarComida,
  guardarVariasComidas,
  normalizarComidaNueva,
} from '../src/services/storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const EXISTENTE = { id: 'viejo', fecha: '2026-11-20', tipo: 'Cena', nombre: 'Sopa', calorias: 300 };
const sinId = ({ id, ...resto }) => resto;

beforeEach(async () => {
  jest.restoreAllMocks();
  await AsyncStorage.clear();
  await AsyncStorage.setItem(STORAGE_KEY_COMIDAS, JSON.stringify([EXISTENTE]));
  AsyncStorage.setItem.mockClear();
});

describe('guardarVariasComidas', () => {
  it('guarda N comidas con ids distintos, su fecha y su tipo, en una sola escritura', async () => {
    const escritura = jest.spyOn(AsyncStorage, 'setItem');
    const lista = await guardarVariasComidas([
      { nombre: 'Avena', tipo: 'Desayuno', calorias: 350.4, carbohidratos: 60.04, fecha: '2026-11-28' },
      { nombre: 'Pollo', tipo: 'Comida', calorias: 700, proteinas: 40, fecha: '2026-11-28' },
      { nombre: 'Yogur', tipo: 'Snack', calorias: 150, macros: { grasas: 3.26 }, fecha: '2026-11-28' },
    ]);
    expect(escritura).toHaveBeenCalledTimes(1);
    expect(lista).toHaveLength(4);
    const guardadas = await cargarComidas();
    expect(guardadas).toEqual(lista);
    const nuevas = guardadas.filter((c) => c.fecha === '2026-11-28');
    expect(new Set(nuevas.map((c) => c.id)).size).toBe(3);
    expect(nuevas.every((c) => c.id !== 'viejo')).toBe(true);
    // Orden de la lista guardada: de más nueva a más antigua, con la existente al final.
    expect(guardadas.map((c) => c.nombre)).toEqual(['Yogur', 'Pollo', 'Avena', 'Sopa']);
    expect(nuevas.map((c) => c.tipo)).toEqual(['Snack', 'Comida', 'Desayuno']);
    expect(guardadas[3]).toEqual(EXISTENTE);
  });

  it('normaliza igual que guardarComida', async () => {
    const entrada = { nombre: '  Avena ', tipo: ' Desayuno ', calorias: '350.6', macros: { proteinas: 12.34 }, fecha: '2026-11-28' };
    const [varias] = await guardarVariasComidas([entrada]);
    await AsyncStorage.setItem(STORAGE_KEY_COMIDAS, '[]');
    const [una] = await guardarComida(entrada);
    expect(sinId(varias)).toEqual(sinId(una));
    expect(sinId(varias)).toEqual(sinId(normalizarComidaNueva(entrada)));
    expect(varias).toMatchObject({ nombre: 'Avena', tipo: 'Desayuno', calorias: 351, proteinas: 12.3, uriFoto: '', detalles: '' });
  });

  it('lista vacía no escribe nada', async () => {
    const escritura = jest.spyOn(AsyncStorage, 'setItem');
    expect(await guardarVariasComidas([])).toEqual([EXISTENTE]);
    expect(escritura).not.toHaveBeenCalled();
  });

  it('si falla la escritura lanza el mismo error que guardarComida y no deja nada a medias', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('QuotaExceeded'));
    let errorVarias;
    try {
      await guardarVariasComidas([
        { nombre: 'A', calorias: 100, fecha: '2026-11-28' },
        { nombre: 'B', calorias: 200, fecha: '2026-11-28' },
      ]);
    } catch (e) {
      errorVarias = e;
    }
    expect(errorVarias).toBeInstanceOf(Error);
    expect(await cargarComidas()).toEqual([EXISTENTE]);

    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('QuotaExceeded'));
    await expect(guardarComida({ nombre: 'C', calorias: 1 })).rejects.toThrow(errorVarias.message);
  });
});
