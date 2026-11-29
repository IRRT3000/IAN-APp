/**
 * Spec 110 (RF-6, CA-6): en la web RNW ya lee `prefers-reduced-motion` (con `matchMedia` y su evento
 * `change`) a través de AccessibilityInfo; aquí se simula AccessibilityInfo y se comprueba que
 * `reducirSistema` y la nota de Configuración siguen a la preferencia, también si cambia con la app abierta.
 * La reproducción en Chromium (emulateMedia reducedMotion) está en tasks.md.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { AccessibilityInfo } from 'react-native';
import { act, render, renderHook, screen } from '@testing-library/react-native';
import SeccionPantalla, { textoSistemaReduce } from '../src/components/configuracion/SeccionPantalla';
import { usePreferenciaMovimiento, __reiniciarMovimientoParaTests } from '../src/utils/movimiento';

let oyente = null;
const simular = (inicial) => {
  oyente = null;
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(inicial);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((evento, fn) => {
    if (evento === 'reduceMotionChanged') oyente = fn;
    return { remove: jest.fn() };
  });
};

afterEach(() => {
  jest.restoreAllMocks();
  __reiniciarMovimientoParaTests();
});

test('con la preferencia del sistema activa al arrancar, reducirSistema es true y sale la nota', async () => {
  simular(true);
  const { result } = await renderHook(() => usePreferenciaMovimiento());
  await act(async () => {});
  expect(result.current.reducirSistema).toBe(true);
  expect(result.current.reducir).toBe(true);
  await render(<SeccionPantalla />);
  await act(async () => {});
  expect(screen.getByText(textoSistemaReduce())).toBeTruthy();
});

test('si la preferencia se activa con la app abierta (evento change de matchMedia), la nota aparece y se va', async () => {
  simular(false);
  await render(<SeccionPantalla />);
  await act(async () => {});
  expect(screen.queryByText(textoSistemaReduce())).toBeNull();
  expect(typeof oyente).toBe('function');
  await act(async () => oyente(true));
  expect(screen.getByText(textoSistemaReduce())).toBeTruthy();
  await act(async () => oyente(false));
  expect(screen.queryByText(textoSistemaReduce())).toBeNull();
});
