/**
 * Medición en Jest (optimización): cuántas vistas nativas (nodos host) monta cada pestaña con el respaldo de 6 meses.
 * Es lo que en Fabric cuesta en el hilo de la interfaz al cambiar de pestaña. Se ejecuta a mano con
 *   npx jest --rootDir . --testRegex "scripts/medicion/vistasPestanas\.gen\.js$"
 */
import '../../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

jest.mock('../../src/components/SeccionRespaldo', () => () => null);
jest.mock('react-native-gesture-handler', () => {
  const R = require('react');
  const encadenable = () => new Proxy({}, { get: () => () => encadenable() });
  return {
    GestureHandlerRootView: ({ children, style }) => R.createElement(require('react-native').View, { style }, children),
    GestureDetector: ({ children }) => children,
    Gesture: { Pan: encadenable, Tap: encadenable },
  };
});
jest.setTimeout(600000);

const PESTANAS = ['Inicio', 'Entrenos', 'Nutrición', 'Físico', 'Estudio'];

const contar = (nodo, porTipo) => {
  if (!nodo || typeof nodo !== 'object') return 0;
  if (Array.isArray(nodo)) return nodo.reduce((a, n) => a + contar(n, porTipo), 0);
  porTipo[nodo.type] = (porTipo[nodo.type] || 0) + 1;
  return 1 + contar(nodo.children, porTipo);
};

test('vistas por pestaña con 6 meses de datos', async () => {
  const respaldo = JSON.parse(fs.readFileSync(path.join(__dirname, '../datos-prueba/respaldo-6-meses.json'), 'utf8'));
  await AsyncStorage.multiSet(Object.entries(respaldo.datos));
  const App = require('../../App').default;
  await render(<App />);
  await act(async () => {
    await new Promise((r) => setTimeout(r, 100));
  });
  const resultado = {};
  for (const p of [...PESTANAS.slice(1), 'Inicio']) {
    const boton = screen.getAllByRole('tab').find((t) => (t.props.accessibilityLabel || '').startsWith(p));
    await fireEvent.press(boton);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 200));
    });
    const porTipo = {};
    const total = contar(screen.toJSON(), porTipo);
    resultado[p] = { total, porTipo: Object.fromEntries(Object.entries(porTipo).sort((a, b) => b[1] - a[1]).slice(0, 8)) };
  }
  console.log(JSON.stringify(resultado, null, 1));
  fs.writeFileSync(path.join(__dirname, 'ultimas-vistas.json'), JSON.stringify(resultado, null, 2));
});
