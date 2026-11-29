/**
 * Nota fija por ejercicio en Live Mode (Spec 062, CA-3).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import LiveModeModal from '../src/components/LiveModeModal';
import * as storage from '../src/services/storage';
import { anunciar } from '../src/utils/accesibilidad';
import { mostrarAlerta } from '../src/utils/alertUtils';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  guardarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  eliminarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  cargarSesionActivaDraft: jest.fn(() => Promise.resolve(null)),
  cargarCatalogoPersonalizado: jest.fn(() => Promise.resolve([])),
  cargarNotasEjercicio: jest.fn(() => Promise.resolve({})),
  guardarNotaEjercicio: jest.fn(),
}));
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
  anunciarError: jest.fn(),
}));
jest.mock('../src/utils/alertUtils', () => ({
  ...jest.requireActual('../src/utils/alertUtils'),
  mostrarAlerta: jest.fn(),
}));

const EJERCICIO = { id: 'e1', nombre: 'Press banca', grupoMuscular: 'Pecho', implemento: 'Barra' };
const NOTA = (texto) => ({ 'press banca': { texto, actualizada: storage.obtenerFechaLocal() } });

const montarLive = (props = {}) =>
  render(
    <LiveModeModal
      visible
      ejercicioActivo={EJERCICIO}
      onTerminarEjercicio={jest.fn(() => Promise.resolve(true))}
      onDescartarEjercicio={jest.fn()}
      {...props}
    />
  );

beforeEach(() => {
  jest.clearAllMocks();
  storage.cargarNotasEjercicio.mockImplementation(() => Promise.resolve({}));
});

describe('CA-3: nota fija por ejercicio en Live Mode', () => {
  it('sin nota sale «Añadir nota»', async () => {
    await montarLive();
    expect(await screen.findByRole('button', { name: 'Añadir nota al ejercicio' })).toBeTruthy();
    expect(screen.getByText('Añadir nota')).toBeTruthy();
    expect(screen.queryByLabelText('Nota del ejercicio')).toBeNull();
  });

  it('al escribir y guardar llama a guardarNotaEjercicio y muestra la nota, sin tocar el borrador', async () => {
    storage.guardarNotaEjercicio.mockImplementation(async (_nombre, texto) => NOTA(texto.trim()));
    await montarLive();
    await fireEvent.press(await screen.findByRole('button', { name: 'Añadir nota al ejercicio' }));
    const campo = screen.getByLabelText('Nota del ejercicio');
    expect(campo.props.maxLength).toBe(200);
    expect(campo.props.placeholder).toBe('Ej.: asiento en 4, agarre ancho');
    await fireEvent.changeText(campo, 'Asiento en 4');
    // El contador se ve pero no se anuncia.
    expect(screen.queryByText('12/200')).toBeNull();
    expect(screen.getByText('12/200', { includeHiddenElements: true })).toBeTruthy();
    storage.guardarSesionActivaDraft.mockClear();
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar nota' }));
    expect(storage.guardarNotaEjercicio).toHaveBeenCalledWith('Press banca', 'Asiento en 4');
    expect(await screen.findByRole('button', { name: 'Nota del ejercicio: Asiento en 4. Editar' })).toBeTruthy();
    expect(screen.getByText('Asiento en 4')).toBeTruthy();
    expect(anunciar).toHaveBeenCalledWith('Nota guardada');
    expect(storage.guardarSesionActivaDraft).not.toHaveBeenCalled();
  });

  it('con una nota previa se muestra al abrir y se puede editar', async () => {
    storage.cargarNotasEjercicio.mockImplementation(() => Promise.resolve(NOTA('Agarre ancho')));
    await montarLive();
    const fila = await screen.findByRole('button', { name: 'Nota del ejercicio: Agarre ancho. Editar' });
    expect(screen.queryByText('Añadir nota')).toBeNull();
    await fireEvent.press(fila);
    expect(screen.getByLabelText('Nota del ejercicio').props.value).toBe('Agarre ancho');
  });

  // Spec 096: «Cancelar» con el borrador cambiado pregunta (antes, Spec 062, descartaba sin preguntar).
  it('«Cancelar» sin cambios vuelve a la nota guardada sin preguntar', async () => {
    storage.cargarNotasEjercicio.mockImplementation(() => Promise.resolve(NOTA('Agarre ancho')));
    await montarLive();
    await fireEvent.press(await screen.findByRole('button', { name: /^Nota del ejercicio: Agarre ancho/ }));
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(mostrarAlerta).not.toHaveBeenCalled();
    expect(screen.getByText('Agarre ancho')).toBeTruthy();
  });

  it('«Cancelar» con cambios pregunta y «Descartar» vuelve a la nota guardada sin guardar', async () => {
    storage.cargarNotasEjercicio.mockImplementation(() => Promise.resolve(NOTA('Agarre ancho')));
    await montarLive();
    await fireEvent.press(await screen.findByRole('button', { name: /^Nota del ejercicio: Agarre ancho/ }));
    await fireEvent.changeText(screen.getByLabelText('Nota del ejercicio'), 'Otra cosa');
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(mostrarAlerta).toHaveBeenCalledWith('Descartar cambios', '¿Descartar los cambios?', expect.any(Array));
    expect(screen.getByLabelText('Nota del ejercicio').props.value).toBe('Otra cosa');
    const botones = mostrarAlerta.mock.calls[0][2];
    await act(async () => {
      botones.find((b) => b.text === 'Descartar').onPress();
    });
    expect(storage.guardarNotaEjercicio).not.toHaveBeenCalled();
    expect(screen.getByText('Agarre ancho')).toBeTruthy();
  });

  it('si guardar falla muestra la alerta y conserva el texto', async () => {
    storage.guardarNotaEjercicio.mockImplementation(() => Promise.reject(new Error('disco lleno')));
    await montarLive();
    await fireEvent.press(await screen.findByRole('button', { name: 'Añadir nota al ejercicio' }));
    await fireEvent.changeText(screen.getByLabelText('Nota del ejercicio'), 'Polea 3');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar nota' }));
    expect(mostrarAlerta).toHaveBeenCalledWith('No se pudo guardar la nota', expect.any(String));
    expect(screen.getByLabelText('Nota del ejercicio').props.value).toBe('Polea 3');
    expect(anunciar).not.toHaveBeenCalledWith('Nota guardada');
  });

  it('si la carga falla se muestra «Añadir nota»', async () => {
    storage.cargarNotasEjercicio.mockImplementation(() => Promise.reject(new Error('roto')));
    await montarLive();
    expect(await screen.findByRole('button', { name: 'Añadir nota al ejercicio' })).toBeTruthy();
  });

  it('una carga tardía del ejercicio anterior no pisa la del actual', async () => {
    let resolverVieja;
    storage.cargarNotasEjercicio
      .mockImplementationOnce(() => new Promise((r) => { resolverVieja = r; }))
      .mockImplementation(() => Promise.resolve({ sentadilla: { texto: 'Barra alta', actualizada: '2026-11-28' } }));
    const vista = await montarLive();
    await vista.rerender(
      <LiveModeModal
        visible
        ejercicioActivo={{ ...EJERCICIO, id: 'e2', nombre: 'Sentadilla' }}
        onTerminarEjercicio={jest.fn(() => Promise.resolve(true))}
        onDescartarEjercicio={jest.fn()}
      />
    );
    expect(await screen.findByText('Barra alta')).toBeTruthy();
    resolverVieja(NOTA('Nota vieja'));
    await new Promise((r) => setImmediate(r));
    expect(screen.queryByText('Nota vieja')).toBeNull();
    expect(screen.getByText('Barra alta')).toBeTruthy();
  });
});
