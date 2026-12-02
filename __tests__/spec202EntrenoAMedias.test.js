/** Spec 202: Inicio avisa del entreno a medias (CA-1 y CA-3). */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import MenuBienvenida from '../src/components/MenuBienvenida';
import { STORAGE_KEY_META_NUTRICION, STORAGE_KEY_SESION_ACTIVA_DRAFT } from '../src/services/storage';
import { __reiniciarConstanciaParaTests } from '../src/services/constancia';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);
const SecureStore = require('expo-secure-store');

const JUEVES = '2026-12-03';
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

beforeEach(async () => {
  await AsyncStorage.clear();
  SecureStore.__reiniciar();
  __reiniciarConstanciaParaTests();
  await AsyncStorage.setItem(
    STORAGE_KEY_META_NUTRICION,
    JSON.stringify({ modo: 'manual', calorias: 2000, proteinas: 150, carbohidratos: 200, grasas: 60 })
  );
});

afterEach(() => jest.restoreAllMocks());

const vaciar = async () => {
  await act(async () => {});
  await act(async () => {});
  await act(async () => {});
};

const inicio = (onIrAFitnessTracker) => (
  <MenuBienvenida
    fechaHoy={JUEVES}
    entrenamientos={[]}
    resumenAnual={{}}
    perfilUsuario={PERFIL}
    datosCargados
    onIrANutricion={jest.fn()}
    onIrAEstudio={jest.fn()}
    onIrAFitnessTracker={onIrAFitnessTracker}
    onAbrirConfiguracionIA={jest.fn()}
  />
);

test('con borrador, «Sigue tu entreno» y «Seguir» abre Entrenos', async () => {
  await AsyncStorage.setItem(
    STORAGE_KEY_SESION_ACTIVA_DRAFT,
    JSON.stringify({ ejercicio: 'Curl martillo con mancuernas', implemento: 'Mancuerna', seriesDetalle: [] })
  );
  const ir = jest.fn();
  await render(inicio(ir));
  await vaciar();
  expect(screen.getByText('Sigue tu entreno: Curl martillo con mancuernas.')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: /Seguir/ }));
  expect(ir).toHaveBeenCalled();
});

test('sin borrador no aparece', async () => {
  await render(inicio(jest.fn()));
  await vaciar();
  expect(screen.queryByText(/^Sigue tu entreno/)).toBeNull();
});
