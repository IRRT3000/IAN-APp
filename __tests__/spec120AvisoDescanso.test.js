/**
 * Spec 120 (CA-4): aviso de fin de descanso con la pantalla bloqueada. Servicio, hook, preferencia y respaldo,
 * «Borrar todo» y la fila de Configuración.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import * as N from 'expo-notifications';
import {
  ID_AVISO_DESCANSO,
  __reiniciarAvisoDescansoParaTests,
  cancelarAvisoDescanso,
  cargarAvisoDescansoFondo,
  guardarAvisoDescansoFondo,
  programarAvisoDescanso,
} from '../src/services/avisoDescanso';
import { CANAL_RECORDATORIOS } from '../src/services/canalNotificaciones';
import { CANAL_RECORDATORIOS as CANAL_REEXPORTADO, __reiniciarRecordatoriosParaTests } from '../src/services/recordatorios';
import { CLAVE_PREFERENCIAS } from '../src/services/sonidos';
import { useTemporizadorDescanso } from '../src/utils/useTemporizadorDescanso';
import * as respaldo from '../src/services/respaldo';
import SeccionRecordatorios, {
  NOTA_AVISO_DESCANSO,
  TITULO_AVISO_DESCANSO_UI,
} from '../src/components/configuracion/SeccionRecordatorios';
import { mostrarAlerta } from '../src/utils/alertUtils';

jest.mock('../src/utils/alertUtils', () => ({ mostrarAlerta: jest.fn() }));

const osOriginal = Platform.OS;
const vaciar = () => act(async () => {
  for (let i = 0; i < 20; i += 1) await Promise.resolve();
});
/** Avisos vivos según el mock: programados menos cancelados, en orden. */
const avisosVivos = () => {
  const eventos = [
    ...N.scheduleNotificationAsync.mock.invocationCallOrder.map((orden) => ({ orden, tipo: 'programar' })),
    ...N.cancelScheduledNotificationAsync.mock.invocationCallOrder.map((orden) => ({ orden, tipo: 'cancelar' })),
  ].sort((a, b) => a.orden - b.orden);
  // Un solo id: lo que manda es el último evento.
  return eventos.length > 0 && eventos[eventos.length - 1].tipo === 'programar' ? 1 : 0;
};

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  __reiniciarAvisoDescansoParaTests();
  __reiniciarRecordatoriosParaTests();
  N.getPermissionsAsync.mockResolvedValue({ granted: true });
});
afterEach(() => {
  Platform.OS = osOriginal;
});

describe('servicio', () => {
  test('con permiso, programa 90 s con id ixn-descanso, sonido y el canal compartido', async () => {
    expect(await programarAvisoDescanso(90)).toBe(true);
    expect(N.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(N.scheduleNotificationAsync).toHaveBeenCalledWith({
      identifier: ID_AVISO_DESCANSO,
      content: { title: 'Descanso terminado', body: 'Toca para seguir con tu serie.', sound: true },
      trigger: { type: 'timeInterval', seconds: 90, channelId: CANAL_RECORDATORIOS },
    });
    expect(ID_AVISO_DESCANSO).toBe('ixn-descanso');
    expect(CANAL_REEXPORTADO).toBe(CANAL_RECORDATORIOS);
  });

  test('en Android prepara el canal antes de programar', async () => {
    Platform.OS = 'android';
    await programarAvisoDescanso(60);
    expect(N.setNotificationChannelAsync).toHaveBeenCalledWith(CANAL_RECORDATORIOS, expect.any(Object));
    expect(N.setNotificationChannelAsync.mock.invocationCallOrder[0]).toBeLessThan(
      N.scheduleNotificationAsync.mock.invocationCallOrder[0]
    );
  });

  test('sin permiso o con la preferencia apagada: 0 programados y nunca pide permiso', async () => {
    N.getPermissionsAsync.mockResolvedValue({ granted: false });
    expect(await programarAvisoDescanso(90)).toBe(false);
    N.getPermissionsAsync.mockResolvedValue({ granted: true });
    await guardarAvisoDescansoFondo(false);
    expect(await programarAvisoDescanso(90)).toBe(false);
    expect(N.scheduleNotificationAsync).not.toHaveBeenCalled();
    expect(N.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  test('menos de 5 s no se programa y quita el aviso anterior', async () => {
    expect(await programarAvisoDescanso(4)).toBe(false);
    expect(N.scheduleNotificationAsync).not.toHaveBeenCalled();
    await programarAvisoDescanso(60);
    expect(avisosVivos()).toBe(1);
    expect(await programarAvisoDescanso(3)).toBe(false);
    expect(N.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(avisosVivos()).toBe(0);
  });

  test('en la web, 0 llamadas', async () => {
    Platform.OS = 'web';
    expect(await programarAvisoDescanso(90)).toBe(false);
    await cancelarAvisoDescanso();
    expect(N.getPermissionsAsync).not.toHaveBeenCalled();
    expect(N.scheduleNotificationAsync).not.toHaveBeenCalled();
    expect(N.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
  });

  test('cancelar quita el programado y el mostrado', async () => {
    await programarAvisoDescanso(90);
    await cancelarAvisoDescanso();
    expect(N.cancelScheduledNotificationAsync).toHaveBeenCalledWith(ID_AVISO_DESCANSO);
    expect(N.dismissNotificationAsync).toHaveBeenCalledWith(ID_AVISO_DESCANSO);
    expect(avisosVivos()).toBe(0);
  });

  test('B2: programar y cancelar en el mismo tick deja 0 avisos vivos', async () => {
    const p = programarAvisoDescanso(90);
    const c = cancelarAvisoDescanso();
    await Promise.all([p, c]);
    expect(N.scheduleNotificationAsync).not.toHaveBeenCalled();
    expect(avisosVivos()).toBe(0);
  });

  test('B2: un cancelar que llega mientras se programa cancela lo recién programado', async () => {
    let soltar;
    N.scheduleNotificationAsync.mockImplementationOnce(
      () => new Promise((r) => { soltar = () => r('id'); })
    );
    const p = programarAvisoDescanso(90);
    await vaciar();
    expect(N.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    const c = cancelarAvisoDescanso();
    soltar();
    await Promise.all([p, c]);
    expect(avisosVivos()).toBe(0);
  });

  test('B2: dos reprogramaciones seguidas dejan un solo aviso con el restante final', async () => {
    await Promise.all([programarAvisoDescanso(90), programarAvisoDescanso(80), programarAvisoDescanso(95)]);
    expect(N.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(N.scheduleNotificationAsync.mock.calls[0][0].trigger.seconds).toBe(95);
    expect(avisosVivos()).toBe(1);
  });

  test('nunca lanza aunque el módulo falle', async () => {
    N.getPermissionsAsync.mockRejectedValueOnce(new Error('x'));
    await expect(programarAvisoDescanso(90)).resolves.toBe(false);
    N.cancelScheduledNotificationAsync.mockRejectedValueOnce(new Error('x'));
    await expect(cancelarAvisoDescanso()).resolves.toBeUndefined();
  });
});

describe('preferencia y respaldo', () => {
  test('encendida por defecto; se guarda conservando el resto', async () => {
    expect(await cargarAvisoDescansoFondo()).toBe(true);
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ sonidos: false }));
    await guardarAvisoDescansoFondo(false);
    expect(JSON.parse(await AsyncStorage.getItem(CLAVE_PREFERENCIAS))).toEqual({ sonidos: false, avisoDescansoFondo: false });
    expect(await cargarAvisoDescansoFondo()).toBe(false);
  });

  test('viaja en el respaldo y un valor que no es booleano se descarta al restaurar', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ sonidos: false, avisoDescansoFondo: false }));
    const construido = await respaldo.construirRespaldo();
    expect(JSON.parse(construido.datos[CLAVE_PREFERENCIAS]).avisoDescansoFondo).toBe(false);

    const base = { app: respaldo.APP_RESPALDO, version: respaldo.VERSION_RESPALDO, creado: '2026-11-29 10:00', plataforma: 'android', fotos: [] };
    ['no', 1, null].forEach((malo) => {
      const v = respaldo.validarRespaldo({
        ...base,
        datos: { [CLAVE_PREFERENCIAS]: JSON.stringify({ sonidos: false, avisoDescansoFondo: malo }) },
      });
      expect(v.ok).toBe(true);
      expect(JSON.parse(v.datos[CLAVE_PREFERENCIAS])).toEqual({ sonidos: false });
    });
    const bueno = respaldo.validarRespaldo({
      ...base,
      datos: { [CLAVE_PREFERENCIAS]: JSON.stringify({ avisoDescansoFondo: false }) },
    });
    expect(JSON.parse(bueno.datos[CLAVE_PREFERENCIAS])).toEqual({ avisoDescansoFondo: false });
  });
});

describe('hook useTemporizadorDescanso', () => {
  let oyentesAppState = [];
  let espiaAppState;
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 10, 29, 10, 0, 0) });
    oyentesAppState = [];
    espiaAppState = jest.spyOn(AppState, 'addEventListener').mockImplementation((_e, fn) => {
      oyentesAppState.push(fn);
      return { remove: () => { oyentesAppState = oyentesAppState.filter((f) => f !== fn); } };
    });
  });
  afterEach(() => {
    jest.useRealTimers();
    // Solo este espía: restoreAllMocks dejaría sin implementación los mocks de módulo (AsyncStorage, notificaciones).
    espiaAppState.mockRestore();
  });
  const montar = () => renderHook(() => useTemporizadorDescanso({ onTerminar: jest.fn() }));

  test('iniciar programa, +15 s reprograma con el restante y saltar cancela', async () => {
    const { result } = await montar();
    await act(async () => result.current.iniciar(90));
    await vaciar();
    expect(N.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(N.scheduleNotificationAsync.mock.calls[0][0].trigger.seconds).toBe(90);
    await act(async () => { jest.advanceTimersByTime(30000); });
    await act(async () => result.current.sumar(15));
    await vaciar();
    expect(N.scheduleNotificationAsync).toHaveBeenCalledTimes(2);
    expect(N.scheduleNotificationAsync.mock.calls[1][0].trigger.seconds).toBe(75);
    expect(avisosVivos()).toBe(1);
    await act(async () => result.current.saltar());
    await vaciar();
    expect(N.cancelScheduledNotificationAsync).toHaveBeenLastCalledWith(ID_AVISO_DESCANSO);
    expect(avisosVivos()).toBe(0);
  });

  test('terminar con la app abierta cancela', async () => {
    const { result } = await montar();
    await act(async () => result.current.iniciar(60));
    await vaciar();
    await act(async () => { jest.advanceTimersByTime(60250); });
    await vaciar();
    expect(result.current.terminado).toBe(true);
    expect(avisosVivos()).toBe(0);
  });

  test('desmontar cancela', async () => {
    const { result, unmount } = await montar();
    await act(async () => result.current.iniciar(60));
    await vaciar();
    await unmount();
    await vaciar();
    expect(avisosVivos()).toBe(0);
  });

  test('iniciar y saltar en el mismo tick: 0 avisos vivos', async () => {
    const { result } = await montar();
    await act(async () => {
      result.current.iniciar(90);
      result.current.saltar();
    });
    await vaciar();
    expect(avisosVivos()).toBe(0);
  });

  test('sin haber iniciado, saltar no carga nada', async () => {
    const { result } = await montar();
    await act(async () => result.current.saltar());
    await vaciar();
    expect(N.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
    expect(N.getPermissionsAsync).not.toHaveBeenCalled();
  });
});

describe('«Borrar todo»', () => {
  test('llama a cancelarAvisoDescanso y un fallo no rompe el borrado', async () => {
    const aviso = require('../src/services/avisoDescanso');
    const { borrarTodosLosDatos } = require('../src/services/borrarTodo');
    Platform.OS = 'web';
    const espia = jest.spyOn(aviso, 'cancelarAvisoDescanso').mockRejectedValueOnce(new Error('x'));
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ avisoDescansoFondo: false }));
    await borrarTodosLosDatos();
    expect(espia).toHaveBeenCalledTimes(1);
    expect(await AsyncStorage.getItem(CLAVE_PREFERENCIAS)).toBeNull();
    espia.mockRestore();
  });
});

describe('Configuración', () => {
  const montar = async () => {
    await render(<SeccionRecordatorios horaAutomatica={19} onCambio={jest.fn()} />);
    await screen.findByText('Recordatorio diario');
  };

  test('interruptor encendido por defecto, con su nota; apagarlo se guarda', async () => {
    await montar();
    expect(screen.getByText(NOTA_AVISO_DESCANSO)).toBeTruthy();
    expect(NOTA_AVISO_DESCANSO).toBe('Sirve con la pantalla bloqueada. Necesita permiso de notificaciones.');
    const interruptor = screen.getByRole('switch', { name: TITULO_AVISO_DESCANSO_UI });
    expect(interruptor).toBeChecked();
    await fireEvent.press(interruptor);
    expect(screen.getByRole('switch', { name: TITULO_AVISO_DESCANSO_UI })).not.toBeChecked();
    expect(await cargarAvisoDescansoFondo()).toBe(false);
  });

  test('con permiso no sale «Permitir notificaciones»', async () => {
    await montar();
    expect(screen.queryByRole('button', { name: 'Permitir notificaciones' })).toBeNull();
  });

  test('sin permiso sale «Permitir notificaciones», que pide el permiso sin tocar preferencias', async () => {
    N.getPermissionsAsync.mockResolvedValue({ granted: false });
    N.requestPermissionsAsync.mockResolvedValueOnce({ granted: true });
    await montar();
    const antes = await AsyncStorage.getItem(CLAVE_PREFERENCIAS);
    await fireEvent.press(screen.getByRole('button', { name: 'Permitir notificaciones' }));
    await vaciar();
    expect(N.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(await AsyncStorage.getItem(CLAVE_PREFERENCIAS)).toBe(antes);
    expect(screen.queryByRole('button', { name: 'Permitir notificaciones' })).toBeNull();
  });

  test('si lo deniega, avisa', async () => {
    N.getPermissionsAsync.mockResolvedValue({ granted: false });
    await montar();
    await fireEvent.press(screen.getByRole('button', { name: 'Permitir notificaciones' }));
    await vaciar();
    expect(mostrarAlerta).toHaveBeenCalledWith('Sin permiso para avisos', expect.any(String));
  });

  test('en la web la fila no se pinta', async () => {
    Platform.OS = 'web';
    await montar();
    expect(screen.queryByText(NOTA_AVISO_DESCANSO)).toBeNull();
  });
});
