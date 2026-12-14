/**
 * Inicio v2 (Spec 039, CA-1 a CA-3 y CA-5).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MenuBienvenida from '../src/components/MenuBienvenida';
import { PERFIL_USUARIO_BASE, guardarMetaNutricion, obtenerFechaLocal } from '../src/services/storage';
import {
  perfilCompleto,
  resolverMetaParaMostrar,
  useMetaNutricionActiva,
} from '../src/utils/useMetaNutricionActiva';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

const HOY = obtenerFechaLocal();
const PERFIL = {
  nombre: 'Ian',
  alturaCm: 182,
  pesoKgBase: 74,
  sexo: 'Hombre',
  objetivo: 'Mantenimiento',
  fechaNacimiento: '2000-01-01',
  onboardingCompletado: true,
};

const montar = async (props = {}) => {
  const handlers = {
    onIrAFitnessTracker: jest.fn(),
    onIrANutricion: jest.fn(),
    onIrAHeatmap: jest.fn(),
    onAbrirConfiguracion: jest.fn(),
    onAbrirEdicionPerfil: jest.fn(),
  };
  await render(
    <MenuBienvenida fechaHoy={HOY} entrenamientos={[]} resumenAnual={{}} {...handlers} {...props} />
  );
  await act(async () => {});
  return handlers;
};

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('CA-1: Inicio con datos de hoy', () => {
  it('Spec 176 (CA-1): sin entrenos en el historial, «Empezar en casa» abre los planes', async () => {
    await guardarMetaNutricion({ modo: 'manual', calorias: 2800, proteinas: 150, carbohidratos: 300, grasas: 80 });
    const onRegistrar = jest.fn();
    await montar({ perfilUsuario: PERFIL, totalEjerciciosHoy: 0, datosCargados: true, onRegistrar });
    expect(screen.getByText('¿Tu primer entreno? Empieza con un plan en casa, sin material.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Empezar ejercicio' }));
    expect(onRegistrar).toHaveBeenCalledWith('entreno');
    await fireEvent.press(screen.getByRole('button', { name: 'Empezar en casa' }));
    expect(onRegistrar).toHaveBeenCalledWith('planes');
  });
  it('título, métricas del día y un solo acceso «Empezar ejercicio»', async () => {
    await guardarMetaNutricion({ modo: 'manual', calorias: 2800, proteinas: 150, carbohidratos: 300, grasas: 80 });
    // Spec 176: con algún entreno en el historial (sin ninguno, la sugerencia es «Empezar en casa»).
    const previo = [{ id: 'p1', fecha: '2026-11-20', ejercicio: 'Sentadilla', seriesDetalle: [{ peso: 60, repeticiones: 8 }] }];
    const h = await montar({ perfilUsuario: PERFIL, entrenamientos: previo, totalEjerciciosHoy: 0, caloriasHoy: 800, minutosEstudioHoy: 45, datosCargados: true });
    expect(screen.getByRole('header', { name: 'Hola, Ian' })).toBeTruthy();
    expect(screen.getByText(/^[A-ZÁÉÍÓÚ][a-záéíóú]+, \d{1,2} de [a-z]+$/)).toBeTruthy();
    // Los anillos siguen siendo tocables y «Empezar ejercicio» es un acceso rápido de Inicio.
    expect(screen.getByLabelText('Entreno: 0 ejercicios. Abrir Entrenos')).toBeTruthy();
    expect(screen.getByLabelText('Calorías: 800 de 2800 kilocalorías. Abrir Nutrición')).toBeTruthy();
    expect(screen.getByLabelText('Estudio: 45 de 60 minutos. Abrir Estudio')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Empezar ejercicio' }));
    expect(h.onIrAFitnessTracker).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Registrar comida' })).toBeNull();
    ['Días Activos', 'Días activos', 'EN ESPERA', 'Activo', 'Ver Heatmap Anual Completo', 'PASAPORTE BIOMÉTRICO'].forEach((t) =>
      expect(screen.queryByText(t)).toBeNull()
    );
    expect(screen.queryByText('Completar perfil')).toBeNull();
  });

  it('con meta manual y sin perfil se ve la meta y no se pide completar el perfil', async () => {
    await guardarMetaNutricion({ modo: 'manual', calorias: 2000, proteinas: 120, carbohidratos: 230, grasas: 60 });
    await montar({ perfilUsuario: null, caloriasHoy: 500 });
    expect(screen.getByLabelText('Calorías: 500 de 2000 kilocalorías. Abrir Nutrición')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Completar perfil' })).toBeNull();
  });

  it('con ejercicios hoy la etiqueta usa el singular y conserva el acceso a Entrenos', async () => {
    const h = await montar({ perfilUsuario: PERFIL, totalEjerciciosHoy: 1 });
    expect(screen.getByLabelText('Entreno: 1 ejercicio. Abrir Entrenos')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: /^Calorías: .*Abrir Nutrición$/ }));
    expect(h.onIrANutricion).toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Empezar ejercicio' }));
    expect(h.onIrAFitnessTracker).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Aún no entrenas hoy/)).toBeNull();
  });
});

describe('CA-2: sin perfil', () => {
  it('no inventa datos y ofrece completar el perfil', async () => {
    const h = await montar({ perfilUsuario: null, caloriasHoy: 300, datosCargados: true });
    expect(screen.getByRole('header', { name: 'Inicio' })).toBeTruthy();
    expect(screen.getByLabelText('Calorías: 300 kilocalorías. Abrir Nutrición')).toBeTruthy();
    expect(screen.queryByText(/182 cm/)).toBeNull();
    expect(screen.queryByText(/74\.0 kg/)).toBeNull();
    expect(screen.queryByRole('progressbar', { name: 'Calorías frente a la meta' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Completar perfil' }));
    expect(h.onAbrirEdicionPerfil).toHaveBeenCalled();
  });
});

describe('Spec 049: perfil por defecto', () => {
  it('con el perfil por defecto pide completar el perfil y no muestra la meta', async () => {
    const h = await montar({ perfilUsuario: { ...PERFIL_USUARIO_BASE }, caloriasHoy: 400, datosCargados: true });
    expect(screen.getByRole('button', { name: 'Completar perfil' })).toBeTruthy();
    expect(screen.getByLabelText('Calorías: 400 kilocalorías. Abrir Nutrición')).toBeTruthy();
    expect(screen.queryByRole('progressbar', { name: 'Calorías frente a la meta' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Completar perfil' }));
    expect(h.onAbrirEdicionPerfil).toHaveBeenCalled();
  });
});

describe('CA-3: enlaces', () => {
  it('«Ver año» y configuración', async () => {
    const h = await montar({ perfilUsuario: PERFIL });
    await fireEvent.press(screen.getByRole('button', { name: 'Ver año completo' }));
    expect(h.onIrAHeatmap).toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir configuración' }));
    expect(h.onAbrirConfiguracion).toHaveBeenCalled();
  });
});

describe('CA-5: meta para mostrar', () => {
  it('perfilCompleto y resolverMetaParaMostrar', () => {
    expect(perfilCompleto(null)).toBe(false);
    expect(perfilCompleto({ alturaCm: 180 })).toBe(false);
    expect(perfilCompleto(PERFIL)).toBe(true);
    // Spec 049: el perfil por defecto (sin onboarding) no cuenta como real.
    expect(perfilCompleto({ ...PERFIL, onboardingCompletado: false })).toBe(false);
    expect(perfilCompleto(PERFIL_USUARIO_BASE)).toBe(false);
    expect(resolverMetaParaMostrar(null, { modo: 'auto' })).toBeNull();
    expect(resolverMetaParaMostrar(PERFIL, { modo: 'auto' })).toMatchObject({ modo: 'auto' });
    expect(resolverMetaParaMostrar(null, { modo: 'manual', calorias: 2000 })).toMatchObject({
      modo: 'manual',
      calorias: 2000,
    });
  });

  it('el hook es null mientras carga y luego resuelve la manual', async () => {
    await guardarMetaNutricion({ modo: 'manual', calorias: 2100, proteinas: 140, carbohidratos: 220, grasas: 70 });
    const { result } = await renderHook(() => useMetaNutricionActiva(PERFIL));
    await act(async () => {});
    expect(result.current).toMatchObject({ modo: 'manual', calorias: 2100 });
  });

  it('el hook sin perfil ni meta manual devuelve null', async () => {
    const { result } = await renderHook(() => useMetaNutricionActiva(null));
    await act(async () => {});
    expect(result.current).toBeNull();
  });
});
