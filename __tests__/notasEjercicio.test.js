/**
 * Notas fijas por ejercicio en storage (Spec 062, CA-1).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  STORAGE_KEY_NOTAS_EJERCICIO,
  cargarNotasEjercicio,
  guardarNotaEjercicio,
  obtenerFechaLocal,
} from '../src/services/storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const leerCrudo = async () => JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_NOTAS_EJERCICIO));

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.restoreAllMocks();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

describe('CA-1: guardar, leer, sobrescribir y borrar', () => {
  test('sin notas devuelve {}', async () => {
    expect(await cargarNotasEjercicio()).toEqual({});
  });

  test('guarda y lee una nota con la fecha local de hoy', async () => {
    const r = await guardarNotaEjercicio('Press banca', 'Asiento en 4');
    const esperado = { 'press banca': { texto: 'Asiento en 4', actualizada: obtenerFechaLocal() } };
    expect(r).toEqual(esperado);
    expect(await cargarNotasEjercicio()).toEqual(esperado);
    expect(await leerCrudo()).toEqual(esperado);
    expect(r['press banca'].actualizada).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  test('sobrescribe la nota del mismo ejercicio y conserva las demás', async () => {
    await guardarNotaEjercicio('Sentadilla', 'Barra alta');
    await guardarNotaEjercicio('Press banca', 'Agarre ancho');
    const r = await guardarNotaEjercicio('Press banca', 'Agarre medio');
    expect(Object.keys(r).sort()).toEqual(['press banca', 'sentadilla']);
    expect(r['press banca'].texto).toBe('Agarre medio');
    expect(r.sentadilla.texto).toBe('Barra alta');
  });

  test('con texto vacío (o solo espacios) borra la entrada', async () => {
    await guardarNotaEjercicio('Sentadilla', 'Barra alta');
    await guardarNotaEjercicio('Press banca', 'Agarre ancho');
    const r = await guardarNotaEjercicio('Press banca', '   ');
    expect(r).toEqual({ sentadilla: expect.any(Object) });
    expect(await cargarNotasEjercicio()).not.toHaveProperty(['press banca']);
    const r2 = await guardarNotaEjercicio('Sentadilla', '');
    expect(r2).toEqual({});
  });

  test('es inmutable: el mapa devuelto antes no cambia', async () => {
    const antes = await guardarNotaEjercicio('Press banca', 'A');
    const copia = JSON.parse(JSON.stringify(antes));
    await guardarNotaEjercicio('Press banca', 'B');
    expect(antes).toEqual(copia);
  });
});

describe('CA-1: normalización del nombre y del texto', () => {
  test('«Press banca», «press  banca» y «PRÉSS Bánca » comparten la nota', async () => {
    await guardarNotaEjercicio('Press banca', 'Uno');
    await guardarNotaEjercicio('  press   banca', 'Dos');
    const r = await guardarNotaEjercicio('PRÉSS Bánca ', 'Tres');
    expect(Object.keys(r)).toEqual(['press banca']);
    expect(r['press banca'].texto).toBe('Tres');
  });

  test('un nombre vacío no escribe nada y devuelve el mapa sin cambios', async () => {
    await guardarNotaEjercicio('Remo', 'Polea 3');
    const setItem = jest.spyOn(AsyncStorage, 'setItem');
    setItem.mockClear();
    const r = await guardarNotaEjercicio('   ', 'algo');
    expect(setItem).not.toHaveBeenCalled();
    expect(r).toEqual({ remo: expect.objectContaining({ texto: 'Polea 3' }) });
    expect(await guardarNotaEjercicio(undefined, 'algo')).toEqual(r);
  });

  test('recorta con trim() y limita a 200 caracteres (primero corta, después recorta)', async () => {
    const r = await guardarNotaEjercicio('Remo', '  hola  ');
    expect(r.remo.texto).toBe('hola');
    const largo = 'a'.repeat(250);
    expect((await guardarNotaEjercicio('Remo', largo)).remo.texto).toHaveLength(200);
    const conEspacioAlCorte = `${'b'.repeat(199)} cola`;
    expect((await guardarNotaEjercicio('Remo', conEspacioAlCorte)).remo.texto).toBe('b'.repeat(199));
  });
});

describe('CA-1: datos dañados y fallos', () => {
  test.each([
    ['JSON roto', '{roto'],
    ['una lista', '[1,2]'],
    ['null', 'null'],
    ['una cadena', '"hola"'],
  ])('%s devuelve {}', async (_, crudo) => {
    await AsyncStorage.setItem(STORAGE_KEY_NOTAS_EJERCICIO, crudo);
    expect(await cargarNotasEjercicio()).toEqual({});
  });

  test('las entradas con forma inválida se descartan al leer', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY_NOTAS_EJERCICIO,
      JSON.stringify({
        remo: { texto: 'Polea 3', actualizada: '2026-11-28' },
        malo1: { texto: 5, actualizada: '2026-11-28' },
        malo2: { texto: 'x', actualizada: '28/11/2026' },
        malo3: 'texto suelto',
        '': { texto: 'x', actualizada: '2026-11-28' },
      })
    );
    expect(await cargarNotasEjercicio()).toEqual({ remo: { texto: 'Polea 3', actualizada: '2026-11-28' } });
  });

  test('un fallo de escritura lanza el error', async () => {
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disco lleno'));
    await expect(guardarNotaEjercicio('Remo', 'Polea 3')).rejects.toThrow('disco lleno');
  });

  test('si falla la lectura al guardar, lanza y no borra las notas de otros ejercicios', async () => {
    await guardarNotaEjercicio('Remo', 'Polea 3');
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('lectura fallida'));
    await expect(guardarNotaEjercicio('Sentadilla', 'Pies anchos')).rejects.toThrow('lectura fallida');
    expect((await leerCrudo()).remo.texto).toBe('Polea 3');
  });
});
