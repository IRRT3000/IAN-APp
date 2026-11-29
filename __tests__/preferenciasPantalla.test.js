/**
 * Spec 103: preferencias de «Pantalla» guardadas (CA-3), «Quitar animaciones» (CA-4) y modales sin
 * animación con «reducir» (CA-5).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { AccessibilityInfo } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, renderHook, screen } from '@testing-library/react-native';
import * as Reanimated from 'react-native-reanimated';
import { CLAVE_PREFERENCIAS } from '../src/services/sonidos';
import {
  cargarPreferenciasPantalla,
  guardarQuitarAnimaciones,
  guardarTamanoTexto,
} from '../src/services/preferenciasPantalla';
import { obtenerEstadoPantalla } from '../src/utils/estadoPantalla';
import {
  ConfigMovimientoReducido,
  __reiniciarMovimientoParaTests,
  usePreferenciaMovimiento,
} from '../src/utils/movimiento';
import ModalAccesible from '../src/components/ModalAccesible';
import HojaRegistro from '../src/components/inicio/HojaRegistro';

/** Simula la preferencia del sistema y devuelve el oyente de cambios. */
const simularSistema = (reduce) => {
  const ref = { oyente: null };
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(reduce);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((evento, fn) => {
    if (evento === 'reduceMotionChanged') ref.oyente = fn;
    return { remove: jest.fn() };
  });
  return ref;
};

beforeEach(async () => {
  await AsyncStorage.clear();
});
afterEach(() => {
  jest.restoreAllMocks();
  __reiniciarMovimientoParaTests();
});

describe('CA-3: guardado de las preferencias', () => {
  test('conserva sonidos, hápticos y descanso ya guardados', async () => {
    await AsyncStorage.setItem(
      CLAVE_PREFERENCIAS,
      JSON.stringify({ sonidos: false, hapticos: false, descansoSegundos: 120 })
    );
    await guardarTamanoTexto('grande');
    await guardarQuitarAnimaciones(true);
    expect(JSON.parse(await AsyncStorage.getItem(CLAVE_PREFERENCIAS))).toEqual({
      sonidos: false,
      hapticos: false,
      descansoSegundos: 120,
      tamanoTexto: 'grande',
      quitarAnimaciones: true,
    });
    expect(obtenerEstadoPantalla()).toEqual({ tamanoTexto: 'grande', quitarAnimaciones: true });
  });

  test('cargar: «gigante» es «normal», quitarAnimaciones solo con true estricto', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ tamanoTexto: 'gigante', quitarAnimaciones: 'true' }));
    expect(await cargarPreferenciasPantalla()).toEqual({ tamanoTexto: 'normal', quitarAnimaciones: false });
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ tamanoTexto: 'muy_grande', quitarAnimaciones: true }));
    expect(await cargarPreferenciasPantalla()).toEqual({ tamanoTexto: 'muy_grande', quitarAnimaciones: true });
  });

  test('JSON roto deja los valores por defecto sin lanzar', async () => {
    await guardarTamanoTexto('grande');
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, '{roto');
    await expect(cargarPreferenciasPantalla()).resolves.toEqual({ tamanoTexto: 'normal', quitarAnimaciones: false });
  });

  test('si la escritura falla, el cambio sigue aplicado y no lanza', async () => {
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValue(new Error('lleno'));
    await expect(guardarTamanoTexto('muy_grande')).resolves.toBe('muy_grande');
    await expect(guardarQuitarAnimaciones(true)).resolves.toBe(true);
    expect(obtenerEstadoPantalla()).toEqual({ tamanoTexto: 'muy_grande', quitarAnimaciones: true });
  });
});

describe('CA-4: «Quitar animaciones»', () => {
  test('con el sistema sin reducir, encenderlo da reducir y ReduceMotion.Always; apagarlo, Never', async () => {
    simularSistema(false);
    const modos = [];
    jest.spyOn(Reanimated, 'ReducedMotionConfig').mockImplementation(({ mode }) => {
      modos.push(mode);
      return null;
    });
    const hook = await renderHook(() => usePreferenciaMovimiento());
    await render(<ConfigMovimientoReducido />);
    await act(async () => {});
    expect(hook.result.current).toEqual({ reducir: false, reducirSistema: false });
    expect(modos.at(-1)).toBe(Reanimated.ReduceMotion.Never);
    await act(async () => {
      await guardarQuitarAnimaciones(true);
    });
    expect(hook.result.current).toEqual({ reducir: true, reducirSistema: false });
    expect(modos.at(-1)).toBe(Reanimated.ReduceMotion.Always);
    await act(async () => {
      await guardarQuitarAnimaciones(false);
    });
    expect(hook.result.current.reducir).toBe(false);
    expect(modos.at(-1)).toBe(Reanimated.ReduceMotion.Never);
  });

  test('con el sistema reduciendo, reducir es true aunque el interruptor esté apagado', async () => {
    simularSistema(true);
    const hook = await renderHook(() => usePreferenciaMovimiento());
    await act(async () => {});
    expect(hook.result.current).toEqual({ reducir: true, reducirSistema: true });
    expect(obtenerEstadoPantalla().quitarAnimaciones).toBe(false);
  });
});

describe('CA-5: modales sin animación con «reducir»', () => {
  // El mock de RN pinta el Modal como un nodo «Modal» con sus props.
  const buscarModal = (nodo) => {
    if (!nodo || typeof nodo !== 'object') return null;
    if (Array.isArray(nodo)) return nodo.map(buscarModal).find(Boolean) ?? null;
    if (nodo.type === 'Modal') return nodo;
    return buscarModal(nodo.children);
  };
  const tipoDelModal = () => buscarModal(screen.toJSON())?.props.animationType;

  test('HojaRegistro (slide) pasa a none con «Quitar animaciones» y vuelve a slide al apagarlo', async () => {
    simularSistema(false);
    await render(<HojaRegistro visible onCerrar={jest.fn()} onElegir={jest.fn()} fechaHoy="2026-11-29" />);
    await act(async () => {});
    expect(tipoDelModal()).toBe('slide');
    await act(async () => {
      await guardarQuitarAnimaciones(true);
    });
    expect(tipoDelModal()).toBe('none');
    await act(async () => {
      await guardarQuitarAnimaciones(false);
    });
    expect(tipoDelModal()).toBe('slide');
  });

  test('un modal fade (como DialogoApp) pasa a none con el sistema reduciendo', async () => {
    simularSistema(true);
    await render(
      <ModalAccesible visible transparent animationType="fade" onRequestClose={jest.fn()}>
        {null}
      </ModalAccesible>
    );
    await act(async () => {});
    expect(tipoDelModal()).toBe('none');
  });

  test('sin reducir pasa el que recibe', async () => {
    simularSistema(false);
    await render(
      <ModalAccesible visible animationType="fade" onRequestClose={jest.fn()}>
        {null}
      </ModalAccesible>
    );
    await act(async () => {});
    expect(tipoDelModal()).toBe('fade');
  });
});
