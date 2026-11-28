/**
 * Meta diaria de agua (Spec 066, CA-1).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { cargarMetaAgua, guardarMetaAgua, METAS_AGUA_ML } from '../src/services/preferenciaMetaAgua';
import { CLAVE_PREFERENCIAS } from '../src/services/sonidos';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('expo-audio', () => ({
  setAudioModeAsync: jest.fn(() => Promise.resolve()),
  createAudioPlayer: jest.fn(() => ({ volume: 1, seekTo: jest.fn(), play: jest.fn(), remove: jest.fn() })),
}));

beforeEach(() => AsyncStorage.clear());

const leerGuardado = async () => JSON.parse(await AsyncStorage.getItem(CLAVE_PREFERENCIAS));

describe('CA-1: meta de agua', () => {
  it('los valores válidos son 1,5 a 3,5 L de medio en medio litro', () => {
    expect(METAS_AGUA_ML).toEqual([1500, 2000, 2500, 3000, 3500]);
  });

  // Spec 073: sin meta propia, la meta es automática (null) y se resuelve con el perfil.
  it('sin valor guardado da null (automática)', async () => {
    expect(await cargarMetaAgua()).toBeNull();
  });

  it('un valor inválido o unas preferencias corruptas dan null', async () => {
    for (const valor of [0, 1000, 2200, '3000', null, 4000]) {
      await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ metaAguaMl: valor }));
      expect(await cargarMetaAgua()).toBeNull();
    }
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, '{roto');
    expect(await cargarMetaAgua()).toBeNull();
  });

  it('guardar null vuelve a la automática y conserva lo demás', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ sonidos: false, metaAguaMl: 3000 }));
    expect(await guardarMetaAgua(null)).toBeNull();
    expect(await cargarMetaAgua()).toBeNull();
    expect(await leerGuardado()).toEqual({ sonidos: false });
  });

  it('guarda y lee 3000', async () => {
    expect(await guardarMetaAgua(3000)).toBe(3000);
    expect(await cargarMetaAgua()).toBe(3000);
  });

  it('conserva las demás preferencias (sonidos y meta semanal)', async () => {
    await AsyncStorage.setItem(
      CLAVE_PREFERENCIAS,
      JSON.stringify({ sonidos: false, metaSemanalEntrenos: 5, descansoSegundos: 120 })
    );
    await guardarMetaAgua(2500);
    expect(await leerGuardado()).toEqual({
      sonidos: false,
      metaSemanalEntrenos: 5,
      descansoSegundos: 120,
      metaAguaMl: 2500,
    });
  });

  it.each([0, 1000, 2200, '3000', undefined])('un valor inválido (%p) lanza y no escribe', async (valor) => {
    await expect(guardarMetaAgua(valor)).rejects.toThrow('no válida');
    expect(await AsyncStorage.getItem(CLAVE_PREFERENCIAS)).toBeNull();
  });

  it('un fallo de escritura lanza y deja la meta anterior', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ metaAguaMl: 1500 }));
    AsyncStorage.setItem.mockImplementationOnce(() => Promise.reject(new Error('disco lleno')));
    await expect(guardarMetaAgua(3000)).rejects.toThrow('disco lleno');
    expect(await cargarMetaAgua()).toBe(1500);
  });
});
