/**
 * Spec 108: cardio enfoca el primer campo con error (RF-3, CA-3, con refs simulados) y el catálogo vacío
 * se anuncia en una región `polite` siempre montada (RF-2, CA-2).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import ModalCardio from '../src/components/entrenamientos/ModalCardio';
import CatalogoEjerciciosModal from '../src/components/CatalogoEjerciciosModal';
import { obtenerFechaLocal } from '../src/services/storage';

// Cada TextInput expone un `focus` que anota su etiqueta (React 19: `ref` llega como prop).
const mockEnfocados = [];
jest.mock('../src/components/base/Texto', () => {
  const React = require('react');
  const RN = jest.requireActual('react-native');
  const real = jest.requireActual('../src/components/base/Texto');
  function TextInputConFoco({ ref, ...props }) {
    React.useImperativeHandle(ref, () => ({ focus: () => mockEnfocados.push(props.accessibilityLabel) }));
    return React.createElement(RN.TextInput, props);
  }
  return { ...real, TextInput: TextInputConFoco };
});
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
  anunciarError: jest.fn(),
}));

beforeEach(() => {
  mockEnfocados.length = 0;
});

describe('CA-3: cardio', () => {
  test('guardar con los minutos vacíos lleva el foco al campo de minutos', async () => {
    await render(<ModalCardio visible fecha={obtenerFechaLocal()} onGuardado={jest.fn()} onCerrar={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(mockEnfocados).toEqual(['Minutos, obligatorio']));
  });

  test('con nombre de otra actividad y minutos mal, va primero al nombre', async () => {
    await render(<ModalCardio visible fecha={obtenerFechaLocal()} onGuardado={jest.fn()} onCerrar={jest.fn()} />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Otra' }));
    await fireEvent.changeText(screen.getByLabelText('Distancia en kilómetros, opcional'), 'abc');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(mockEnfocados).toEqual(['Nombre de la actividad, obligatorio']));
  });
});

describe('CA-2: catálogo sin resultados', () => {
  test('el texto vacío está en una región polite que ya existía con resultados', async () => {
    await render(<CatalogoEjerciciosModal visible onCerrar={jest.fn()} onSeleccionarEjercicio={jest.fn()} />);
    const region = screen.getByTestId('region-catalogo-vacio');
    expect(region.props['aria-live']).toBe('polite');
    expect(region.props.accessibilityLiveRegion).toBe('polite');
    expect(screen.queryByText('No se encontraron ejercicios.')).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Buscar ejercicio o implemento'), 'zzzz ejercicio inexistente');
    const regionDespues = screen.getByTestId('region-catalogo-vacio');
    expect(regionDespues).toHaveTextContent(/No se encontraron ejercicios\./);
    expect(regionDespues.props.role).toBe('status');
  });
});
