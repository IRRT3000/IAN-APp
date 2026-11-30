/**
 * Spec 121 (RF-2, RF-3, CA-3): hoja «Más opciones de la serie N» en la sesión en vivo.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import LiveModeModal from '../src/components/LiveModeModal';
import * as alertUtils from '../src/utils/alertUtils';
import { guardarSesionActivaDraft } from '../src/services/storage';
import { CLAVE_PREFERENCIAS } from '../src/services/sonidos';

const mockIniciar = jest.fn();
jest.mock('../src/utils/useTemporizadorDescanso', () => ({
  useTemporizadorDescanso: () => ({
    activo: false,
    terminado: false,
    restante: 0,
    iniciar: mockIniciar,
    sumar: jest.fn(),
    saltar: jest.fn(),
  }),
}));
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  guardarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  eliminarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  cargarNotasEjercicio: jest.fn(() => Promise.resolve({})),
}));
jest.mock('../src/services/haptics', () => {
  const real = jest.requireActual('../src/services/haptics');
  return Object.fromEntries(Object.keys(real).map((k) => [k, typeof real[k] === 'function' ? jest.fn() : real[k]]));
});
jest.mock('../src/services/sonidos', () => ({
  ...jest.requireActual('../src/services/sonidos'),
  reproducirSonido: jest.fn(),
}));

const BANCA = { id: 'e1', nombre: 'Press de banca', grupoMuscular: 'Pecho', implemento: 'Barra' };
const DOMINADAS = { id: 'e2', nombre: 'Dominadas', grupoMuscular: 'Espalda', implemento: 'Corporal' };

let espiaAlerta;
beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  espiaAlerta = jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
});
afterEach(() => {
  espiaAlerta.mockRestore();
});

const montar = async (props = {}) => {
  const onTerminar = jest.fn(() => Promise.resolve(true));
  await render(
    <LiveModeModal visible ejercicioActivo={BANCA} onTerminarEjercicio={onTerminar} onDescartarEjercicio={jest.fn()} {...props} />
  );
  await screen.findByLabelText('Peso en kilogramos, serie 1');
  await act(async () => {});
  return onTerminar;
};
const pulsar = (name) => fireEvent.press(screen.getByRole('button', { name }));
const hoja = () => screen.getByTestId('hoja-opciones-serie');
const elegirTipo = (nombre) => fireEvent.press(within(hoja()).getByRole('radio', { name: new RegExp(`^${nombre},`) }));
const ultimoDraft = () => guardarSesionActivaDraft.mock.calls.at(-1)?.[0];

describe('CA-3: hoja de opciones', () => {
  test('sustituye a la papelera: hay ⋯ con una sola serie y, fuera de edición, «Eliminar serie 1» (Spec 140)', async () => {
    await montar();
    expect(screen.queryByRole('button', { name: /^Eliminar serie/ })).toBeNull();
    await pulsar('Más opciones de la serie 1');
    expect(screen.getByRole('header', { name: 'Serie 1' })).toBeTruthy();
    expect(within(hoja()).getByRole('button', { name: 'Eliminar serie 1' })).toBeTruthy();
    await pulsar('Listo');
    expect(screen.queryByTestId('hoja-opciones-serie')).toBeNull();
  });

  test('«Calentamiento» pone «C» en el círculo y la etiqueta «Serie 2 hecha, calentamiento»; va al borrador', async () => {
    await montar();
    await pulsar('Agregar serie');
    await pulsar('Más opciones de la serie 2');
    expect(within(hoja()).getByRole('radio', { name: /^Normal,/ })).toBeChecked();
    await elegirTipo('Calentamiento');
    expect(within(hoja()).getByRole('radio', { name: /^Calentamiento, no cuenta/ })).toBeChecked();
    await pulsar('Listo');
    const casilla = screen.getByRole('checkbox', { name: 'Serie 2 hecha, calentamiento' });
    expect(within(casilla).getByText('C')).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Serie 1 hecha' })).toBeTruthy();
    expect(ultimoDraft().seriesDetalle[1].tipo).toBe('calentamiento');
    // Volver a «Normal» quita el campo (nunca se guarda tipo normal).
    await pulsar('Más opciones de la serie 2');
    await elegirTipo('Normal');
    expect('tipo' in ultimoDraft().seriesDetalle[1]).toBe(false);
  });

  test('«Eliminar serie» la quita como la papelera de antes', async () => {
    await montar();
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '60');
    await pulsar('Agregar serie');
    await pulsar('Agregar serie');
    await pulsar('Más opciones de la serie 2');
    await pulsar('Eliminar serie 2');
    expect(screen.queryByTestId('hoja-opciones-serie')).toBeNull();
    expect(screen.queryAllByLabelText(/^Peso en kilogramos, serie \d+$/)).toHaveLength(2);
    expect(screen.getByLabelText('Peso en kilogramos, serie 2').props.value).toBe('60');
  });

  test('sin RPE activado no hay chips de RPE', async () => {
    await montar();
    await pulsar('Más opciones de la serie 1');
    expect(within(hoja()).queryByRole('radio', { name: 'Sin RPE' })).toBeNull();
    expect(within(hoja()).getAllByRole('radio')).toHaveLength(4);
  });

  test('con el RPE activado, elegir 8 muestra «@ 8» en la fila', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ anotarRPE: true }));
    await montar();
    await pulsar('Más opciones de la serie 1');
    const grupo = within(hoja());
    // 4 tipos + «Sin RPE» + 9 valores (6 a 10 de 0,5 en 0,5).
    expect(grupo.getAllByRole('radio')).toHaveLength(14);
    expect(grupo.getByRole('radio', { name: 'Sin RPE' })).toBeChecked();
    await fireEvent.press(grupo.getByRole('radio', { name: '8' }));
    await pulsar('Listo');
    expect(screen.getByText('@ 8')).toBeTruthy();
    expect(ultimoDraft().seriesDetalle[0].rpe).toBe(8);
  });

  test('la asistida solo aparece en peso corporal y pinta «−» delante del peso', async () => {
    await montar();
    await pulsar('Más opciones de la serie 1');
    expect(within(hoja()).queryByText('Ayuda de máquina (asistida)')).toBeNull();
    await pulsar('Listo');
    await screen.unmount();

    await montar({ ejercicioActivo: DOMINADAS });
    await pulsar('Más opciones de la serie 1');
    expect(within(hoja()).getByText('El peso que escribas se resta de tu cuerpo')).toBeTruthy();
    await fireEvent.press(within(hoja()).getByRole('switch', { name: 'Ayuda de máquina (asistida)' }));
    await pulsar('Listo');
    expect(screen.getByText('−', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByLabelText('Peso en kilogramos, serie 1, ayuda que se resta').props.placeholder).toBe('Mi peso');
    expect(ultimoDraft().seriesDetalle[0].asistida).toBe(true);
  });

  test('«Agregar serie» no hereda el tipo, el RPE ni la asistida de la anterior', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ anotarRPE: true }));
    await montar({ ejercicioActivo: DOMINADAS });
    await pulsar('Más opciones de la serie 1');
    await elegirTipo('Al fallo');
    await fireEvent.press(within(hoja()).getByRole('radio', { name: '9' }));
    await fireEvent.press(within(hoja()).getByRole('switch', { name: 'Ayuda de máquina (asistida)' }));
    await pulsar('Listo');
    await pulsar('Agregar serie');
    const nueva = ultimoDraft().seriesDetalle[1];
    expect(nueva).toEqual({ serie: 2, peso: '', repeticiones: '' });
    expect(screen.getByRole('checkbox', { name: 'Serie 1 hecha, al fallo' })).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Serie 2 hecha' })).toBeTruthy();
  });

  test('«Repetir» copia el tipo y la asistida, y el RPE solo si se anota', async () => {
    const ultimaSesion = {
      fecha: '2026-11-20',
      implemento: 'Corporal',
      seriesTodas: [
        { peso: 0, repeticiones: 10, tipo: 'calentamiento' },
        { peso: 20, repeticiones: 8, asistida: true, rpe: 8 },
      ],
      series: [{ peso: 0, repeticiones: 8 }],
    };
    await montar({ ejercicioActivo: DOMINADAS, ultimaSesion });
    expect(screen.getByText('Mi peso × 10 · Mi peso − 20 kg × 8 @ 8')).toBeTruthy();
    await pulsar(/^Repetir las 2 series del/);
    expect(ultimoDraft().seriesDetalle).toEqual([
      { serie: 1, peso: '0', repeticiones: '10', tipo: 'calentamiento' },
      { serie: 2, peso: '20', repeticiones: '8', asistida: true },
    ]);
  });
});

describe('revisión: «hecha» en una fila vacía hereda el tipo y la asistida', () => {
  test('calentamiento de la última vez: la casilla rellena 40 × 10 y queda como calentamiento', async () => {
    const ultimaSesion = {
      fecha: '2026-11-20',
      implemento: 'Barra',
      seriesTodas: [
        { peso: 40, repeticiones: 10, tipo: 'calentamiento', rpe: 6 },
        { peso: 80, repeticiones: 5 },
      ],
      series: [{ peso: 80, repeticiones: 5 }],
    };
    await montar({ ultimaSesion });
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Serie 1 hecha' }));
    const casilla = screen.getByRole('checkbox', { name: 'Serie 1 hecha, calentamiento' });
    expect(casilla).toBeChecked();
    expect(screen.getByLabelText('Peso en kilogramos, serie 1').props.value).toBe('40');
    // El RPE de aquel día no se hereda; `hecha` va al borrador, que la descarta al guardar (Spec 120).
    expect(ultimoDraft().seriesDetalle[0]).toEqual({ serie: 1, peso: '40', repeticiones: '10', tipo: 'calentamiento', hecha: true });
  });

  test('asistida de la última vez: rellena la ayuda y la fila queda asistida', async () => {
    const ultimaSesion = {
      fecha: '2026-11-20',
      implemento: 'Corporal',
      seriesTodas: [{ peso: 20, repeticiones: 8, asistida: true }],
      series: [{ peso: 0, repeticiones: 8 }],
    };
    await montar({ ejercicioActivo: DOMINADAS, ultimaSesion });
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Serie 1 hecha' }));
    expect(screen.getByLabelText('Peso en kilogramos, serie 1, ayuda que se resta').props.value).toBe('20');
    expect(ultimoDraft().seriesDetalle[0].asistida).toBe(true);
  });

  test('una fila con algo escrito no hereda nada', async () => {
    const ultimaSesion = {
      fecha: '2026-11-20',
      seriesTodas: [{ peso: 40, repeticiones: 10, tipo: 'calentamiento' }],
      series: [],
    };
    await montar({ ultimaSesion });
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '60');
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Serie 1 hecha' }));
    expect(screen.getByRole('checkbox', { name: 'Serie 1 hecha' })).toBeChecked();
    expect('tipo' in ultimoDraft().seriesDetalle[0]).toBe(false);
  });
});

describe('B1: edición', () => {
  test('editar un registro con calentamiento y RPE lo guarda con sus 3 series y sus campos', async () => {
    const registro = {
      id: 'r1',
      ejercicio: 'Press de banca',
      implemento: 'Barra',
      fecha: '2026-11-20',
      series: 3,
      seriesDetalle: [
        { serie: 1, peso: 40, repeticiones: 10, tipo: 'calentamiento' },
        { serie: 2, peso: 80, repeticiones: 5, rpe: 8 },
        { serie: 3, peso: 80, repeticiones: 5 },
      ],
    };
    const onTerminar = await montar({ registroEditando: registro });
    // En edición el círculo es texto: «Serie 1, calentamiento».
    expect(screen.getByLabelText('Serie 1, calentamiento')).toBeTruthy();
    expect(screen.getByText('C')).toBeTruthy();
    expect(screen.getByText('@ 8')).toBeTruthy();
    await pulsar('Guardar cambios');
    expect(onTerminar).toHaveBeenCalledWith(
      expect.objectContaining({
        seriesDetalle: [
          { serie: 1, peso: 40, repeticiones: 10, tipo: 'calentamiento' },
          { serie: 2, peso: 80, repeticiones: 5, rpe: 8 },
          { serie: 3, peso: 80, repeticiones: 5 },
        ],
      })
    );
  });
});
