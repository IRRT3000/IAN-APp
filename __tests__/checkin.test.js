/** Spec 088, CA-1 y CA-4: servicio de check-ins y respaldo. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  STORAGE_KEY_CHECKIN,
  cargarCheckins,
  esEntradaCheckinValida,
  esMapaCheckinValido,
  guardarCheckin,
} from '../src/services/checkin';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('expo-audio', () => ({ createAudioPlayer: jest.fn(), setAudioModeAsync: jest.fn(async () => {}) }));

beforeEach(() => AsyncStorage.clear());

it('guarda y mezcla en el día', async () => {
  await guardarCheckin('2026-11-28', { animo: 4 });
  const r = await guardarCheckin('2026-11-28', { suenoHoras: 7.5 });
  expect(r).toEqual({ '2026-11-28': { animo: 4, suenoHoras: 7.5 } });
  expect(await cargarCheckins()).toEqual(r);
});

it('dos guardados en paralelo no se pisan', async () => {
  await Promise.all([guardarCheckin('2026-11-28', { animo: 2 }), guardarCheckin('2026-11-28', { suenoHoras: 6 })]);
  expect(await cargarCheckins()).toEqual({ '2026-11-28': { animo: 2, suenoHoras: 6 } });
});

it('rechaza valores y fechas no válidos', async () => {
  await expect(guardarCheckin('2026-11-28', { animo: 6 })).rejects.toThrow();
  await expect(guardarCheckin('2026-11-28', { suenoHoras: 7.3 })).rejects.toThrow();
  await expect(guardarCheckin('__proto__', { animo: 3 })).rejects.toThrow();
  await expect(guardarCheckin('2026-11-28', { otra: 1 })).rejects.toThrow();
  expect(esEntradaCheckinValida('2026-11-28', { suenoHoras: 0 })).toBe(false);
  expect(esEntradaCheckinValida('2026-11-28', { suenoHoras: Infinity })).toBe(false);
  expect(esEntradaCheckinValida('2026-11-28', {})).toBe(false);
  expect(esEntradaCheckinValida('2026-11-28', { animo: 1, suenoHoras: 14 })).toBe(true);
});

it('al leer descarta lo inválido y sobrevive a datos rotos', async () => {
  await AsyncStorage.setItem(
    STORAGE_KEY_CHECKIN,
    JSON.stringify({ '2026-11-27': { animo: 3 }, '2026-11-28': { animo: 9 }, x: { animo: 2 } })
  );
  expect(await cargarCheckins()).toEqual({ '2026-11-27': { animo: 3 } });
  await AsyncStorage.setItem(STORAGE_KEY_CHECKIN, '{roto');
  expect(await cargarCheckins()).toEqual({});
  expect(esMapaCheckinValido({ '2026-11-27': { animo: 3 } })).toBe(true);
  expect(esMapaCheckinValido({ '2026-11-27': { animo: 0 } })).toBe(false);
});

it('respaldo: la clave viaja y una entrada inválida se descarta sin perder las válidas (CA-4)', async () => {
  const respaldo = require('../src/services/respaldo');
  expect(respaldo.esClavePermitida(STORAGE_KEY_CHECKIN)).toBe(true);
  await AsyncStorage.setItem(
    STORAGE_KEY_CHECKIN,
    JSON.stringify({ '2026-11-27': { animo: 3 }, '2026-11-28': { animo: 9 } })
  );
  const { datos } = await respaldo.construirRespaldo();
  expect(JSON.parse(datos[STORAGE_KEY_CHECKIN])).toEqual({ '2026-11-27': { animo: 3 } });
});
