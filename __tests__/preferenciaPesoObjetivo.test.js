/**
 * Meta de peso en las preferencias (Spec 081, CA-4).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { cargarPesoObjetivo, guardarPesoObjetivo } from '../src/services/preferenciaPesoObjetivo';
import { CLAVE_PREFERENCIAS } from '../src/services/sonidos';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('expo-audio', () => ({
  setAudioModeAsync: jest.fn(() => Promise.resolve()),
  createAudioPlayer: jest.fn(() => ({ volume: 1, seekTo: jest.fn(), play: jest.fn(), remove: jest.fn() })),
}));

const leer = async () => JSON.parse(await AsyncStorage.getItem(CLAVE_PREFERENCIAS));

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('preferenciaPesoObjetivo', () => {
  it('guarda 75 conservando el resto de preferencias', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ sonidos: false, metaAguaMl: 2500 }));
    await guardarPesoObjetivo(75);
    expect(await leer()).toEqual({ sonidos: false, metaAguaMl: 2500, pesoObjetivoKg: 75 });
    expect(await cargarPesoObjetivo()).toBe(75);
  });

  it('redondea a 1 decimal', async () => {
    expect(await guardarPesoObjetivo(74.56)).toBe(74.6);
  });

  it('null borra la clave', async () => {
    await guardarPesoObjetivo(75);
    await guardarPesoObjetivo(null);
    expect(await leer()).toEqual({});
    expect(await cargarPesoObjetivo()).toBeNull();
  });

  it('10 y 500 lanzan error', async () => {
    await expect(guardarPesoObjetivo(10)).rejects.toThrow();
    await expect(guardarPesoObjetivo(500)).rejects.toThrow();
    await expect(guardarPesoObjetivo('75')).rejects.toThrow();
  });

  it('un valor roto se lee como null', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ pesoObjetivoKg: 'abc' }));
    expect(await cargarPesoObjetivo()).toBeNull();
  });
});
