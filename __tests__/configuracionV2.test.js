/**
 * Configuración como pantalla completa (Spec 046, CA-1).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { StyleSheet } from 'react-native';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import PanelConfiguracionLateral from '../src/components/PanelConfiguracionLateral';

jest.mock('../src/services/apiKeyStorage', () => ({
  ...jest.requireActual('../src/services/apiKeyStorage'),
  cargarApiKeyGemini: jest.fn(() => Promise.resolve(null)),
}));
jest.mock('../src/components/SeccionRespaldo', () => () => null);
// Gesture Handler 3 instala enlaces de Worklets en un setImmediate que fallan en Jest: se simula el gesto.
jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const encadenable = () => new Proxy({}, { get: () => () => encadenable() });
  return {
    GestureHandlerRootView: ({ children, style }) => React.createElement(require('react-native').View, { style }, children),
    GestureDetector: ({ children }) => children,
    Gesture: { Pan: encadenable, Tap: encadenable },
  };
});

// Spec 103: la sección de Gemini empieza plegada; los tests que usan sus campos la despliegan antes.
const desplegarGemini = async () => {
  await fireEvent.press(screen.getByRole('button', { name: /^Clave de Gemini\./ }));
};

const PERFIL = {
  nombre: 'Prueba',
  sexo: 'Hombre',
  fechaNacimiento: '1996-05-10',
  alturaCm: 178,
  pesoKgBase: 80,
  fechaInicioEntreno: '2024-02-01',
  objetivo: 'Mantenimiento',
};

describe('CA-1: Configuración v2', () => {
  it('encabezado, secciones y volver', async () => {
    const onCerrar = jest.fn();
    await render(<PanelConfiguracionLateral visible onCerrar={onCerrar} perfilUsuario={PERFIL} />);
    await act(async () => {});
    expect(screen.getByRole('header', { name: 'Configuración' })).toBeTruthy();
    // Spec 251: Sonido, Respaldo y Datos están en «Más opciones».
    await fireEvent.press(screen.getByRole('button', { name: /^Más opciones:/ }));
    ['Perfil', 'Pantalla', 'Sonido', 'Respaldo', 'Datos'].forEach((s) =>
      expect(screen.getByRole('header', { name: s })).toBeTruthy()
    );
    expect(screen.getByRole('button', { name: /^Clave de Gemini\./ })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Cerrar configuración' }));
    await waitFor(() => expect(onCerrar).toHaveBeenCalledTimes(1));
  });
});

describe('Spec 057: badge de almacenamiento seguro', () => {
  it('CA-1 y CA-2: dice «CIFRADA», sin jerga, y la fila permite saltar de línea', async () => {
    await render(<PanelConfiguracionLateral visible onCerrar={jest.fn()} perfilUsuario={PERFIL} />);
    await act(async () => {});
    await desplegarGemini();
    expect(screen.getByText('Cifrada')).toBeTruthy();
    expect(screen.queryByText('HARDWARE-BACKED')).toBeNull();
    const fila = screen.getByTestId('fila-seguridad');
    expect(StyleSheet.flatten(fila.props.style).flexWrap).toBe('wrap');
  });
});

describe('Spec 058: la clave de Gemini sin jerga', () => {
  it('CA-1: textos llanos y ninguna etiqueta accesible con «API»', async () => {
    await render(<PanelConfiguracionLateral visible onCerrar={jest.fn()} perfilUsuario={PERFIL} />);
    await act(async () => {});
    await desplegarGemini();
    ['Sin clave', 'Personal', 'Clave de Gemini', 'Probar y guardar clave', '¿No tienes clave?'].forEach((t) =>
      expect(screen.getAllByText(t).length).toBeGreaterThan(0)
    );
    [/BYOK/, /KEYSTORE/, /API Key/i, /Clave de API/i, /bromatol/i].forEach((r) =>
      expect(screen.queryAllByText(r)).toHaveLength(0)
    );
    expect(screen.queryAllByLabelText(/API/)).toHaveLength(0);
    expect(screen.getByLabelText('Clave de Gemini')).toBeTruthy();
  });
});

describe('Spec 069: «Recalcular mis metas»', () => {
  it('llama a onRecalcularMetas', async () => {
    const onRecalcularMetas = jest.fn();
    await render(<PanelConfiguracionLateral visible onCerrar={jest.fn()} perfilUsuario={PERFIL} onRecalcularMetas={onRecalcularMetas} />);
    await act(async () => {});
    await fireEvent.press(screen.getByRole('button', { name: 'Recalcular mis metas' }));
    expect(onRecalcularMetas).toHaveBeenCalledTimes(1);
  });
});

describe('Spec 075: «Vibraciones»', () => {
  it('el interruptor guarda la preferencia', async () => {
    const pref = require('../src/services/preferenciaHapticos');
    const guardar = jest.spyOn(pref, 'guardarHapticos').mockResolvedValue(false);
    await render(<PanelConfiguracionLateral visible onCerrar={jest.fn()} perfilUsuario={PERFIL} />);
    await act(async () => {});
    await fireEvent.press(screen.getByRole('button', { name: /^Más opciones:/ })); // Spec 251
    const interruptor = screen.getByRole('switch', { name: 'Vibraciones' });
    await act(async () => {
      await fireEvent.press(interruptor); // Spec 105c: la fila es el interruptor
    });
    expect(guardar).toHaveBeenCalledWith(false);
    guardar.mockRestore();
  });
});
