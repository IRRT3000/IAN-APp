/** Spec 251: Configuración básica, con «Más opciones» aparte. */
import '../test-utils/setupComponentes';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import PanelConfiguracionLateral from '../src/components/PanelConfiguracionLateral';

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

const PERFIL = { nombre: 'Gaby', sexo: 'Mujer', fechaNacimiento: '2004-05-01', alturaCm: 160, pesoKgBase: 60, objetivo: 'Mantenimiento', onboardingCompletado: true };
const titulos = () => screen.getAllByRole('header').map((h) => h.props.children).filter((t) => typeof t === 'string');
const MAS = { name: /^Más opciones: sonido, vibraciones, esfuerzo, respaldo, informe y borrar datos$/ };

test('CA-1 a CA-4: lo básico al abrir; lo demás, al pulsar «Más opciones», y plegado al reabrir', async () => {
  const { rerender } = await render(<PanelConfiguracionLateral visible onCerrar={jest.fn()} perfilUsuario={PERFIL} />);
  await act(async () => {});
  ['Sonido', 'Entrenos', 'Respaldo', 'Informe y hoja de cálculo', 'Datos'].forEach((t) => expect(titulos()).not.toContain(t));
  const basicos = ['Perfil', 'Pantalla', 'Qué cuenta en tu día', 'Recordatorios', 'Ayuda'];
  expect(titulos().filter((t) => basicos.includes(t))).toEqual(basicos);
  expect(screen.getByRole('button', MAS).props['aria-expanded'] ?? screen.getByRole('button', MAS).props.accessibilityState?.expanded).toBe(false);
  await fireEvent.press(screen.getByRole('button', MAS));
  expect(titulos()).toContain('Respaldo');
  await fireEvent.press(screen.getByRole('button', MAS));
  expect(titulos()).not.toContain('Respaldo');
  await fireEvent.press(screen.getByRole('button', MAS));
  const orden = titulos();
  const despues = ['Ayuda', 'Sonido', 'Entrenos', 'Respaldo', 'Informe y hoja de cálculo', 'Datos'].map((t) => orden.indexOf(t));
  expect(despues.every((i, k) => i >= 0 && (k === 0 || i > despues[k - 1]))).toBe(true);
  await rerender(<PanelConfiguracionLateral visible={false} onCerrar={jest.fn()} perfilUsuario={PERFIL} />);
  await act(async () => {});
  await rerender(<PanelConfiguracionLateral visible onCerrar={jest.fn()} perfilUsuario={PERFIL} />);
  await act(async () => {});
  expect(titulos()).not.toContain('Respaldo');
});
