/** Specs 222 a 224 (ronda 9): «Clase dirigida», botón «Añadir» de materia y «Sedentaria» sin género. */
import '../test-utils/setupComponentes';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import ModalCardio from '../src/components/entrenamientos/ModalCardio';
import SesionEstudioModal from '../src/components/SesionEstudioModal';
import { ACTIVIDADES_CARDIO, actividadCardioDeBusqueda, etiquetaActividad } from '../src/utils/cardio';
import { obtenerFechaLocal } from '../src/utils/dateUtilsLocal';

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(() => ({ play: jest.fn(), seekTo: jest.fn(), volume: 1 })),
  setAudioModeAsync: jest.fn(async () => {}),
}));

describe('Spec 222', () => {
  test('CA-1 y CA-2: «Clase dirigida» antes de «Otra» y se encuentra al buscar', () => {
    expect(ACTIVIDADES_CARDIO.map((a) => a.id).slice(-2)).toEqual(['clase', 'otra']);
    // Spec 259: la etiqueta cambia y zumba pasa a «Baile o zumba».
    expect(etiquetaActividad('clase')).toBe('Clase (spinning, aeróbicos)');
    for (const b of ['Spinning', 'Clase de baile']) expect(actividadCardioDeBusqueda(b)).toBe('clase');
    expect(actividadCardioDeBusqueda('Nadar')).toBe('nadar');
  });

  test('CA-1: el modal la ofrece y entra con ella elegida', async () => {
    await render(<ModalCardio visible fecha={obtenerFechaLocal()} onGuardado={jest.fn()} onCerrar={jest.fn()} actividadInicial="clase" />);
    expect(screen.getByRole('radio', { name: 'Clase (spinning, aeróbicos)' })).toBeChecked();
  });
});

test('Spec 223: el botón de crear materia dice «Añadir» y mantiene su nombre', async () => {
  const hoy = obtenerFechaLocal();
  await render(
    <SesionEstudioModal visible materias={[]} fechaSeleccionada={hoy} fechaHoy={hoy} onCerrar={jest.fn()} onGuardar={jest.fn()} onCrearMateria={jest.fn()} />
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Nueva materia' }));
  const boton = screen.getByRole('button', { name: 'Guardar nueva materia' });
  expect(boton).toHaveTextContent(/Añadir/);
});

test('Spec 224: «Sedentaria» sin género', () => {
  const { CATALOGO_ACTIVIDAD } = require('../src/components/onboarding/base');
  const sedentaria = CATALOGO_ACTIVIDAD.find((n) => n.id === 'sedentaria');
  expect(sedentaria.subtitulo).toBe('Pasas casi todo el día sin moverte: oficina, estudio, coche.');
});
