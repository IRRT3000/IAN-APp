/** Spec 087, CA-2: servicio de recordatorios con expo-notifications simulado. */
import '../test-utils/setupComponentes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as N from 'expo-notifications';
import { CLAVE_PREFERENCIAS } from '../src/services/sonidos';
import {
  __reiniciarRecordatoriosParaTests,
  activarRecordatorio,
  cambiarHoraRecordatorio,
  cargarRecordatorio,
  desactivarRecordatorio,
  reprogramarRecordatorios,
} from '../src/services/recordatorios';

const datos = () => ({ hoy: '2026-11-28', ahora: new Date(2026, 10, 28, 10), hora: 20, hayActividadHoy: false });
const preferencias = async () => JSON.parse((await AsyncStorage.getItem(CLAVE_PREFERENCIAS)) || '{}');

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  __reiniciarRecordatoriosParaTests();
});

it('activar pide permiso con el canal creado antes (Android 13) y guarda activo', async () => {
  Platform.OS = 'android';
  N.requestPermissionsAsync.mockResolvedValueOnce({ granted: true });
  await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ sonidos: false }));
  expect(await activarRecordatorio()).toBe(true);
  expect(N.setNotificationChannelAsync.mock.invocationCallOrder[0]).toBeLessThan(
    N.requestPermissionsAsync.mock.invocationCallOrder[0]
  );
  expect(await preferencias()).toEqual({ sonidos: false, recordatorioDiario: { activo: true, hora: null } });
  Platform.OS = 'ios';
});

it('permiso denegado → no activa ni programa', async () => {
  expect(await activarRecordatorio()).toBe(false);
  expect((await cargarRecordatorio()).activo).toBe(false);
  expect(await reprogramarRecordatorios(async () => datos())).toBe(false);
  expect(N.scheduleNotificationAsync).not.toHaveBeenCalled();
});

it('reprogramar programa 7 avisos y cancela solo los de IXN que sobran', async () => {
  await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ recordatorioDiario: { activo: true, hora: null } }));
  N.getPermissionsAsync.mockResolvedValue({ granted: true });
  N.getAllScheduledNotificationsAsync.mockResolvedValueOnce([
    { identifier: 'ixn-recordatorio-2026-11-20' },
    { identifier: 'ixn-recordatorio-2026-11-28' },
    { identifier: 'otro-aviso' },
  ]);
  expect(await reprogramarRecordatorios(async () => datos())).toBe(true);
  expect(N.scheduleNotificationAsync).toHaveBeenCalledTimes(7);
  const primero = N.scheduleNotificationAsync.mock.calls[0][0];
  expect(primero).toMatchObject({ identifier: 'ixn-recordatorio-2026-11-28', content: { title: 'IXN' } });
  expect(primero.trigger).toMatchObject({ type: 'date', channelId: 'recordatorios' });
  expect(N.cancelScheduledNotificationAsync.mock.calls).toEqual([['ixn-recordatorio-2026-11-20']]);
  N.getPermissionsAsync.mockReset();
  N.getPermissionsAsync.mockResolvedValue({ granted: false });
});

it('no pide permiso al reprogramar y aborta si se apagó mientras esperaba', async () => {
  await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ recordatorioDiario: { activo: true } }));
  N.getPermissionsAsync.mockResolvedValue({ granted: true });
  const r = reprogramarRecordatorios(async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ recordatorioDiario: { activo: false } }));
    return datos();
  });
  expect(await r).toBe(false);
  expect(N.scheduleNotificationAsync).not.toHaveBeenCalled();
  expect(N.requestPermissionsAsync).not.toHaveBeenCalled();
  N.getPermissionsAsync.mockResolvedValue({ granted: false });
});

it('apagar cancela los avisos de IXN', async () => {
  N.getAllScheduledNotificationsAsync.mockResolvedValueOnce([{ identifier: 'ixn-recordatorio-2026-11-29' }, { identifier: 'x' }]);
  await desactivarRecordatorio();
  expect((await cargarRecordatorio()).activo).toBe(false);
  expect(N.cancelScheduledNotificationAsync.mock.calls).toEqual([['ixn-recordatorio-2026-11-29']]);
});

it('sanea preferencias ajenas y la hora', async () => {
  await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ recordatorioDiario: { activo: 'si', hora: 99 } }));
  expect(await cargarRecordatorio()).toEqual({ activo: false, hora: null });
  expect(await cambiarHoraRecordatorio(7)).toEqual({ activo: false, hora: 7 });
  expect(await cambiarHoraRecordatorio(null)).toEqual({ activo: false, hora: null });
});

it('un fallo del módulo no rompe la cola', async () => {
  await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ recordatorioDiario: { activo: true } }));
  N.getPermissionsAsync.mockRejectedValueOnce(new Error('x'));
  expect(await reprogramarRecordatorios(async () => datos())).toBe(false);
  expect(await cambiarHoraRecordatorio(9)).toEqual({ activo: true, hora: 9 });
});

it('apagado al arrancar: no carga el módulo ni toca avisos', async () => {
  expect(await reprogramarRecordatorios(async () => datos())).toBe(false);
  expect(N.getAllScheduledNotificationsAsync).not.toHaveBeenCalled();
  expect(N.getPermissionsAsync).not.toHaveBeenCalled();
});
