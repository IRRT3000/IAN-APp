/**
 * Spec 301: ánimo y sueño solo desde «Hoy te falta» o su anillo. El check-in pendiente ya no sale solo como
 * tarjeta del día (CA-1); pedirlo lo abre en edición, como antes (CA-2).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import MenuBienvenida from '../src/components/MenuBienvenida';
import { STORAGE_KEY_META_NUTRICION } from '../src/services/storage';
import { __reiniciarConstanciaParaTests } from '../src/services/constancia';
import { fijarTarjetaDelDia, leerTarjetaDelDia, limpiarTarjetasDelDia } from '../src/utils/tarjetaDelDia';
import * as hook from '../src/utils/useConsejoDelDia';
import * as apiKeyStorage from '../src/services/apiKeyStorage';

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
  limpiarTarjetasDelDia();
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

const inicio = (props = {}) => (
  <MenuBienvenida
    fechaHoy={JUEVES}
    entrenamientos={[]}
    resumenAnual={{}}
    perfilUsuario={PERFIL}
    datosCargados
    onIrANutricion={jest.fn()}
    onIrAEstudio={jest.fn()}
    onIrAFitnessTracker={jest.fn()}
    onAbrirConfiguracionIA={jest.fn()}
    {...props}
  />
);

const sinCheckin = () => {
  expect(screen.queryByTestId('animos')).toBeNull();
  expect(screen.queryByRole('header', { name: '¿Cómo estás hoy?' })).toBeNull();
};

describe('CA-1: pendiente y sin pedirlo, no sale', () => {
  test('con ánimo y sueño pendientes, la tarjeta del día es otra candidata', async () => {
    await render(inicio());
    await vaciar();
    expect(screen.getByRole('button', { name: 'Falta ánimo: anotar ánimo y sueño' })).toBeTruthy();
    sinCheckin();
    expect(screen.getByTestId('boton-consejo-ia')).toBeTruthy();
    expect(leerTarjetaDelDia(JUEVES)).toBe('consejo');
  });

  test('un check-in guardado en la sesión como tarjeta del día no vuelve a salir solo', async () => {
    fijarTarjetaDelDia(JUEVES, 'checkin');
    await render(inicio());
    await vaciar();
    sinCheckin();
    expect(screen.getByTestId('boton-consejo-ia')).toBeTruthy();
  });

  test('sin otra candidata no sale ninguna tarjeta; pedirlo la abre sin «Ver otro consejo» (antes «Otra tarjeta», Spec 312)', async () => {
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue('clave-de-prueba');
    jest
      .spyOn(hook, 'useEstadoConsejoDelDia')
      .mockReturnValue({ consejo: null, cargando: false, sinConexion: false, vacio: true });
    await render(inicio());
    await vaciar();
    sinCheckin();
    expect(screen.queryByText('Consejo del día')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Falta ánimo: anotar ánimo y sueño' }));
    expect(screen.getByTestId('animos')).toBeTruthy();
    expect(screen.queryByText('Ver otro consejo')).toBeNull();
  });
});

describe('CA-2: pedirlo lo abre en edición', () => {
  test('la fila «Falta ánimo…» de «Hoy te falta»', async () => {
    await render(inicio());
    await vaciar();
    sinCheckin();
    await fireEvent.press(screen.getByRole('button', { name: 'Falta ánimo: anotar ánimo y sueño' }));
    expect(screen.getByTestId('animos')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Ánimo: 4 de 5, Bien' })).toBeTruthy();
    // «Ver otro consejo» (antes «Otra tarjeta», Spec 312) la quita y vuelve a la del día.
    await fireEvent.press(screen.getByText('Ver otro consejo'));
    sinCheckin();
    expect(screen.getByTestId('boton-consejo-ia')).toBeTruthy();
  });

  test('el anillo de ánimo', async () => {
    await render(inicio());
    await vaciar();
    sinCheckin();
    await fireEvent.press(screen.getByRole('button', { name: 'Anotar ánimo' }));
    expect(screen.getByTestId('animos')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Ánimo: 4 de 5, Bien' })).toBeTruthy();
  });
});
