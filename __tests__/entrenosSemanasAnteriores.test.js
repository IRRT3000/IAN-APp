/**
 * Entrenos en semanas anteriores (Spec 098, CA-10). Mismo montaje que diasPasados (Spec 051).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import EntrenamientosView from '../src/components/EntrenamientosView';
import * as storage from '../src/services/storage';
import { etiquetaFecha } from '../src/utils/etiquetasFecha';
import { sumarDias } from '../src/utils/tendenciaPeso';
import { usarMiercoles } from '../test-utils/relojFijo';

// El catálogo se sustituye por un botón que elige un ejercicio fijo cuando está abierto.
jest.mock('../src/components/CatalogoEjerciciosModal', () => {
  const { TouchableOpacity, Text } = require('react-native');
  return function CatalogoFalso({ visible, onSeleccionarEjercicio }) {
    if (!visible) return null;
    return (
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Elegir Press banca"
        onPress={() =>
          onSeleccionarEjercicio({ id: 'e1', nombre: 'Press banca', grupoMuscular: 'Pecho', implemento: 'Barra' })
        }
      >
        <Text>Elegir</Text>
      </TouchableOpacity>
    );
  };
});
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  guardarEntrenamiento: jest.fn(),
  guardarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  eliminarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  cargarSesionActivaDraft: jest.fn(() => Promise.resolve(null)),
  cargarCatalogoPersonalizado: jest.fn(() => Promise.resolve([])),
}));
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
  anunciarError: jest.fn(),
}));

const hace = (dias) => sumarDias(storage.obtenerFechaLocal(), -dias);
const radioDia = (fecha) =>
  screen.getByRole('radio', { name: new RegExp(`^${etiquetaFecha(fecha, { conAnio: false })}`) });

// Spec 141: reloj fijo (solo `Date`) en miércoles 2/12/2026: hace 9 días es el lunes 23/11, de la semana anterior.
usarMiercoles();

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe('CA-10: Entrenos en un día de hace 9 días', () => {
  it('añade con esa fecha y la vista sigue en ese día y en esa semana', async () => {
    const fecha = hace(9);
    const legible = etiquetaFecha(fecha, { conAnio: false });
    storage.guardarEntrenamiento.mockResolvedValue([]);
    await render(<EntrenamientosView entrenamientos={[]} diasConActividad={[]} />);
    await act(async () => {});

    await fireEvent.press(screen.getByRole('button', { name: 'Semana anterior' }));
    await fireEvent.press(radioDia(fecha));
    expect(screen.getByText(`Viendo el ${legible}`)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: `Añadir ejercicio al ${legible}` }));
    await fireEvent.press(screen.getByRole('button', { name: 'Elegir Press banca' }));
    expect(await screen.findByText(`Registrando el ${legible}`)).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '60');
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '10');
    await fireEvent.press(screen.getByRole('button', { name: 'Terminar y guardar ejercicio' }));

    await waitFor(() => expect(storage.guardarEntrenamiento).toHaveBeenCalledTimes(1));
    expect(storage.guardarEntrenamiento).toHaveBeenCalledWith(expect.objectContaining({ fecha }));
    expect(screen.getByText(`Viendo el ${legible}`)).toBeTruthy();
    expect(radioDia(fecha)).toBeChecked();
    expect(screen.getByRole('button', { name: 'Semana siguiente' })).not.toBeDisabled();
  });

  it('un borrador de hace 9 días coloca la vista en esa fecha al guardar', async () => {
    const fecha = hace(9);
    const legible = etiquetaFecha(fecha, { conAnio: false });
    const borrador = {
      ejercicio: 'Press banca',
      fecha,
      seriesDetalle: [{ serie: 1, peso: '40', repeticiones: '5' }],
    };
    storage.cargarSesionActivaDraft.mockResolvedValueOnce(borrador).mockResolvedValueOnce(borrador);
    storage.guardarEntrenamiento.mockResolvedValue([]);
    await render(<EntrenamientosView entrenamientos={[]} diasConActividad={[]} />);
    expect(radioDia(hace(0))).toBeChecked();
    await fireEvent.press(await screen.findByRole('button', { name: /^Seguir con Press/ }));
    expect(await screen.findByText(`Registrando el ${legible}`)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Terminar y guardar ejercicio' }));
    await waitFor(() =>
      expect(storage.guardarEntrenamiento).toHaveBeenCalledWith(expect.objectContaining({ fecha }))
    );
    expect(screen.getByText(`Viendo el ${legible}`)).toBeTruthy();
    expect(radioDia(fecha)).toBeChecked();
  });

  it('un borrador fuera del límite de 52 semanas no mueve la vista', async () => {
    const fecha = hace(7 * 52 + 7);
    const borrador = {
      ejercicio: 'Press banca',
      fecha,
      seriesDetalle: [{ serie: 1, peso: '40', repeticiones: '5' }],
    };
    storage.cargarSesionActivaDraft.mockResolvedValueOnce(borrador).mockResolvedValueOnce(borrador);
    storage.guardarEntrenamiento.mockResolvedValue([]);
    await render(<EntrenamientosView entrenamientos={[]} diasConActividad={[]} />);
    await fireEvent.press(await screen.findByRole('button', { name: /^Seguir con Press/ }));
    await fireEvent.press(screen.getByRole('button', { name: 'Terminar y guardar ejercicio' }));
    expect(storage.guardarEntrenamiento).toHaveBeenCalledWith(expect.objectContaining({ fecha }));
    expect(radioDia(hace(0))).toBeChecked();
  });
});
