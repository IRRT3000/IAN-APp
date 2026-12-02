/**
 * Spec 116 (B1) en App: `resumenReciente` suma el año anterior en los primeros 21 días de enero, reutiliza el
 * año del mapa si ya es el anterior, y del 22 de enero en adelante el regreso sale de `actividadTotal`.
 * Solo se finge `Date` (los temporizadores son reales).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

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
jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

/* eslint-disable import/first */
import App from '../App';
import * as storage from '../src/services/storage';
/* eslint-enable import/first */

const PERFIL = {
  nombre: 'Ian',
  sexo: 'Hombre',
  fechaNacimiento: '1996-01-01',
  alturaCm: 180,
  pesoKgActual: 80,
  pesoKgBase: 80,
  objetivo: 'Mantenimiento',
  diasEntrenoSemana: 4,
  nivelActividad: 'ligera',
  onboardingCompletado: true,
};

const SIN_FINGIR = [
  'hrtime', 'nextTick', 'performance', 'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame',
  'requestIdleCallback', 'cancelIdleCallback', 'setImmediate', 'clearImmediate', 'setInterval', 'clearInterval',
  'setTimeout', 'clearTimeout',
];

const fijarReloj = (anio, mes, dia) => jest.useFakeTimers({ now: new Date(anio, mes - 1, dia, 10, 0, 0), doNotFake: SIN_FINGIR });

const sembrar = async () => {
  await storage.guardarPerfilCompletoUsuario(PERFIL);
  await AsyncStorage.setItem(
    storage.STORAGE_KEY_COMIDAS,
    JSON.stringify([{ id: 'c1', fecha: '2026-12-30', tipo: 'Almuerzo', nombre: 'Arroz', calorias: 600, proteinas: 20, carbohidratos: 80, grasas: 10 }])
  );
};

const vaciar = async (veces = 4) => {
  for (let i = 0; i < veces; i += 1) await act(async () => {});
};
const aniosPedidos = (espia) => espia.mock.calls.map((c) => c[0]);

beforeEach(async () => {
  await AsyncStorage.clear();
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('Spec 116 (B1): resumenReciente en App', () => {
  test('5 de enero con actividad el 30 de diciembre: la ventana y el regreso la ven', async () => {
    fijarReloj(2027, 1, 5);
    await sembrar();
    const espia = jest.spyOn(storage, 'obtenerResumenAnualHabitos');
    await render(<App />);
    expect(await screen.findByLabelText(/^Tu constancia\. Activo 1 de 7 días desde tu primer registro,/)).toBeTruthy();
    expect(screen.getByTestId('tarjeta-regreso')).toBeTruthy();
    expect(screen.getByText('Llevas 1 día registrado en total')).toBeTruthy();
    expect(aniosPedidos(espia)).toEqual(expect.arrayContaining([2027, 2026]));
  });

  test('5 de enero con el mapa en el año anterior: se reutiliza ese año (sin pedirlo dos veces)', async () => {
    fijarReloj(2027, 1, 5);
    await sembrar();
    const espia = jest.spyOn(storage, 'obtenerResumenAnualHabitos');
    await render(<App />);
    await screen.findByLabelText(/^Tu constancia\. Activo 1 de 7 días desde tu primer registro,/);
    await fireEvent.press(screen.getByRole('button', { name: 'Ver año completo' }));
    await vaciar();
    espia.mockClear();
    await fireEvent.press(screen.getByRole('button', { name: 'Año anterior' }));
    await vaciar();
    expect(screen.getByLabelText('Año 2026')).toBeTruthy();
    // Un refresco: el año actual y el del mapa (2026), que también sirve de año anterior.
    expect(aniosPedidos(espia).sort()).toEqual([2026, 2027]);
    await fireEvent.press(screen.getByRole('tab', { name: /^Inicio/ }));
    await vaciar();
    expect(await screen.findByLabelText(/^Tu constancia\. Activo 1 de 7 días desde tu primer registro,/)).toBeTruthy();
    expect(screen.getByTestId('tarjeta-regreso')).toBeTruthy();
  });

  test('22 de enero: ya no se pide el año anterior, pero el regreso sale de la última actividad del historial', async () => {
    fijarReloj(2027, 1, 22);
    await sembrar();
    const espia = jest.spyOn(storage, 'obtenerResumenAnualHabitos');
    await render(<App />);
    expect(await screen.findByTestId('tarjeta-regreso')).toBeTruthy();
    expect(screen.getByText(/Qué bueno verte de nuevo/)).toBeTruthy();
    // Spec 158: la ventana vive en «Tu constancia».
    expect(screen.queryByLabelText(/^Tu constancia\. Activo/)).toBeNull();
    expect(aniosPedidos(espia)).not.toContain(2026);
  });
});
