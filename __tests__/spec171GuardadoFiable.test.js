/**
 * Spec 171: guardado fiable en Live Mode (doble toque y borrador al pasar al fondo).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import LiveModeModal from '../src/components/LiveModeModal';
import * as alertUtils from '../src/utils/alertUtils';
import { guardarSesionActivaDraft } from '../src/services/storage';
import { __encenderGuardasParaTests } from '../src/utils/guardaToqueFantasma';

jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  guardarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  eliminarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  cargarNotasEjercicio: jest.fn(() => Promise.resolve({})),
}));
jest.mock('../src/services/sonidos', () => ({
  ...jest.requireActual('../src/services/sonidos'),
  reproducirSonido: jest.fn(),
}));

const BANCA = { id: 'e1', nombre: 'Press de banca', grupoMuscular: 'Pecho', implemento: 'Barra' };

let espiaAlerta;
let oyentes;
let espiaAppState;
beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  espiaAlerta = jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
  oyentes = [];
  espiaAppState = jest.spyOn(AppState, 'addEventListener').mockImplementation((evento, fn) => {
    oyentes.push(fn);
    return { remove: jest.fn() };
  });
});
afterEach(() => {
  espiaAlerta.mockRestore();
  espiaAppState.mockRestore();
  __encenderGuardasParaTests(false);
});

const montar = async () => {
  const onTerminar = jest.fn(() => Promise.resolve(true));
  await render(
    <LiveModeModal visible ejercicioActivo={BANCA} onTerminarEjercicio={onTerminar} onDescartarEjercicio={jest.fn()} />
  );
  await screen.findByLabelText('Peso en kilogramos, serie 1');
  return onTerminar;
};

describe('Spec 171', () => {
  test('CA-1: un segundo toque pegado al guardado no vuelve a guardar ni marca error', async () => {
    __encenderGuardasParaTests(true);
    const onTerminar = await montar();
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '60');
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '10');
    const boton = screen.getByRole('button', { name: 'Terminar y guardar ejercicio' });
    await fireEvent.press(boton);
    await fireEvent.press(boton);
    expect(onTerminar).toHaveBeenCalledTimes(1);
    expect(onTerminar.mock.calls[0][0].seriesDetalle[0]).toMatchObject({ peso: 60, repeticiones: 10 });
    expect(screen.queryByText(/repeticiones deben ser al menos 1/)).toBeNull();
  });

  test('CA-2: al pasar al fondo, el borrador pendiente se escribe sin esperar los 350 ms', async () => {
    await montar();
    guardarSesionActivaDraft.mockClear();
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '60');
    expect(guardarSesionActivaDraft).not.toHaveBeenCalled();
    await act(async () => oyentes.forEach((fn) => fn('background')));
    expect(guardarSesionActivaDraft).toHaveBeenCalledTimes(1);
    expect(guardarSesionActivaDraft.mock.calls[0][0].seriesDetalle[0]).toMatchObject({ peso: '60' });
    // Sin nada pendiente, volver al fondo no escribe otra vez.
    await act(async () => oyentes.forEach((fn) => fn('background')));
    expect(guardarSesionActivaDraft).toHaveBeenCalledTimes(1);
  });
});
