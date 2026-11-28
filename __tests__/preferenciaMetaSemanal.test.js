/**
 * Meta semanal de días entrenados (Spec 034, CA-2).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  cargarMetaSemanal,
  guardarMetaSemanal,
  recargarMetaSemanal,
  suscribirMetaSemanal,
} from '../src/services/preferenciaMetaSemanal';
import { CLAVE_PREFERENCIAS } from '../src/services/sonidos';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('expo-audio', () => ({
  setAudioModeAsync: jest.fn(() => Promise.resolve()),
  createAudioPlayer: jest.fn(() => ({ volume: 1, seekTo: jest.fn(), play: jest.fn(), remove: jest.fn() })),
}));

beforeEach(() => AsyncStorage.clear());

describe('meta semanal', () => {
  it('3 por defecto, con valores inválidos y con preferencias corruptas', async () => {
    expect(await cargarMetaSemanal()).toBe(3);
    for (const valor of [0, 8, 2.5, '4']) {
      await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ metaSemanalEntrenos: valor }));
      expect(await cargarMetaSemanal()).toBe(3);
    }
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify('texto'));
    expect(await cargarMetaSemanal()).toBe(3);
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, '{roto');
    expect(await cargarMetaSemanal()).toBe(3);
  });

  it('guarda y conserva sonidos y descansoSegundos', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ sonidos: false, descansoSegundos: 120 }));
    await guardarMetaSemanal(5);
    expect(JSON.parse(await AsyncStorage.getItem(CLAVE_PREFERENCIAS))).toEqual({
      sonidos: false,
      descansoSegundos: 120,
      metaSemanalEntrenos: 5,
    });
    expect(await cargarMetaSemanal()).toBe(5);
  });

  it.each([0, 8, 2.5, '4', null])('rechaza %p', async (valor) => {
    await expect(guardarMetaSemanal(valor)).rejects.toThrow('no válida');
  });

  it('si la escritura falla: avisa, lanza, queda como meta de sesión y recargar vuelve a la guardada', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ metaSemanalEntrenos: 4 }));
    const oyente = jest.fn();
    const baja = suscribirMetaSemanal(oyente);
    // setItem del simulado ya es jest.fn: se fuerza un único fallo sin reemplazarlo.
    AsyncStorage.setItem.mockImplementationOnce(() => Promise.reject(new Error('disco lleno')));
    await expect(guardarMetaSemanal(6)).rejects.toThrow('disco lleno');
    expect(oyente).toHaveBeenCalledWith(6);
    expect(await cargarMetaSemanal()).toBe(6);
    expect(await recargarMetaSemanal()).toBe(4);
    expect(oyente).toHaveBeenLastCalledWith(4);
    expect(await cargarMetaSemanal()).toBe(4);
    baja();
  });

  it('recargarMetaSemanal lee lo restaurado y avisa', async () => {
    const oyente = jest.fn();
    const baja = suscribirMetaSemanal(oyente);
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ metaSemanalEntrenos: 7 }));
    expect(await recargarMetaSemanal()).toBe(7);
    expect(oyente).toHaveBeenCalledWith(7);
    baja();
  });

  it('avisa a los suscriptores y deja de avisar al darse de baja', async () => {
    const a = jest.fn();
    const b = jest.fn();
    const bajaA = suscribirMetaSemanal(a);
    const bajaB = suscribirMetaSemanal(b);
    await guardarMetaSemanal(4);
    expect(a).toHaveBeenCalledWith(4);
    expect(b).toHaveBeenCalledWith(4);
    bajaA();
    await guardarMetaSemanal(6);
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenLastCalledWith(6);
    bajaB();
  });
});
