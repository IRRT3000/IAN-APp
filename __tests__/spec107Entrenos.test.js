/**
 * Spec 107 (RF-8, CA-8): la lista del día en Entrenos va en el orden de la sesión.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen } from '@testing-library/react-native';
import EntrenamientosView from '../src/components/EntrenamientosView';
import * as storage from '../src/services/storage';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);

const reg = (id, ejercicio, creadoEn) => ({
  id,
  ejercicio,
  fecha: storage.obtenerFechaLocal(),
  creadoEn,
  grupoMuscular: 'Pierna',
  implemento: 'Barra',
  series: 1,
  repeticiones: 5,
  pesoMaximo: 60,
  seriesDetalle: [{ serie: 1, peso: 60, repeticiones: 5 }],
});

beforeEach(async () => {
  await AsyncStorage.clear();
});

test('CA-8: guardados A y luego B, la lista muestra A antes que B', async () => {
  // El almacén guarda el más nuevo primero: B (guardado después) va delante en la lista cruda.
  const lista = [reg('b', 'Remo con barra', 2000), reg('a', 'Sentadilla trasera', 1000)];
  await render(
    <EntrenamientosView entrenamientos={lista} diasConActividad={[lista[0].fecha]} onEntrenamientosActualizados={jest.fn()} />
  );
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
  const textoLista = JSON.stringify(screen.getByTestId('lista-entrenos').props.data.map((r) => r.ejercicio));
  expect(textoLista).toBe(JSON.stringify(['Sentadilla trasera', 'Remo con barra']));
  const textos = screen.getAllByText(/Sentadilla trasera|Remo con barra/).map((n) => [].concat(n.props.children).join(''));
  expect(textos.findIndex((t) => t.includes('Sentadilla'))).toBeLessThan(textos.findIndex((t) => t.includes('Remo')));
});
