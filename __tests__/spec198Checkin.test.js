/** Spec 198: «¿Cómo estás hoy?» sigue hasta tener ánimo y sueño (CA-1 a CA-3). */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import MenuBienvenida from '../src/components/MenuBienvenida';
import TarjetaCheckin from '../src/components/inicio/TarjetaCheckin';
import { STORAGE_KEY_META_NUTRICION } from '../src/services/storage';
import { __reiniciarConstanciaParaTests } from '../src/services/constancia';
import { STORAGE_KEY_CHECKIN } from '../src/services/checkin';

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

describe('CA-1: Inicio', () => {
  test('con solo el ánimo de hoy la tarjeta sigue y pide el sueño', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_CHECKIN, JSON.stringify({ [JUEVES]: { animo: 4 } }));
    await render(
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
      />
    );
    await vaciar();
    // Spec 301 (CA-2): la tarjeta ya no sale sola; se abre desde la fila «Falta sueño» de «Hoy te falta».
    expect(screen.queryByRole('header', { name: '¿Cómo estás hoy?' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Falta sueño: anotar ánimo y sueño' }));
    expect(screen.getByRole('header', { name: '¿Cómo estás hoy?' })).toBeTruthy();
    expect(screen.getByText('Sin anotar')).toBeTruthy(); // Spec 220
    expect(screen.getByRole('button', { name: 'Dormir media hora más' })).toBeTruthy();
  });
});

describe('CA-2 y CA-3: tarjeta', () => {
  test('títulos según lo que falta y según las áreas', async () => {
    const { rerender } = await render(<TarjetaCheckin checkinHoy={{ animo: 3 }} onGuardar={jest.fn()} />);
    expect(screen.getByRole('header', { name: '¿Cómo estás hoy?' })).toBeTruthy();
    expect(screen.getByText('Sin anotar')).toBeTruthy(); // Spec 220
    await rerender(<TarjetaCheckin checkinHoy={{ suenoHoras: 7 }} onGuardar={jest.fn()} />);
    expect(screen.getByRole('header', { name: 'Falta tu ánimo de hoy' })).toBeTruthy();
    await rerender(<TarjetaCheckin checkinHoy={{ animo: 3 }} onGuardar={jest.fn()} areas={['animo']} />);
    expect(screen.getByRole('header', { name: '¿Cómo estás hoy?' })).toBeTruthy();
    await rerender(<TarjetaCheckin checkinHoy={undefined} onGuardar={jest.fn()} />);
    expect(screen.getByRole('header', { name: '¿Cómo estás hoy?' })).toBeTruthy();
  });

  function ConEstado({ falla = false }) {
    const [hoy, setHoy] = useState({ animo: 4 });
    return (
      <TarjetaCheckin
        checkinHoy={hoy}
        onGuardar={async (c) => {
          if (falla) throw new Error('disco');
          setHoy((p) => ({ ...p, ...c }));
        }}
      />
    );
  }

  test('«Guardado» junto a las horas al guardarlas, y no si falla', async () => {
    await render(<ConEstado />);
    expect(screen.queryByText('Guardado')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Dormir media hora más' }));
    expect(await screen.findByText('Guardado')).toBeTruthy();
    expect(screen.getByText('7 h')).toBeTruthy();
    await screen.rerender(<></>);
    jest.spyOn(require('../src/utils/alertUtils'), 'mostrarAlerta').mockImplementation(() => {});
    await render(<ConEstado falla />);
    await fireEvent.press(screen.getByRole('button', { name: 'Dormir media hora más' }));
    await vaciar();
    expect(screen.queryByText('Guardado')).toBeNull();
  });
});
