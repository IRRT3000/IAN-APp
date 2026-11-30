/**
 * Spec 128 (CA-3): con el onboarding cerrado, cambiar de pestaña no lo redibuja, y la barra se dibuja una vez por
 * cambio como mucho.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { guardarPerfilCompletoUsuario } from '../src/services/storage';

const mockRenders = { onboarding: 0, barra: 0 };
jest.mock('../src/components/onboarding/useEstadoOnboarding', () => {
  const real = jest.requireActual('../src/components/onboarding/useEstadoOnboarding');
  return {
    ...real,
    useEstadoOnboarding: (...args) => {
      mockRenders.onboarding += 1;
      return real.useEstadoOnboarding(...args);
    },
  };
});
jest.mock('../src/utils/useSafeInsets', () => {
  const real = jest.requireActual('../src/utils/useSafeInsets');
  return {
    ...real,
    useSafeInsets: (...args) => {
      const pila = new Error().stack || '';
      if (pila.includes('BarraNavegacionInferior')) mockRenders.barra += 1;
      return real.useSafeInsets(...args);
    },
  };
});
jest.mock('../src/components/heatmap/MonthBlock', () => () => null);
jest.mock('../src/components/SeccionRespaldo', () => () => null);
jest.mock('react-native-gesture-handler', () => {
  const R = require('react');
  const encadenable = () => new Proxy({}, { get: () => () => encadenable() });
  return {
    GestureHandlerRootView: ({ children, style }) => R.createElement(require('react-native').View, { style }, children),
    GestureDetector: ({ children }) => children,
    Gesture: { Pan: encadenable, Tap: encadenable },
  };
});

beforeEach(async () => {
  await AsyncStorage.clear();
  await guardarPerfilCompletoUsuario({
    nombre: 'Ana', sexo: 'Mujer', fechaNacimiento: '1996-05-10', fechaInicioEntreno: '2024-02-01',
    alturaCm: 165, pesoKgBase: 60, pesoKgActual: 60, objetivo: 'Mantenimiento', onboardingCompletado: true,
  });
});

test('cambiar de pestaña no redibuja el onboarding cerrado', async () => {
  const App = require('../App').default;
  await render(<App />);
  await act(async () => {
    await new Promise((r) => setTimeout(r, 30));
  });
  const pestana = (nombre) =>
    screen.getAllByRole('tab').find((t) => (t.props.accessibilityLabel || '').startsWith(nombre));
  mockRenders.onboarding = 0;
  mockRenders.barra = 0;
  const recorrido = ['Entrenos', 'Nutrición', 'Físico', 'Estudio', 'Inicio'];
  for (const p of recorrido) {
    await fireEvent.press(pestana(p));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
  }
  expect(mockRenders.barra).toBeGreaterThan(0);
  expect(mockRenders.onboarding).toBe(0);
  expect(mockRenders.barra).toBeLessThanOrEqual(recorrido.length);
  expect(pestana('Inicio').props.accessibilityState?.selected ?? pestana('Inicio').props['aria-selected']).toBeTruthy();
});
