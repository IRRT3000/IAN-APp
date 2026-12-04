/** Specs 234 y 236 (ronda 12): ± junto a su serie en la web y foco tras «Saltar» y «Deshacer». */
import '../test-utils/setupComponentes';
import React from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import LiveModeModal from '../src/components/LiveModeModal';
import { enfocarPorEtiquetaDiferido } from '../src/utils/focoRespaldo';

jest.mock('../src/components/CalculadoraPesoModal', () => () => null);

const BANCA = { id: 'e1', nombre: 'Press de banca', grupoMuscular: 'Pecho', implemento: 'Barra' };
const RUTINA = { id: 'r1', nombre: 'Prueba', indice: 0, ejercicios: [{ nombre: 'Press de banca', series: 3, repeticiones: 8 }] };
const peso = (n) => screen.getByLabelText(`Peso en kilogramos, serie ${n}`);
const reps = (n) => screen.getByLabelText(`Repeticiones, serie ${n}`);

describe('Spec 234: en la web los ± van bajo su serie', () => {
  const original = Platform.OS;
  beforeEach(async () => {
    await AsyncStorage.clear();
    Platform.OS = 'web';
  });
  afterEach(() => {
    Platform.OS = original;
  });

  test('CA-1: tras la serie enfocada, ± de peso y de reps de esa serie; pulsar no toca otras', async () => {
    await render(<LiveModeModal visible ejercicioActivo={BANCA} rutinaEnCurso={RUTINA} onTerminarEjercicio={jest.fn()} onDescartarEjercicio={jest.fn()} />);
    await screen.findByLabelText('Peso en kilogramos, serie 1');
    await act(async () => {});
    // Spec 306 (CA-2): sin foco, los ± ya están bajo la primera serie sin marcar.
    expect(screen.getByRole('button', { name: /^\+2,5\s+kg: sumar a la serie 1$/ })).toBeTruthy();
    await fireEvent.changeText(peso(1), '60');
    await fireEvent(peso(1), 'focus');
    await fireEvent(reps(1), 'focus');
    // Tabular por los campos de la misma serie no cambia de serie: siguen los ± de peso y de reps de la 1.
    expect(screen.getByRole('button', { name: /^\+2,5\s+kg: sumar a la serie 1$/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^\+1\s+rep: sumar a la serie 1$/ })).toBeTruthy();
    // Spec 315 (CA-1): van una sola vez bajo la lista, con el rótulo «Serie 1», ya no entre la fila 1 y la 2.
    const json = JSON.stringify(screen.toJSON());
    expect(json.indexOf('sumar a la serie 1')).toBeGreaterThan(json.indexOf('Peso en kilogramos, serie 3'));
    expect(screen.getByText('Serie 1')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: /^\+2,5\s+kg: sumar a la serie 1$/ }));
    expect(peso(1).props.value).toBe('62,5');
    expect(peso(3).props.value).toBe('');
    await fireEvent(peso(2), 'focus');
    expect(screen.queryByRole('button', { name: /sumar a la serie 1$/ })).toBeNull();
    expect(screen.getAllByTestId('ajuste-serie-web')).toHaveLength(1);
  });
});

describe('Spec 236: enfocar por etiqueta', () => {
  const original = Platform.OS;
  afterEach(() => {
    Platform.OS = original;
    delete global.document;
    jest.useRealTimers();
  });

  test('CA-1 y CA-2: en la web enfoca el primer nodo cuya etiqueta empieza así', () => {
    Platform.OS = 'web';
    jest.useFakeTimers();
    const nodo = { focus: jest.fn(), isConnected: true, getClientRects: () => [1], offsetParent: {}, tagName: 'DIV' };
    global.document = { querySelector: jest.fn(() => nodo), activeElement: null };
    enfocarPorEtiquetaDiferido('Serie 2 hecha');
    jest.advanceTimersByTime(350);
    expect(global.document.querySelector).toHaveBeenCalledWith(expect.stringMatching(/^\[aria-label\^="Serie.*hecha"\]$/));
    expect(nodo.focus).toHaveBeenCalled();
  });

  test('CA-3: en nativo no hace nada', () => {
    Platform.OS = 'ios';
    global.document = { querySelector: jest.fn() };
    enfocarPorEtiquetaDiferido('Serie 2 hecha')();
    expect(global.document.querySelector).not.toHaveBeenCalled();
  });
});
