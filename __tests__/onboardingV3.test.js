/**
 * Spec 050: onboarding con una pregunta por pantalla, 6 pasos y «Saltar por ahora».
 * CA-2 (validación por paso y cabecera) y CA-3 (saltar sin guardar; no aparece en edición).
 */
import '../test-utils/setupComponentes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as storage from '../src/services/storage';
import OnboardingBienvenidaModal from '../src/components/OnboardingBienvenidaModal';
import { escribir, rellenarPasoActual } from '../test-utils/altaOnboarding';

// Spec 312 (CA-8d): la cabecera dice «Paso N de M»; aquí se comprueba N con cualquier total.
const AHORA = new Date(2026, 10, 23, 10, 0, 0);

const avanzarTiempo = async () => {
  await act(async () => {
    await jest.runOnlyPendingTimersAsync();
  });
};

const presionarTexto = async (texto) => {
  await fireEvent.press(screen.getByText(texto));
  await avanzarTiempo();
};

const presionarEtiqueta = async (etiqueta) => {
  await fireEvent.press(screen.getByLabelText(etiqueta));
  await avanzarTiempo();
};

const montar = async (props = {}) => {
  const r = await render(<OnboardingBienvenidaModal visible {...props} />);
  await avanzarTiempo();
  return r;
};

let guardado;

// Spec 181: sin el borrador del alta de un test anterior.
beforeEach(async () => {
  await AsyncStorage.clear();
});

beforeEach(() => {
  jest.useFakeTimers({ now: AHORA, doNotFake: ['nextTick', 'queueMicrotask'] });
  jest.spyOn(Math, 'random').mockReturnValue(0.5);
  guardado = jest
    .spyOn(storage, 'guardarPerfilCompletoUsuario')
    .mockImplementation(async (perfil) => ({ ...perfil, id: 'perfil-prueba' }));
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('CA-2: una pregunta por pantalla con validación en su paso', () => {
  test('cada paso muestra su pregunta y la cabecera «PASO N / 11» (Spec 069: 11 pasos con Recomposición)', async () => {
    await montar();
    await presionarTexto('Empezar');
    expect(screen.getByText('¿Cómo te llamas?')).toBeTruthy();
    expect(screen.getByText(/^Paso 1 de \d+$/)).toBeTruthy();

    await presionarTexto('Continuar');
    expect(screen.getByText('¿Cuál es tu sexo?')).toBeTruthy();
    expect(screen.getByText(/^Paso 2 de \d+$/)).toBeTruthy();

    // Spec 095: el sexo ya no viene elegido.
    await rellenarPasoActual();
    await presionarTexto('Continuar');
    expect(screen.getByText('¿Cuándo naciste?')).toBeTruthy();
    expect(screen.getByText(/^Paso 3 de \d+$/)).toBeTruthy();
    expect(screen.getByLabelText(/^Paso 3 de \d+$/)).toBeTruthy();
  });

  test('paso 2 sin sexo válido: sale el error y no avanza', async () => {
    await montar();
    await presionarTexto('Empezar');
    await presionarTexto('Continuar');
    expect(screen.getByText(/^Paso 2 de \d+$/)).toBeTruthy();

    // Spec 095: el sexo empieza sin elegir.
    await presionarTexto('Continuar');

    expect(screen.getByText(/Elige tu sexo/)).toBeTruthy();
    expect(screen.getByText(/^Paso 2 de \d+$/)).toBeTruthy();
    expect(screen.getByText('¿Cuál es tu sexo?')).toBeTruthy();
  });

  test('paso 3 con una edad fuera de rango: sale el error y no avanza', async () => {
    await montar();
    await presionarTexto('Empezar');
    await presionarTexto('Continuar');
    await rellenarPasoActual();
    await presionarTexto('Continuar');
    expect(screen.getByText(/^Paso 3 de \d+$/)).toBeTruthy();

    // Spec 095: 26/11/2016 → 9 años al 2026-11-23 (el año 2016 está en rango; la edad, no).
    await escribir('Día de nacimiento', '26');
    await escribir('Mes de nacimiento', '11');
    await escribir('Año de nacimiento', '2016');
    await presionarTexto('Continuar');

    expect(screen.getByText('Debes tener entre 10 y 100 años.')).toBeTruthy();
    expect(screen.getByText(/^Paso 3 de \d+$/)).toBeTruthy();
    expect(screen.getByText('¿Cuándo naciste?')).toBeTruthy();
    expect(guardado).not.toHaveBeenCalled();
  });
});

describe('CA-3: «Saltar por ahora»', () => {
  test('en la bienvenida cierra sin guardar', async () => {
    const onCerrar = jest.fn();
    await montar({ onCerrar });
    await presionarEtiqueta('Saltar por ahora');
    expect(onCerrar).toHaveBeenCalledTimes(1);
    expect(guardado).not.toHaveBeenCalled();
  });

  test('en la cabecera del asistente cierra sin guardar', async () => {
    const onCerrar = jest.fn();
    await montar({ onCerrar });
    await presionarTexto('Empezar');
    await presionarTexto('Continuar');
    // Spec 244: en los pasos del alta el enlace dice «Más tarde».
    await presionarEtiqueta('Terminar el alta más tarde');
    expect(onCerrar).toHaveBeenCalledTimes(1);
    expect(guardado).not.toHaveBeenCalled();
  });

  test('es un botón con nombre propio', async () => {
    await montar({ onCerrar: jest.fn() });
    const enlace = screen.getByLabelText('Saltar por ahora');
    expect(enlace.props.accessibilityRole).toBe('button');
  });

  test('en modo edición no aparece', async () => {
    const perfilInicial = {
      nombre: 'Prueba',
      sexo: 'Mujer',
      fechaNacimiento: '1995-04-12',
      alturaCm: 165,
      pesoKgBase: 60.5,
      fechaInicioEntreno: '2024-01-15',
      objetivo: 'Definición',
      onboardingCompletado: true,
    };
    await montar({ modoEdicion: true, perfilInicial, onCerrar: jest.fn() });
    expect(screen.getByText(/^Paso 1 de \d+$/)).toBeTruthy();
    expect(screen.queryByLabelText('Saltar por ahora')).toBeNull();
    await presionarTexto('Continuar');
    expect(screen.getByText(/^Paso 2 de \d+$/)).toBeTruthy();
    expect(screen.queryByLabelText('Saltar por ahora')).toBeNull();
  });
});
