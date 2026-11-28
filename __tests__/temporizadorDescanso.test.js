/**
 * Temporizador de descanso (Spec 031, CA-4).
 */
import '../test-utils/setupComponentes';
import { AppState } from 'react-native';
import { act, renderHook } from '@testing-library/react-native';
import { useTemporizadorDescanso } from '../src/utils/useTemporizadorDescanso';

let oyentesAppState = [];
beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 10, 28, 10, 0, 0) });
  oyentesAppState = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_evento, fn) => {
    oyentesAppState.push(fn);
    return { remove: () => { oyentesAppState = oyentesAppState.filter((f) => f !== fn); } };
  });
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const montar = async (onTerminar = jest.fn()) => {
  const r = await renderHook(() => useTemporizadorDescanso({ onTerminar }));
  return { ...r, onTerminar };
};
const avanzar = async (ms) => act(async () => { jest.advanceTimersByTime(ms); });

describe('useTemporizadorDescanso', () => {
  it('descuenta, termina una vez y se cierra a los 3 s', async () => {
    const { result, onTerminar } = await montar();
    await act(async () => result.current.iniciar(90));
    expect(result.current).toMatchObject({ activo: true, restante: 90 });
    await avanzar(30000);
    expect(result.current.restante).toBe(60);
    await avanzar(60000);
    expect(result.current).toMatchObject({ activo: false, terminado: true });
    expect(onTerminar).toHaveBeenCalledTimes(1);
    await avanzar(3000);
    expect(result.current.terminado).toBe(false);
    await avanzar(10000);
    expect(onTerminar).toHaveBeenCalledTimes(1);
  });

  it('+15 s suma y sin cuenta activa no hace nada', async () => {
    const { result } = await montar();
    await act(async () => result.current.sumar(15));
    expect(result.current.activo).toBe(false);
    await act(async () => result.current.iniciar(60));
    await act(async () => result.current.sumar(15));
    expect(result.current.restante).toBe(75);
  });

  it('saltar detiene sin llamar a onTerminar', async () => {
    const { result, onTerminar } = await montar();
    await act(async () => result.current.iniciar(60));
    await act(async () => result.current.saltar());
    await avanzar(120000);
    expect(result.current.activo).toBe(false);
    expect(onTerminar).not.toHaveBeenCalled();
  });

  it('reiniciar vuelve a la duración completa y cancela el cierre pendiente', async () => {
    const { result } = await montar();
    await act(async () => result.current.iniciar(90));
    await avanzar(50000);
    await act(async () => result.current.iniciar(90));
    expect(result.current.restante).toBe(90);
    await avanzar(90000);
    expect(result.current.terminado).toBe(true);
    await act(async () => result.current.iniciar(60));
    await avanzar(3000);
    expect(result.current).toMatchObject({ activo: true, terminado: false, restante: 57 });
  });

  it('el restante sale de la marca de fin', async () => {
    const { result } = await montar();
    await act(async () => result.current.iniciar(90));
    await act(async () => {
      jest.setSystemTime(Date.now() + 40000);
      jest.advanceTimersByTime(250);
    });
    expect(result.current.restante).toBe(50);
  });

  it('al volver de segundo plano con el fin vencido cierra en silencio', async () => {
    const { result, onTerminar } = await montar();
    await act(async () => result.current.iniciar(60));
    await act(async () => {
      jest.setSystemTime(Date.now() + 120000);
      oyentesAppState.forEach((fn) => fn('active'));
    });
    expect(result.current).toMatchObject({ activo: false, terminado: false });
    expect(onTerminar).not.toHaveBeenCalled();
  });

  it('si el intervalo llega antes que el listener, cierra en silencio', async () => {
    const { result, onTerminar } = await montar();
    await act(async () => result.current.iniciar(60));
    await act(async () => {
      jest.setSystemTime(Date.now() + 120000);
    });
    await avanzar(250);
    expect(result.current).toMatchObject({ activo: false, terminado: false });
    expect(onTerminar).not.toHaveBeenCalled();
  });

  it('en segundo plano el intervalo no termina la cuenta', async () => {
    const { result, onTerminar } = await montar();
    const original = AppState.currentState;
    AppState.currentState = 'background';
    await act(async () => result.current.iniciar(1));
    await avanzar(2000);
    expect(onTerminar).not.toHaveBeenCalled();
    AppState.currentState = original;
  });

  it('al desmontar no quedan timers ni oyentes', async () => {
    const { result, unmount, onTerminar } = await montar();
    const espiaClear = jest.spyOn(global, 'clearInterval');
    await act(async () => result.current.iniciar(60));
    await act(async () => unmount());
    expect(espiaClear).toHaveBeenCalled();
    await avanzar(120000);
    expect(onTerminar).not.toHaveBeenCalled();
    expect(oyentesAppState).toHaveLength(0);
  });
});
