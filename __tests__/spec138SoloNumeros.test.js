/**
 * Spec 138: los campos de serie de Live Mode solo aceptan cifras, coma, punto y menos.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import LiveModeModal from '../src/components/LiveModeModal';
import { soloCaracteresNumericos } from '../src/utils/entradaNumerica';
import * as alertUtils from '../src/utils/alertUtils';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  guardarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  eliminarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  cargarSesionActivaDraft: jest.fn(() => Promise.resolve(null)),
  cargarCatalogoPersonalizado: jest.fn(() => Promise.resolve([])),
  cargarNotasEjercicio: jest.fn(() => Promise.resolve({})),
}));

const EJERCICIO = { id: 'e1', nombre: 'Press banca', grupoMuscular: 'Pecho', implemento: 'Barra' };

describe('soloCaracteresNumericos', () => {
  test('quita letras, símbolos y emoji; deja cifras, coma, punto y menos', () => {
    expect(soloCaracteresNumericos('a1b2,5x😀')).toBe('12,5');
    expect(soloCaracteresNumericos('1e2')).toBe('12');
    expect(soloCaracteresNumericos('🔥')).toBe('');
    expect(soloCaracteresNumericos('-80')).toBe('-80');
    expect(soloCaracteresNumericos('−80')).toBe('-80');
    expect(soloCaracteresNumericos('82.5 kg')).toBe('82.5');
    expect(soloCaracteresNumericos(null)).toBe('');
  });
});

describe('Live Mode', () => {
  const peso = () => screen.getByLabelText('Peso en kilogramos, serie 1');
  const reps = () => screen.getByLabelText('Repeticiones, serie 1');
  const montar = async () => {
    const onTerminar = jest.fn(() => Promise.resolve(true));
    await render(
      <LiveModeModal visible ejercicioActivo={EJERCICIO} onTerminarEjercicio={onTerminar} onDescartarEjercicio={jest.fn()} />
    );
    await screen.findByLabelText('Peso en kilogramos, serie 1');
    return onTerminar;
  };
  const terminar = () => fireEvent.press(screen.getByRole('button', { name: 'Terminar y guardar ejercicio' }));

  test('CA-1, CA-2 y CA-4: lo tecleado se filtra', async () => {
    await montar();
    // Spec 159: con letras se interpreta entero; lo que no se entiende deja el campo como estaba.
    await fireEvent.changeText(peso(), 'a1b2,5x😀');
    expect(peso().props.value).toBe('');
    await fireEvent.changeText(peso(), '12,5😀');
    expect(peso().props.value).toBe('12,5');
    await fireEvent.changeText(peso(), '82.5');
    expect(peso().props.value).toBe('82,5');
    await fireEvent.changeText(peso(), '72,555');
    expect(peso().props.value).toBe('72,55');
    await fireEvent.changeText(reps(), '12🔥');
    expect(reps().props.value).toBe('12');
    await fireEvent.changeText(reps(), '1e2');
    expect(reps().props.value).toBe('12');
    await fireEvent.changeText(reps(), '🔥');
    expect(reps().props.value).toBe('');
  });

  test('CA-3: «12,5» en reps y «-80» en el peso siguen sin guardarse', async () => {
    jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
    const onTerminar = await montar();
    await fireEvent.changeText(peso(), '60');
    await fireEvent.changeText(reps(), '12,5');
    expect(reps().props.value).toBe('12,5');
    await terminar();
    expect(onTerminar).not.toHaveBeenCalled();
    await fireEvent.changeText(reps(), '8');
    await fireEvent.changeText(peso(), '-80');
    expect(peso().props.value).toBe('-80');
    await terminar();
    expect(onTerminar).not.toHaveBeenCalled();
  });
});
