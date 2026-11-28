/**
 * Duración preferida del descanso (Spec 031, CA-5).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { cargarDescansoSegundos, guardarDescansoSegundos } from '../src/services/preferenciaDescanso';
import { CLAVE_PREFERENCIAS } from '../src/services/sonidos';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('expo-audio', () => ({
  setAudioModeAsync: jest.fn(() => Promise.resolve()),
  createAudioPlayer: jest.fn(() => ({ volume: 1, seekTo: jest.fn(), play: jest.fn(), remove: jest.fn() })),
}));

beforeEach(() => AsyncStorage.clear());

describe('preferencia de descanso', () => {
  it('90 por defecto, con valores inválidos y con preferencias corruptas', async () => {
    expect(await cargarDescansoSegundos()).toBe(90);
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ descansoSegundos: 45 }));
    expect(await cargarDescansoSegundos()).toBe(90);
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify('texto'));
    expect(await cargarDescansoSegundos()).toBe(90);
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify([1, 2]));
    expect(await cargarDescansoSegundos()).toBe(90);
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, '{roto');
    expect(await cargarDescansoSegundos()).toBe(90);
  });

  it('guarda y conserva las demás preferencias', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ sonidos: false, otra: 1 }));
    await guardarDescansoSegundos(0);
    expect(JSON.parse(await AsyncStorage.getItem(CLAVE_PREFERENCIAS))).toEqual({ sonidos: false, otra: 1, descansoSegundos: 0 });
    expect(await cargarDescansoSegundos()).toBe(0);
  });

  it.each([45, -1, '90', null])('rechaza %p', async (valor) => {
    await expect(guardarDescansoSegundos(valor)).rejects.toThrow('no válida');
  });
});
