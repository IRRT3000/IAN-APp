/** Spec 087: el hook solo dispara y lee los datos frescos (agua incluida) al reprogramar. */
import '../test-utils/setupComponentes';
import React from 'react';
import { act, render } from '@testing-library/react-native';
import { useRecordatorios } from '../src/utils/useRecordatorios';
import * as servicio from '../src/services/recordatorios';
import * as storage from '../src/services/storage';
import { obtenerFechaLocal } from '../src/utils/dateUtilsLocal';

function Prueba(props) {
  useRecordatorios(props);
  return null;
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(servicio, 'reprogramarRecordatorios').mockImplementation(() => Promise.resolve(true));
  jest.spyOn(storage, 'cargarAgua').mockResolvedValue({ [obtenerFechaLocal()]: 250 });
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

it('no dispara antes de cargar los datos y agrupa los cambios en una reprogramación', async () => {
  const base = { entrenamientos: [], comidas: [], sesionesEstudio: [], version: 0 };
  const { rerender } = await render(<Prueba {...base} datosCargados={false} />);
  await act(async () => jest.advanceTimersByTime(1000));
  expect(servicio.reprogramarRecordatorios).not.toHaveBeenCalled();
  await rerender(<Prueba {...base} datosCargados />);
  await rerender(<Prueba {...base} datosCargados version={1} />);
  await act(async () => jest.advanceTimersByTime(1000));
  expect(servicio.reprogramarRecordatorios).toHaveBeenCalledTimes(1);
  const obtener = servicio.reprogramarRecordatorios.mock.calls[0][0];
  const datos = await obtener({ activo: true, hora: 7 });
  expect(datos).toMatchObject({ hoy: obtenerFechaLocal(), hora: 7, hayActividadHoy: true });
  expect(datos.ahora).toBeInstanceOf(Date);
});

it('Spec 090: un check-in de hoy cuenta como actividad', async () => {
  storage.cargarAgua.mockResolvedValue({});
  const checkin = require('../src/services/checkin');
  jest.spyOn(checkin, 'cargarCheckins').mockResolvedValue({ [obtenerFechaLocal()]: { animo: 3 } });
  const base = { entrenamientos: [], comidas: [], sesionesEstudio: [], version: 0 };
  await render(<Prueba {...base} datosCargados />);
  await act(async () => jest.advanceTimersByTime(1000));
  const obtener = servicio.reprogramarRecordatorios.mock.calls[0][0];
  expect(await obtener({ activo: true, hora: 7 })).toMatchObject({ hayActividadHoy: true });
});
