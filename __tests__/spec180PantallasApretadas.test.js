/**
 * Spec 180: pantallas apretadas. En Estudio, el aviso de día pasado y la meta se desplazan con la lista (R2, F4);
 * en Live Mode, un ejercicio corporal de un plan en casa no enseña la columna de peso (F3).
 * La tarjeta «Rutina terminada» arriba de Entrenos (F5) se prueba en spec139Rutinas.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import EstudioConCrono from '../test-utils/EstudioConCrono';
import LiveModeModal from '../src/components/LiveModeModal';

jest.mock('../src/components/GestionMateriasModal', () => () => null);
jest.mock('../src/components/DetalleSesionEstudioModal', () => () => null);
jest.mock('../src/components/EstadisticasEstudioCard', () => () => null);
jest.mock('../src/utils/useTemporizadorDescanso', () => ({
  useTemporizadorDescanso: () => ({
    activo: false,
    terminado: false,
    restante: 0,
    iniciar: jest.fn(),
    sumar: jest.fn(),
    saltar: jest.fn(),
  }),
}));
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/services/haptics', () => {
  const real = jest.requireActual('../src/services/haptics');
  return Object.fromEntries(Object.keys(real).map((k) => [k, typeof real[k] === 'function' ? jest.fn() : real[k]]));
});

describe('Estudio (R2, F4)', () => {
  test('la fila de la meta va dentro de la lista, no fija arriba', async () => {
    await render(
      <EstudioConCrono
        sesionesExternas={[]}
        materiasExternas={[{ id: 'm1', nombre: 'Cálculo', categoria: 'Escuela' }]}
        datosCargados
        onSesionesActualizadas={jest.fn()}
        onMateriasActualizadas={jest.fn()}
      />
    );
    await act(async () => {});
    const lista = screen.getByTestId('lista-estudio');
    expect(within(lista).getByTestId('fila-meta-estudio')).toBeTruthy();
  });
});

const FLEXION = { id: 'base-pecho-9', nombre: 'Flexiones', grupoMuscular: 'Pecho', implemento: 'Corporal' };
const PRESS = { id: 'e1', nombre: 'Press de banca', grupoMuscular: 'Pecho', implemento: 'Barra' };
const rutina = (nombre, extra = {}) => ({
  id: 'r',
  nombre: 'Casa · Sesión A',
  indice: 0,
  ejercicios: [{ ejercicio: nombre, series: 2, repeticiones: 10, ...extra }],
});
const montarLive = async (ejercicio, rutinaEnCurso, onTerminar = jest.fn(() => Promise.resolve(true)), ultimaSesion = null) => {
  await render(
    <LiveModeModal
      visible
      ejercicioActivo={ejercicio}
      rutinaEnCurso={rutinaEnCurso}
      ultimaSesion={ultimaSesion}
      onTerminarEjercicio={onTerminar}
      onDescartarEjercicio={jest.fn()}
    />
  );
  await screen.findByLabelText('Repeticiones, serie 1');
  await act(async () => {});
};

describe('Live Mode (F3)', () => {
  test('corporal de un plan: sin columna de peso', async () => {
    await montarLive(FLEXION, rutina(FLEXION.nombre, { plan: true }));
    expect(screen.queryByText('Peso (kg)')).toBeNull();
    expect(screen.queryByLabelText('Peso en kilogramos, serie 1')).toBeNull();
  });

  test('corporal fuera de un plan: la columna sigue (lastre)', async () => {
    await montarLive(FLEXION, null);
    expect(screen.getByText('Peso (kg)')).toBeTruthy();
    expect(screen.getByLabelText('Peso en kilogramos, serie 1')).toBeTruthy();
  });

  test('con pesas dentro de un plan: la columna sigue', async () => {
    await montarLive(PRESS, rutina(PRESS.nombre, { plan: true }));
    expect(screen.getByText('Peso (kg)')).toBeTruthy();
  });

  test('con lastre la última vez, en el plan no se rellena ni se guarda un peso oculto', async () => {
    const onTerminar = jest.fn(() => Promise.resolve(true));
    await montarLive(FLEXION, rutina(FLEXION.nombre, { plan: true }), onTerminar, {
      fecha: '2026-11-20',
      series: [
        { peso: 10, repeticiones: 12 },
        { peso: 10, repeticiones: 12 },
      ],
    });
    // El historial está cargado: las reps de la última vez salen en gris.
    expect(screen.getByLabelText('Repeticiones, serie 1').props.placeholder).toBe('12');
    expect(screen.queryByText(/Subir a/)).toBeNull();
    await fireEvent.press(screen.getByTestId('casilla-serie-0'));
    await fireEvent.press(screen.getByRole('button', { name: 'Terminar y guardar ejercicio' }));
    await act(async () => {});
    const guardadas = onTerminar.mock.calls[0][0].seriesDetalle;
    expect(guardadas.length).toBeGreaterThan(0);
    guardadas.forEach((s) => expect(s.peso).toBe(0));
  });
});
