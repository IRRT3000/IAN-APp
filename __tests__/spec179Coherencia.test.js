/**
 * Spec 179: coherencia tras la ronda 2 de testers.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import HojaRegistro from '../src/components/inicio/HojaRegistro';
import EntrenamientosView from '../src/components/EntrenamientosView';
import { guardarPestanasOcultas, recargarPestanas } from '../src/services/preferenciaPestanas';
import { obtenerFechaLocal } from '../src/services/storage';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);

const HOY = obtenerFechaLocal();

beforeEach(async () => {
  await AsyncStorage.clear();
  await recargarPestanas();
});

describe('R1 (CA-1): «Registrar» no ofrece pestañas ocultas', () => {
  const montar = async () => {
    await render(<HojaRegistro visible fechaHoy={HOY} onCerrar={jest.fn()} onElegir={jest.fn()} />);
    await act(async () => {});
  };

  test('con todas visibles salen comida, entreno, peso y estudio', async () => {
    await montar();
    ['Comida', 'Entreno', 'Peso', 'Estudio'].forEach((t) =>
      expect(screen.getByRole('button', { name: new RegExp(`^${t}: `) })).toBeTruthy()
    );
  });

  test('con Estudio y Físico ocultas no salen sus filas', async () => {
    await guardarPestanasOcultas(['estudio', 'fisico']);
    await montar();
    expect(screen.queryByRole('button', { name: /^Estudio: / })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Peso: / })).toBeNull();
    expect(screen.getByRole('button', { name: /^Comida: / })).toBeTruthy();
  });
});

describe('F2 (CA-3): Entrenos vacío sin historial ofrece los planes en casa', () => {
  test('sin ningún entreno sale «Ver planes en casa» y abre la lista de rutinas; con historial no', async () => {
    await render(<EntrenamientosView entrenamientos={[]} onEntrenamientosActualizados={jest.fn()} />);
    await act(async () => {});
    await fireEvent.press(screen.getByRole('button', { name: 'Ver planes en casa' }));
    await act(async () => {});
    expect(screen.getByText(/Empiezo de cero/)).toBeTruthy();
    await screen.unmount();
    const previo = [{ id: 'p', fecha: '2026-11-01', ejercicio: 'Sentadilla', seriesDetalle: [{ peso: 40, repeticiones: 8 }] }];
    await render(<EntrenamientosView entrenamientos={previo} onEntrenamientosActualizados={jest.fn()} />);
    await act(async () => {});
    expect(screen.queryByRole('button', { name: 'Ver planes en casa' })).toBeNull();
  });
});
