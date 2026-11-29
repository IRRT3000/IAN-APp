/**
 * Spec 114: «Borrar todo» quita la meta de estudio (RF-1) y «¿Qué significa?» desde Configuración (CA-6).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

jest.mock('expo-file-system', () => {
  class Directory {
    constructor(...partes) {
      this.ruta = partes.join('/');
    }
    get exists() {
      return false;
    }
    delete() {}
    list() {
      return [];
    }
  }
  return { Directory, File: class {}, Paths: { document: 'doc', cache: 'cache' } };
});
jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const encadenable = () => new Proxy({}, { get: () => () => encadenable() });
  return {
    GestureHandlerRootView: ({ children, style }) => React.createElement(require('react-native').View, { style }, children),
    GestureDetector: ({ children }) => children,
    Gesture: { Pan: encadenable, Tap: encadenable },
  };
});
jest.mock('../src/components/SeccionRespaldo', () => () => null);

/* eslint-disable import/first */
import { borrarTodosLosDatos } from '../src/services/borrarTodo';
import { STORAGE_KEY_META_ESTUDIO, cargarMetaEstudio, guardarMetaEstudio } from '../src/services/storage';
import PanelConfiguracionLateral from '../src/components/PanelConfiguracionLateral';
/* eslint-enable import/first */

beforeEach(async () => {
  await AsyncStorage.clear();
});

test('«Borrar todo» quita la meta de estudio y vuelve a 60', async () => {
  await guardarMetaEstudio(30);
  expect(await AsyncStorage.getItem(STORAGE_KEY_META_ESTUDIO)).toBe('30');
  await borrarTodosLosDatos();
  expect(await AsyncStorage.getItem(STORAGE_KEY_META_ESTUDIO)).toBeNull();
  expect(await cargarMetaEstudio()).toBe(60);
});

test('Configuración tiene «Ayuda» con «¿Qué significa?», que abre la hoja encima del panel', async () => {
  await render(<PanelConfiguracionLateral visible onCerrar={jest.fn()} perfilUsuario={null} />);
  await act(async () => {});
  await fireEvent.press(screen.getByRole('button', { name: '¿Qué significa?' }));
  expect(screen.getByRole('header', { name: '¿Qué significa?' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Entendido' }));
  expect(screen.queryByRole('header', { name: '¿Qué significa?' })).toBeNull();
});
