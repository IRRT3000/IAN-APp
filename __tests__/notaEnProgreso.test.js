/**
 * La nota fija del ejercicio (Spec 062) también aparece en su modal de progreso (Spec 065, CA-1).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen } from '@testing-library/react-native';
import ModalProgresoEjercicio from '../src/components/entrenamientos/ModalProgresoEjercicio';
import { guardarNotaEjercicio } from '../src/services/storage';

const reg = (id, ejercicio, fecha, peso) => ({
  id,
  ejercicio,
  fecha,
  grupoMuscular: 'Pecho',
  implemento: 'Barra',
  series: 1,
  repeticiones: 5,
  pesoMaximo: peso,
  seriesDetalle: [{ serie: 1, peso, repeticiones: 5 }],
});

const LISTA = [reg('1', 'Press banca', '2026-11-01', 80), reg('2', 'Remo', '2026-11-02', 60)];
const NOTA = 'Asiento en 4, agarre ancho';

const montar = async (nombre) => {
  await render(<ModalProgresoEjercicio visible nombreEjercicio={nombre} entrenamientos={LISTA} onCerrar={jest.fn()} />);
  // Deja terminar la carga asíncrona de la nota antes de comprobar.
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
};

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('Spec 065 (CA-1): nota en el progreso', () => {
  it('muestra la nota guardada del ejercicio, sin importar mayúsculas', async () => {
    await guardarNotaEjercicio('press banca', NOTA);
    await montar('Press banca');
    expect(await screen.findByLabelText(`Nota: ${NOTA}`)).toBeTruthy();
  });

  it('sin nota no pinta nada', async () => {
    await montar('Press banca');
    expect(screen.queryByLabelText(/^Nota: /)).toBeNull();
  });

  it('otro ejercicio no muestra la nota de Press banca', async () => {
    await guardarNotaEjercicio('Press banca', NOTA);
    await montar('Remo');
    expect(screen.queryByLabelText(`Nota: ${NOTA}`)).toBeNull();
  });
});
