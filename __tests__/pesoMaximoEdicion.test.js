/**
 * Spec 105a (revisión): en edición, `pesoMaximoPrevio` no cuenta el registro que se edita.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import EntrenamientosView from '../src/components/EntrenamientosView';
import { obtenerFechaLocal } from '../src/services/storage';
import { sumarDias } from '../src/utils/tendenciaPeso';

const propsLive = [];
jest.mock('../src/components/LiveModeModal', () => {
  const Real = jest.requireActual('../src/components/LiveModeModal');
  const Simulado = (props) => {
    propsLive.push(props);
    return null;
  };
  return { __esModule: true, ...Real, default: Simulado };
});
jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

const HOY = obtenerFechaLocal();
const reg = (id, fecha, peso) => ({
  id,
  fecha,
  ejercicio: 'Press de banca',
  grupoMuscular: 'Pecho',
  implemento: 'Barra',
  series: 1,
  repeticiones: 5,
  peso,
  seriesDetalle: [{ serie: 1, peso, repeticiones: 5 }],
});

beforeEach(async () => {
  propsLive.length = 0;
  await AsyncStorage.clear();
});

test('editar el registro de 200 kg compara solo con los demás (100 kg)', async () => {
  const lista = [reg('hoy', HOY, 200), reg('antes', sumarDias(HOY, -3), 100)];
  await render(<EntrenamientosView entrenamientos={lista} />);
  await act(async () => {});
  await fireEvent.press(screen.getByRole('button', { name: 'Más opciones de Press de banca' })); // Spec 152: menú «…»
  await fireEvent.press(screen.getByRole('button', { name: 'Editar Press de banca' }));
  await act(async () => {});
  const ultimo = propsLive[propsLive.length - 1];
  expect(ultimo.registroEditando?.id).toBe('hoy');
  expect(ultimo.pesoMaximoPrevio).toBe(100);
});
