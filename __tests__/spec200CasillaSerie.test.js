/** Spec 200 (casilla visible y pista) y Spec 201 (CA-2: «kg por mancuerna»). */
import '../test-utils/setupComponentes';
import React from 'react';
import { StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import LiveModeModal from '../src/components/LiveModeModal';
import { TOKENS } from '../src/theme/tokens';

jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  guardarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  eliminarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  cargarNotasEjercicio: jest.fn(() => Promise.resolve({})),
}));

const BANCA = { id: 'e1', nombre: 'Press de banca', grupoMuscular: 'Pecho', implemento: 'Barra' };
const CURL = { id: 'e2', nombre: 'Curl martillo con mancuernas', grupoMuscular: 'Brazo', implemento: 'Mancuerna' };
// Spec 309 (CA-8): pista nueva.
const PISTA = 'Toca el número de la serie (1, 2, 3…) al terminarla';

beforeEach(() => AsyncStorage.clear());

const montar = async (props = {}) => {
  await render(<LiveModeModal visible ejercicioActivo={BANCA} onTerminarEjercicio={jest.fn()} onDescartarEjercicio={jest.fn()} {...props} />);
  await screen.findByLabelText('Peso en kilogramos, serie 1');
  await act(async () => {});
};
const casilla = (n) => screen.getByRole('checkbox', { name: `Serie ${n} hecha` });

test('Spec 200: el círculo sin marcar tiene borde de casilla y la pista se va al marcar', async () => {
  await montar();
  // El primer antepasado del «1» con borde es el círculo.
  let nodo = screen.getByText('1');
  while (nodo && StyleSheet.flatten(nodo.props.style)?.borderWidth === undefined) nodo = nodo.parent;
  const estilo = StyleSheet.flatten(nodo.props.style);
  expect(estilo).toMatchObject({ borderWidth: TOKENS.borders.widthFocus, borderColor: TOKENS.colors.borderControl });
  expect(screen.getByText(PISTA)).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '60');
  await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '8');
  await fireEvent.press(casilla(1));
  expect(casilla(1)).toBeChecked();
  expect(screen.queryByText(PISTA)).toBeNull();
});

test('Spec 200: en edición no hay pista', async () => {
  await montar({ registroEditando: { id: 'x', ejercicio: 'Press de banca', implemento: 'Barra', series: 1, repeticiones: 8, peso: 60, seriesDetalle: [{ serie: 1, peso: 60, repeticiones: 8 }], fecha: '2026-12-01' } });
  expect(screen.queryByText(PISTA)).toBeNull();
});

test('Spec 201 (CA-2): cabecera «kg por mancuerna» solo con mancuernas', async () => {
  await montar();
  expect(screen.getByText('Peso (kg)')).toBeTruthy();
  await screen.rerender(<></>);
  await montar({ ejercicioActivo: CURL });
  expect(screen.getByText('kg por mancuerna')).toBeTruthy();
  expect(screen.queryByText('Peso (kg)')).toBeNull();
});
