/**
 * Spec 273, etapa 273b (CA-4): caracterización de Live Mode SIN la prop `sugerencia`. Fija lo que sale hoy al abrir
 * (sin rutina, con rutina, con «lo de la última vez», plan y borrador), «Subir a X kg» en una rutina, la pregunta de
 * copias sin tocar al terminar (Spec 134) y «Saltar ejercicio» sin tocar. Se escribió y pasó ANTES de tocar
 * `LiveModeModal` y debe seguir igual después. Sin llamadas a Gemini.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { AccessibilityInfo, Keyboard } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import LiveModeModal from '../src/components/LiveModeModal';
import * as alertUtils from '../src/utils/alertUtils';
import * as sonidos from '../src/services/sonidos';
import { anunciar } from '../src/utils/accesibilidad';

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
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
  anunciarError: jest.fn(),
}));
jest.mock('../src/services/haptics', () => {
  const real = jest.requireActual('../src/services/haptics');
  return Object.fromEntries(Object.keys(real).map((k) => [k, typeof real[k] === 'function' ? jest.fn() : real[k]]));
});

const BANCA = { id: 'e1', nombre: 'Press de banca', grupoMuscular: 'Pecho', implemento: 'Barra' };
const ULTIMA_8 = {
  fecha: '2026-11-25',
  series: [
    { peso: 80, repeticiones: 8 },
    { peso: 80, repeticiones: 8 },
    { peso: 77.5, repeticiones: 7 },
  ],
};
const ULTIMA_12 = {
  fecha: '2026-11-25',
  series: [
    { peso: 60, repeticiones: 12 },
    { peso: 60, repeticiones: 12 },
  ],
};
const item = (extra = {}) => ({ ejercicio: 'Press de banca', series: 3, repeticiones: 10, ...extra });
const rutina = (ejercicios) => ({ id: 'r1', nombre: 'Empuje', indice: 0, ejercicios });

const vaciar = () =>
  act(async () => {
    for (let i = 0; i < 25; i += 1) await Promise.resolve();
  });
const montar = async (props = {}) => {
  const onTerminar = jest.fn(() => Promise.resolve(true));
  const onSaltar = jest.fn();
  await render(
    <LiveModeModal
      visible
      ejercicioActivo={BANCA}
      onTerminarEjercicio={onTerminar}
      onDescartarEjercicio={jest.fn()}
      onSaltarEjercicio={onSaltar}
      {...props}
    />
  );
  await screen.findByLabelText('Repeticiones, serie 1');
  await vaciar();
  return { onTerminar, onSaltar };
};
const filas = () => screen.queryAllByLabelText(/^Peso en kilogramos, serie \d+$/);
const valores = () =>
  filas().map((f, i) => `${f.props.value}/${screen.getByLabelText(`Repeticiones, serie ${i + 1}`).props.value}`);
const pulsar = async (name) => {
  await fireEvent.press(screen.getByRole('button', { name }));
  await vaciar();
};
const guardar = () => pulsar('Terminar y guardar ejercicio');

let espiaAlerta;
beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  espiaAlerta = jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
  jest.spyOn(Keyboard, 'addListener').mockImplementation(() => ({ remove: () => {} }));
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe('apertura', () => {
  test('sin rutina y sin última vez: una fila vacía, sin «La última vez» ni avisos', async () => {
    await montar();
    expect(valores()).toEqual(['/']);
    expect(screen.queryByText(/^La última vez · /)).toBeNull();
    expect(screen.queryByTestId('aviso-subir-peso')).toBeNull();
    expect(screen.queryByTestId('aviso-sugerencia')).toBeNull();
  });

  test('sin rutina y con última vez: una fila vacía y la tarjeta con «Repetir»; «Repetir» carga sus series', async () => {
    await montar({ ultimaSesion: ULTIMA_8 });
    expect(valores()).toEqual(['/']);
    expect(screen.getByText(/^La última vez · /)).toBeTruthy();
    expect(screen.queryByTestId('aviso-subir-peso')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: /^Repetir las 3 series del / }));
    await vaciar();
    expect(valores()).toEqual(['80/8', '80/8', '77,5/7']);
    expect(anunciar).toHaveBeenCalledWith('Series de la última vez cargadas');
    expect(screen.queryByText(/^La última vez · /)).toBeNull();
  });

  test('rutina normal sin última vez: tantas filas como el ítem, con sus reps y su peso', async () => {
    await montar({ rutinaEnCurso: rutina([item({ pesoKg: 52.5 })]) });
    expect(valores()).toEqual(['52,5/10', '52,5/10', '52,5/10']);
    expect(screen.queryByText(/^La última vez · /)).toBeNull();
    expect(screen.queryByTestId('aviso-subir-peso')).toBeNull();
  });

  test('rutina normal con última vez: las filas de la última vez (el ítem pone el número), sin tarjeta', async () => {
    await montar({ rutinaEnCurso: rutina([item({ series: 4 })]), ultimaSesion: ULTIMA_8 });
    expect(valores()).toEqual(['80/8', '80/8', '77,5/7', '77,5/7']);
    expect(screen.queryByText(/^La última vez · /)).toBeNull();
    expect(screen.queryByTestId('aviso-subir-peso')).toBeNull();
  });

  test('plan «Empiezo de cero»: filas con las reps del plan y el peso de la última vez', async () => {
    await montar({ rutinaEnCurso: rutina([item({ plan: true, series: 2, repeticiones: 12 })]), ultimaSesion: ULTIMA_8 });
    expect(valores()).toEqual(['80/12', '80/12']);
    expect(screen.queryByText(/^La última vez · /)).toBeNull();
  });

  test('borrador con series: gana sobre la rutina y la última vez', async () => {
    await montar({
      rutinaEnCurso: rutina([item()]),
      ultimaSesion: ULTIMA_8,
      draftInicial: { seriesDetalle: [{ serie: 1, peso: '70', repeticiones: '6' }] },
    });
    expect(valores()).toEqual(['70/6']);
  });

  test('rutina con 12 en todas la última vez: «Subir a X kg» visible y sube el peso', async () => {
    await montar({ rutinaEnCurso: rutina([item({ series: 2 })]), ultimaSesion: ULTIMA_12 });
    expect(valores()).toEqual(['60/12', '60/12']);
    expect(screen.getByTestId('aviso-subir-peso')).toBeTruthy();
    expect(screen.getByText('La última vez hiciste 12 en todas las series: puedes subir el peso.')).toBeTruthy();
    const boton = screen.getByRole('button', { name: /^Subir a .* kg$/ });
    await fireEvent.press(boton);
    await vaciar();
    expect(valores()).toEqual(['62,5/12', '62,5/12']);
    expect(screen.queryByTestId('aviso-subir-peso')).toBeNull();
  });
});

describe('terminar con filas de la rutina sin tocar (Spec 134/139)', () => {
  test('todas sin tocar: guarda sin preguntar', async () => {
    const { onTerminar } = await montar({ rutinaEnCurso: rutina([item()]), ultimaSesion: ULTIMA_8 });
    await guardar();
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(onTerminar).toHaveBeenCalledTimes(1);
    expect(onTerminar.mock.calls[0][0].seriesDetalle.map((s) => [s.peso, s.repeticiones])).toEqual([
      [80, 8],
      [80, 8],
      [77.5, 7],
    ]);
  });

  test('la primera tocada y las demás sin tocar: la pregunta de copias de siempre', async () => {
    const { onTerminar } = await montar({ rutinaEnCurso: rutina([item()]), ultimaSesion: ULTIMA_8 });
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '9');
    await guardar();
    expect(espiaAlerta).toHaveBeenCalledTimes(1);
    const [titulo, mensaje, botones] = espiaAlerta.mock.calls[0];
    expect(titulo).toBe('¿Hiciste las series 2 y 3?');
    expect(mensaje).toBe('Las copió la app de la serie 1 (80 kg × 8).');
    expect(botones.map((b) => b.text)).toEqual(['Cancelar', 'Sí, guardar 3 series', 'Guardar solo la serie 1']);
    expect(onTerminar).not.toHaveBeenCalled();
  });
});

describe('«Saltar ejercicio»', () => {
  const dos = () => rutina([item(), { ejercicio: 'Fondos', series: 2, repeticiones: 10 }]);

  test('sin tocar las filas preparadas: salta sin preguntar', async () => {
    const { onSaltar } = await montar({ rutinaEnCurso: dos(), ultimaSesion: ULTIMA_8 });
    await pulsar('Saltar Press de banca');
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(onSaltar).toHaveBeenCalledTimes(1);
  });

  test('con una fila cambiada: pregunta antes', async () => {
    const { onSaltar } = await montar({ rutinaEnCurso: dos(), ultimaSesion: ULTIMA_8 });
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '9');
    await pulsar('Saltar Press de banca');
    expect(espiaAlerta.mock.calls[0][0]).toBe('Saltar ejercicio');
    expect(onSaltar).not.toHaveBeenCalled();
  });
});
