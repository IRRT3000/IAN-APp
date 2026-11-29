/**
 * Una materia escrita en «Nueva materia» no se pierde al guardar la sesión (Spec 105, CA-f1 y CA-f2).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import SesionEstudioModal from '../src/components/SesionEstudioModal';
import { obtenerFechaLocal } from '../src/utils/dateUtilsLocal';
import { validarSesionEstudio } from '../src/utils/validacionEstudio';

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(() => ({ play: jest.fn(), seekTo: jest.fn(), volume: 1 })),
  setAudioModeAsync: jest.fn(async () => {}),
}));

const HOY = obtenerFechaLocal();

const montar = async ({ onCrearMateria, materias = [] } = {}) => {
  const onGuardar = jest.fn(async () => {});
  await render(
    <SesionEstudioModal
      visible
      materias={materias}
      fechaSeleccionada={HOY}
      fechaHoy={HOY}
      onCerrar={jest.fn()}
      onGuardar={onGuardar}
      onCrearMateria={onCrearMateria}
    />
  );
  return onGuardar;
};

const rellenarSinMateria = async () => {
  await fireEvent.press(screen.getByRole('button', { name: 'Nueva materia' }));
  await fireEvent.changeText(screen.getByLabelText('Nombre de la nueva materia'), 'Inglés');
  await fireEvent.changeText(screen.getByLabelText('Tema estudiado'), 'Phrasal verbs');
  await fireEvent.press(screen.getByRole('radio', { name: '30 minutos' }));
};

describe('CA-f1: materia pendiente', () => {
  test('«Guardar sesión» crea la materia y guarda la sesión con ella', async () => {
    const orden = [];
    const onCrearMateria = jest.fn(async (m) => {
      orden.push('crear');
      return [{ id: 'm-ingles', nombre: m.nombre, categoria: m.categoria }];
    });
    const onGuardar = await montar({ onCrearMateria });
    onGuardar.mockImplementation(async () => {
      orden.push('guardar');
    });
    await rellenarSinMateria();
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar sesión de estudio' }));
    await act(async () => {});
    expect(onCrearMateria).toHaveBeenCalledWith({ nombre: 'Inglés', categoria: 'Escuela' });
    expect(onGuardar).toHaveBeenCalledTimes(1);
    expect(onGuardar.mock.calls[0][0]).toMatchObject({ materiaId: 'm-ingles', tema: 'Phrasal verbs', minutos: 30 });
    expect(orden).toEqual(['crear', 'guardar']);
  });

  test('si crear la materia falla, se ve el error y no se guarda la sesión', async () => {
    const onCrearMateria = jest.fn(async () => {
      throw new Error('Ya existe una materia con ese nombre.');
    });
    const onGuardar = await montar({ onCrearMateria });
    await rellenarSinMateria();
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar sesión de estudio' }));
    await act(async () => {});
    expect(onGuardar).not.toHaveBeenCalled();
    expect(screen.getByText('Ya existe una materia con ese nombre.')).toBeTruthy();
  });

  test('Enter en el nombre crea la materia', async () => {
    const onCrearMateria = jest.fn(async (m) => [{ id: 'm1', nombre: m.nombre, categoria: m.categoria }]);
    await montar({ onCrearMateria });
    await fireEvent.press(screen.getByRole('button', { name: 'Nueva materia' }));
    const campo = screen.getByLabelText('Nombre de la nueva materia');
    await fireEvent.changeText(campo, 'Inglés');
    expect(campo.props.returnKeyType).toBe('done');
    await fireEvent(campo, 'submitEditing');
    await act(async () => {});
    expect(onCrearMateria).toHaveBeenCalledWith({ nombre: 'Inglés', categoria: 'Escuela' });
  });
});

describe('una sola creación en curso', () => {
  test('Enter y luego «Guardar sesión» crean la materia una sola vez y guardan con ella', async () => {
    let resolver;
    const onCrearMateria = jest.fn(
      (m) =>
        new Promise((res) => {
          resolver = () => res([{ id: 'm-ingles', nombre: m.nombre, categoria: m.categoria }]);
        })
    );
    const onGuardar = await montar({ onCrearMateria });
    await rellenarSinMateria();
    // Sin await: la creación queda en curso mientras llegan los otros toques.
    const toques = [
      fireEvent(screen.getByLabelText('Nombre de la nueva materia'), 'submitEditing'),
      fireEvent.press(screen.getByRole('button', { name: 'Guardar sesión de estudio' })),
      fireEvent.press(screen.getByRole('button', { name: 'Guardar nueva materia' })),
    ];
    await act(async () => {
      await Promise.resolve();
      resolver();
    });
    await Promise.all(toques);
    await act(async () => {});
    expect(onCrearMateria).toHaveBeenCalledTimes(1);
    expect(onGuardar).toHaveBeenCalledTimes(1);
    expect(onGuardar.mock.calls[0][0]).toMatchObject({ materiaId: 'm-ingles' });
  });
});

describe('CA-f2: texto del error de materia', () => {
  test('sin materia: «Elige una materia o crea una nueva.»', () => {
    const r = validarSesionEstudio({ tema: 'X', minutos: 30, fecha: HOY }, { fechaHoy: HOY, materiasExistentes: [] });
    expect(r.errores.materiaId).toBe('Elige una materia o crea una nueva.');
  });
});
