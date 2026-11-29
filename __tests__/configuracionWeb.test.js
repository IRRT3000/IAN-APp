/**
 * En la web la clave de Gemini no se cifra, y Configuración lo dice así (Spec 058, RF-4; test de la Spec 067, RF-2).
 * `ES_WEB` se calcula al importar el panel: Platform.OS se fija antes del require y se restaura al final.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { Platform } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

jest.mock('../src/services/apiKeyStorage', () => ({
  ...jest.requireActual('../src/services/apiKeyStorage'),
  cargarApiKeyGemini: jest.fn(() => Promise.resolve(null)),
}));
jest.mock('../src/components/SeccionRespaldo', () => () => null);
jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const encadenable = () => new Proxy({}, { get: () => () => encadenable() });
  return {
    GestureHandlerRootView: ({ children, style }) => React.createElement(require('react-native').View, { style }, children),
    GestureDetector: ({ children }) => children,
    Gesture: { Pan: encadenable, Tap: encadenable },
  };
});

const plataformaOriginal = Platform.OS;
let PanelConfiguracionLateral;

beforeAll(() => {
  Platform.OS = 'web';
  PanelConfiguracionLateral = require('../src/components/PanelConfiguracionLateral').default;
});
afterAll(() => {
  Platform.OS = plataformaOriginal;
});

test('dice «EN ESTE NAVEGADOR» y nunca «CIFRADA»', async () => {
  await render(<PanelConfiguracionLateral visible onCerrar={jest.fn()} perfilUsuario={{ nombre: 'Prueba' }} />);
  await act(async () => {});
  // Spec 103: la sección de Gemini empieza plegada.
  await fireEvent.press(screen.getByRole('button', { name: /^Clave de Gemini\./ }));
  expect(screen.getByText('ALMACENAMIENTO LOCAL')).toBeTruthy();
  expect(screen.getByText('EN ESTE NAVEGADOR')).toBeTruthy();
  expect(screen.getByText(/^Tu clave se guarda solo en este navegador/)).toBeTruthy();
  expect(screen.queryByText('CIFRADA')).toBeNull();
  expect(screen.queryByText('ALMACENAMIENTO SEGURO LOCAL')).toBeNull();
});
