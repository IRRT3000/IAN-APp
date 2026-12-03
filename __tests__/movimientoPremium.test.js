/**
 * Spec 075: movimiento sobrio y premium (CA-1 a CA-4).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { AccessibilityInfo, Platform, Text } from 'react-native';
import * as Haptics from 'expo-haptics';
import * as Reanimated from 'react-native-reanimated';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import Pulsable from '../src/components/base/Pulsable';
import Metrica from '../src/components/base/Metrica';
import ContadorAnimado from '../src/components/base/ContadorAnimado';
import BarraProgreso from '../src/components/base/BarraProgreso';
import ConfirmacionGuardado, { DURACION_CONFIRMACION_MS } from '../src/components/base/ConfirmacionGuardado';
import { mostrarConfirmacion } from '../src/utils/confirmacionGuardado';
import { fijarHapticosActivos } from '../src/utils/estadoHapticos';
import { __reiniciarToqueLigeroParaTests } from '../src/services/haptics';
import { __reiniciarMovimientoParaTests } from '../src/utils/movimiento';
import { elegirEnHojaAnotar } from '../test-utils/anotarComida';

const sistemaReduce = (reduce) => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(reduce);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockReturnValue({ remove: jest.fn() });
  jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(reduce);
};

beforeEach(() => {
  __reiniciarMovimientoParaTests?.();
  __reiniciarToqueLigeroParaTests();
  fijarHapticosActivos(true);
  Haptics.selectionAsync.mockClear();
  Platform.OS = 'android';
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  fijarHapticosActivos(true);
});

describe('CA-1: háptico suave al pulsar', () => {
  test('una vez por toque confirmado y nunca dos en menos de 80 ms; empezar a presionar no vibra', async () => {
    sistemaReduce(false);
    let ahora = 1000;
    jest.spyOn(Date, 'now').mockImplementation(() => ahora);
    await render(
      <Pulsable haptico="ligero" accessibilityRole="button" accessibilityLabel="Pulsar" onPress={() => {}}>
        <Text>Pulsar</Text>
      </Pulsable>
    );
    await fireEvent(screen.getByRole('button', { name: 'Pulsar' }), 'press');
    ahora += 50;
    await fireEvent(screen.getByRole('button', { name: 'Pulsar' }), 'press');
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
    ahora += 100;
    await fireEvent(screen.getByRole('button', { name: 'Pulsar' }), 'press');
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(2);
    ahora += 100;
    await fireEvent(screen.getByRole('button', { name: 'Pulsar' }), 'pressIn');
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(2);
  });

  test('con «Vibraciones» apagado o en la web no vibra', async () => {
    sistemaReduce(false);
    await render(
      <Pulsable haptico="ligero" accessibilityRole="button" accessibilityLabel="Pulsar" onPress={() => {}}>
        <Text>Pulsar</Text>
      </Pulsable>
    );
    fijarHapticosActivos(false);
    await fireEvent(screen.getByRole('button', { name: 'Pulsar' }), 'press');
    fijarHapticosActivos(true);
    Platform.OS = 'web';
    __reiniciarToqueLigeroParaTests();
    await fireEvent(screen.getByRole('button', { name: 'Pulsar' }), 'press');
    expect(Haptics.selectionAsync).not.toHaveBeenCalled();
  });
});

describe('CA-2: contador animado', () => {
  test('con «reducir movimiento» pinta el valor final de inmediato', async () => {
    sistemaReduce(true);
    await render(<ContadorAnimado valor={1450} />);
    await act(async () => {});
    expect(screen.getByText('1450')).toBeTruthy();
  });

  test('sin reducir arranca desde 0 y la etiqueta accesible de la métrica lleva el valor final', async () => {
    sistemaReduce(false);
    await render(<Metrica etiqueta="Calorías" valor="1450" unidad="kcal" animar />);
    expect(screen.getByLabelText('Calorías: 1450 kcal')).toBeTruthy();
    expect(screen.getByText('0')).toBeTruthy();
  });

  test('un valor no numérico no se anima', async () => {
    sistemaReduce(false);
    await render(<Metrica etiqueta="Agua" valor="1,25 L" animar />);
    expect(screen.getByText('1,25 L')).toBeTruthy();
  });
});

describe('CA-3: confirmación de guardado', () => {
  test('aparece con el texto, no bloquea y se va a los 1,6 s', async () => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'queueMicrotask'] });
    sistemaReduce(false);
    const vista = await render(<ConfirmacionGuardado insetsBottom={0} />);
    await act(async () => {
      mostrarConfirmacion('Comida guardada');
    });
    expect(screen.getByText('Comida guardada', { includeHiddenElements: true })).toBeTruthy();
    expect(vista.toJSON().props.pointerEvents).toBe('none');
    await act(async () => {
      jest.advanceTimersByTime(DURACION_CONFIRMACION_MS + 10);
    });
    expect(screen.queryByText('Comida guardada', { includeHiddenElements: true })).toBeNull();
  });
});

describe('CA-4: pulso de la barra al cumplir', () => {
  test('pulsa al pasar a cumplida, no al montar ni si sigue cumplida', async () => {
    sistemaReduce(false);
    const secuencia = jest.spyOn(Reanimated, 'withSequence');
    const vista = await render(<BarraProgreso valor={100} meta={100} etiquetaAccesible="X" />);
    await act(async () => {});
    expect(secuencia).not.toHaveBeenCalled();
    await vista.rerender(<BarraProgreso valor={50} meta={100} etiquetaAccesible="X" />);
    await vista.rerender(<BarraProgreso valor={100} meta={100} etiquetaAccesible="X" />);
    expect(secuencia).toHaveBeenCalledTimes(1);
    await vista.rerender(<BarraProgreso valor={120} meta={100} etiquetaAccesible="X" />);
    expect(secuencia).toHaveBeenCalledTimes(1);
  });
});

describe('CA-3: Nutrición muestra la confirmación al guardar a mano', () => {
  test('«Comida guardada»', async () => {
    sistemaReduce(false);
    const AsyncStorage = require('@react-native-async-storage/async-storage');
    await AsyncStorage.clear();
    const NutricionView = require('../src/components/NutricionView').default;
    const perfil = { sexo: 'Hombre', pesoKgActual: 80, alturaCm: 180, fechaNacimiento: '1996-01-01', objetivo: 'Mantenimiento', onboardingCompletado: true };
    await render(
      <>
        <NutricionView perfilUsuario={perfil} />
        <ConfirmacionGuardado insetsBottom={0} />
      </>
    );
    // Spec 293 (CA-7): «Manual» vive en la hoja «Anotar comida».
    await elegirEnHojaAnotar('Manual: registrar comida a mano, sin foto');
    await fireEvent.changeText(await screen.findByLabelText('Nombre del plato, obligatorio'), 'Avena');
    // Spec 102: con calorías (sin ellas la confirmación es «Comida guardada, sin calorías»).
    await fireEvent.changeText(screen.getByLabelText('Calorías en kilocalorías'), '350');
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Guardar en mi día' }));
    });
    expect(await screen.findByText('Comida guardada', { includeHiddenElements: true })).toBeTruthy();
  });
});
