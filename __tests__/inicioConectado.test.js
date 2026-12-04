/**
 * Spec 076: Inicio con anillos tocables y «Siguiente acción» (CA-2, CA-3, CA-4).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import MenuBienvenida from '../src/components/MenuBienvenida';
import AnilloProgreso, { fraccionAnillo } from '../src/components/base/AnilloProgreso';
import * as storage from '../src/services/storage';
import * as alertas from '../src/utils/alertUtils';
import { STORAGE_KEY_AGUA, guardarMetaNutricion, obtenerFechaLocal } from '../src/services/storage';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

const PERFIL = {
  nombre: 'Ian',
  alturaCm: 180,
  pesoKgActual: 80,
  pesoKgBase: 80,
  sexo: 'Hombre',
  objetivo: 'Mantenimiento',
  fechaNacimiento: '1996-01-01',
  diasEntrenoSemana: 4,
  nivelActividad: 'ligera',
  onboardingCompletado: true,
};

const montar = async (props = {}) => {
  const h = {
    onIrAFitnessTracker: jest.fn(),
    onIrANutricion: jest.fn(),
    onIrAEstudio: jest.fn(),
    onIrAHeatmap: jest.fn(),
    onAbrirConfiguracion: jest.fn(),
    onAbrirEdicionPerfil: jest.fn(),
  };
  await render(
    <MenuBienvenida fechaHoy={obtenerFechaLocal()} datosCargados entrenamientos={[]} resumenAnual={{}} perfilUsuario={PERFIL} {...h} {...props} />
  );
  await act(async () => {});
  return h;
};

beforeEach(async () => {
  await AsyncStorage.clear();
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('Spec 090, CA-5: anillos de ánimo y sueño', () => {
  test('sin registro invitan a anotar (Spec 160); con registro, sus cifras; tocar abre la tarjeta en edición', async () => {
    await montar();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Anotar ánimo' })).toBeTruthy());
    expect(screen.getByRole('button', { name: 'Anotar sueño' })).toBeTruthy();
    expect(within(screen.getByTestId('anillo-celda-animo')).getByText('Anotar')).toBeTruthy();
    expect(within(screen.getByTestId('anillo-celda-sueno')).getByText('Anotar')).toBeTruthy();
    // Spec 301 (CA-2): el check-in ya no sale solo; el anillo de ánimo lo abre.
    await fireEvent.press(screen.getByRole('button', { name: 'Anotar ánimo' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Ánimo: 4 de 5, Bien' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Dormir media hora más' }));
    expect(screen.getByRole('button', { name: 'Ánimo: 4 de 5, Bien. Registrar ánimo y sueño' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sueño: 7 horas. Registrar ánimo y sueño' })).toBeTruthy();
    // Spec 104: el valor y « / meta» van en dos textos bajo el anillo.
    const animo = within(screen.getByTestId('anillo-celda-animo'));
    expect(animo.getByText('4')).toBeTruthy();
    expect(animo.getByText('/ 5')).toBeTruthy();
    const sueno = within(screen.getByTestId('anillo-celda-sueno'));
    expect(sueno.getByText('7')).toBeTruthy();
    expect(sueno.getByText('/ 7 h')).toBeTruthy();
    // Con los dos datos la tarjeta se compacta con «Listo» (Spec 136); el anillo la abre en edición.
    await fireEvent.press(screen.getByRole('button', { name: 'Listo' }));
    expect(screen.queryByRole('radio', { name: 'Ánimo: 4 de 5, Bien' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Ánimo: 4 de 5, Bien. Registrar ánimo y sueño' }));
    expect(screen.getByRole('radio', { name: 'Ánimo: 4 de 5, Bien' })).toBeTruthy();
  });
});

describe('CA-2: anillos tocables', () => {
  test('6 anillos, cada uno lleva a su área; sin el bloque «Hoy» de antes', async () => {
    await guardarMetaNutricion({ modo: 'manual', calorias: 2000, proteinas: 120, carbohidratos: 200, grasas: 60 });
    const h = await montar({ totalEjerciciosHoy: 2, caloriasHoy: 2100, minutosEstudioHoy: 30 });
    await waitFor(() => expect(screen.getByRole('button', { name: /^Agua: .*Abrir Nutrición$/ })).toBeTruthy());
    await fireEvent.press(screen.getByRole('button', { name: 'Entreno: 2 ejercicios. Abrir Entrenos' }));
    expect(h.onIrAFitnessTracker).toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Calorías: 2100 de 2000 kilocalorías. Abrir Nutrición' }));
    await fireEvent.press(screen.getByRole('button', { name: /^Agua: .*Abrir Nutrición$/ }));
    expect(h.onIrANutricion).toHaveBeenCalledTimes(2);
    await fireEvent.press(screen.getByRole('button', { name: 'Estudio: 30 de 60 minutos. Abrir Estudio' }));
    expect(h.onIrAEstudio).toHaveBeenCalled();
    // Entreno (2 ≥ 1) y calorías (2100 ≥ 2000) cumplidos: dos checks.
    expect(screen.getAllByTestId('anillo-cumplido', { includeHiddenElements: true })).toHaveLength(2);
    // Spec 160: ánimo y sueño sin dato se leen «Anotar ánimo» y «Anotar sueño»; siguen siendo 6 anillos.
    expect(screen.getAllByRole('button', { name: /Abrir|Registrar ánimo y sueño$|^Anotar (ánimo|sueño)$/ }).filter((b) => /^(Entreno|Calorías|Agua|Estudio|Ánimo|Sueño):|^Anotar (ánimo|sueño)$/.test(b.props.accessibilityLabel ?? ''))).toHaveLength(6);
    expect(screen.queryByText('HOY')).toBeNull();
  });
});

describe('CA-3: «+ 250 ml» desde la tarjeta', () => {
  const montarConAgua = async () => {
    jest.useFakeTimers({
      doNotFake: ['nextTick', 'queueMicrotask', 'setTimeout', 'clearTimeout', 'setImmediate', 'setInterval', 'clearInterval'],
    });
    jest.setSystemTime(new Date(2026, 10, 28, 18, 0, 0));
    await AsyncStorage.setItem(STORAGE_KEY_AGUA, JSON.stringify({ [obtenerFechaLocal()]: 500 }));
    await guardarMetaNutricion({ modo: 'manual', calorias: 2000, proteinas: 1, carbohidratos: 200, grasas: 60 });
    return montar({ totalEjerciciosHoy: 1, caloriasHoy: 1500, proteinasHoy: 100, datosCargados: true });
  };

  test('suma 250 ml y actualiza el anillo', async () => {
    await montarConAgua();
    const boton = await screen.findByRole('button', { name: '+ 250 ml: sumar un vaso de agua' });
    await act(async () => {
      await fireEvent.press(boton);
    });
    expect((await storage.cargarAgua())[obtenerFechaLocal()]).toBe(750);
    await waitFor(() => expect(screen.getByRole('button', { name: /^Agua: 750 ml de 2,5 L/ })).toBeTruthy());
  });

  test('si falla, avisa y no cambia el agua', async () => {
    const alerta = jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
    jest.spyOn(storage, 'sumarAgua').mockRejectedValue(new Error('disco'));
    await montarConAgua();
    const boton = await screen.findByRole('button', { name: '+ 250 ml: sumar un vaso de agua' });
    await act(async () => {
      await fireEvent.press(boton);
    });
    expect(alerta).toHaveBeenCalledWith('No se pudo guardar el agua', expect.any(String));
    expect(screen.getByRole('button', { name: /^Agua: 500 ml de 2,5 L/ })).toBeTruthy();
  });
});

describe('CA-4: AnilloProgreso', () => {
  test('fracción limitada a 0–1 y check al cumplir', async () => {
    expect(fraccionAnillo(50, 100)).toBe(0.5);
    expect(fraccionAnillo(150, 100)).toBe(1);
    expect(fraccionAnillo(-5, 100)).toBe(0);
    expect(fraccionAnillo(5, 0)).toBe(0);
    const vista = await render(<AnilloProgreso valor={50} meta={100} />);
    expect(screen.queryByTestId('anillo-cumplido', { includeHiddenElements: true })).toBeNull();
    await vista.rerender(<AnilloProgreso valor={100} meta={100} />);
    expect(screen.getByTestId('anillo-cumplido', { includeHiddenElements: true })).toBeTruthy();
  });
});
