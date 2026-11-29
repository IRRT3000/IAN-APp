/**
 * Spec 103 (RF-7, CA-11 en Jest): en la web, Escape cierra Configuración; con un diálogo de la app
 * encima (Spec 096), Escape no cierra Configuración (cierra primero el diálogo).
 * `ES_WEB` y `esWeb` se calculan al importar: Platform.OS se fija antes del require y se restaura al final.
 * `document` es un doble mínimo con escuchas de teclado.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { Platform } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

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
const oyentes = {};
let PanelConfiguracionLateral;
let DialogoApp;
let mostrarAlerta;
let reiniciarDialogoParaTests;

const pulsar = (key) =>
  act(async () => {
    [...(oyentes.keydown || [])].forEach((fn) => fn({ key }));
  });

beforeAll(() => {
  Platform.OS = 'web';
  global.document = {
    getElementById: () => null,
    activeElement: null,
    querySelectorAll: () => [],
    addEventListener: (tipo, fn) => {
      oyentes[tipo] = oyentes[tipo] || new Set();
      oyentes[tipo].add(fn);
    },
    removeEventListener: (tipo, fn) => oyentes[tipo]?.delete(fn),
  };
  PanelConfiguracionLateral = require('../src/components/PanelConfiguracionLateral').default;
  DialogoApp = require('../src/components/base/DialogoApp').default;
  mostrarAlerta = require('../src/utils/alertUtils').mostrarAlerta;
  reiniciarDialogoParaTests = require('../src/utils/dialogoApp').reiniciarDialogoParaTests;
});
afterAll(() => {
  Platform.OS = plataformaOriginal;
  delete global.document;
});
afterEach(() => reiniciarDialogoParaTests());

/** Como App: onCerrar pone visible en false. */
function ConPanel({ onCerrar }) {
  const [visible, setVisible] = React.useState(true);
  return (
    <PanelConfiguracionLateral
      visible={visible}
      onCerrar={() => {
        onCerrar();
        setVisible(false);
      }}
      perfilUsuario={{ nombre: 'Prueba' }}
    />
  );
}

test('Escape cierra Configuración (onCerrar) y deja de escuchar al cerrarse', async () => {
  const onCerrar = jest.fn();
  await render(<ConPanel onCerrar={onCerrar} />);
  await act(async () => {});
  await pulsar('Enter');
  expect(onCerrar).not.toHaveBeenCalled();
  await pulsar('Escape');
  await waitFor(() => expect(onCerrar).toHaveBeenCalledTimes(1));
  expect(screen.queryByText('Configuración')).toBeNull();
  await pulsar('Escape');
  expect(onCerrar).toHaveBeenCalledTimes(1);
  expect(oyentes.keydown?.size ?? 0).toBe(0);
});

test('con un diálogo de la app encima, Escape no cierra Configuración', async () => {
  const onCerrar = jest.fn();
  await render(
    <>
      <PanelConfiguracionLateral visible onCerrar={onCerrar} perfilUsuario={{ nombre: 'Prueba' }} />
      <DialogoApp />
    </>
  );
  await act(async () => {});
  await act(async () => {
    mostrarAlerta('¿Borrar todos los datos?', 'Mensaje', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Continuar', style: 'destructive' },
    ]);
  });
  await act(async () => {});
  expect(screen.getByText('¿Borrar todos los datos?')).toBeTruthy();
  await pulsar('Escape');
  expect(onCerrar).not.toHaveBeenCalled();

  // Al cerrarse el diálogo, Configuración vuelve a ser el modal de arriba y Escape la cierra.
  await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
  await act(async () => {
    await new Promise((r) => setTimeout(r, 30));
  });
  expect(screen.queryByText('¿Borrar todos los datos?')).toBeNull();
  await pulsar('Escape');
  await waitFor(() => expect(onCerrar).toHaveBeenCalledTimes(1));
});
