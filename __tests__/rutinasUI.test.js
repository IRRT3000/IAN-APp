/**
 * Spec 101: pantalla de rutinas (CA-7 a CA-12).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { AccessibilityInfo, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import ModalRutinas from '../src/components/entrenamientos/ModalRutinas';
import EntrenamientosView from '../src/components/EntrenamientosView';
import * as alertUtils from '../src/utils/alertUtils';
import * as confirmacion from '../src/utils/confirmacionGuardado';
import * as deshacer from '../src/utils/deshacer';
import * as sonidos from '../src/services/sonidos';
import { anunciar, anunciarError } from '../src/utils/accesibilidad';
import { STORAGE_KEY_RUTINAS } from '../src/services/rutinas';
import { PLANTILLAS_RUTINA } from '../src/constants/plantillasRutina';
import { obtenerFechaLocal } from '../src/services/storage';

// Catálogo simulado: dos ejercicios para elegir mientras está visible.
jest.mock('../src/components/CatalogoEjerciciosModal', () => {
  const { Pressable, Text: TextoRN } = require('react-native');
  return function CatalogoDoble({ visible, onSeleccionarEjercicio }) {
    if (!visible) return null;
    return ['Press de banca plano con barra', 'Remo con barra pronado'].map((nombre) => (
      <Pressable
        key={nombre}
        accessibilityRole="button"
        accessibilityLabel={`Elegir ${nombre}`}
        onPress={() => onSeleccionarEjercicio({ id: nombre, nombre, grupoMuscular: 'Pecho', implemento: 'Barra' })}
      >
        <TextoRN>{nombre}</TextoRN>
      </Pressable>
    ));
  };
});
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/components/LiveModeModal', () => () => null);
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
  anunciarError: jest.fn(),
}));

const HOY = '2026-11-29';
const PASADO = '2026-11-27';

const ej = (ejercicio, series = 3, repeticiones = null) => ({ ejercicio, grupoMuscular: 'Pecho', implemento: 'Barra', series, repeticiones });
const rutina = (id, nombre, ejercicios = [ej('Press'), ej('Remo')]) => ({ id, nombre, ejercicios, creadoEn: 5, actualizadoEn: 5 });
const fuerza = (id, ejercicio, creadoEn, series = 2, reps = 10) => ({
  id,
  ejercicio,
  grupoMuscular: 'Pecho',
  implemento: 'Barra',
  fecha: HOY,
  creadoEn,
  series,
  seriesDetalle: Array.from({ length: series }, (_, i) => ({ serie: i + 1, peso: 50, repeticiones: reps })),
});
const cardio = { id: 'k', tipo: 'cardio', ejercicio: 'Correr', minutos: 30, fecha: HOY, creadoEn: 9, seriesDetalle: [] };

const vaciar = () =>
  act(async () => {
    for (let i = 0; i < 20; i += 1) await Promise.resolve();
  });

const leerClave = async () => JSON.parse((await AsyncStorage.getItem(STORAGE_KEY_RUTINAS)) || '[]');

const montar = async ({ guardadas = [], fecha = HOY, registros = [], onEmpezar = jest.fn() } = {}) => {
  if (guardadas.length) await AsyncStorage.setItem(STORAGE_KEY_RUTINAS, JSON.stringify(guardadas));
  const onCerrar = jest.fn();
  await render(
    <ModalRutinas visible fecha={fecha} registrosDelDia={registros} onEmpezar={onEmpezar} onCerrar={onCerrar} />
  );
  await vaciar();
  return { onCerrar, onEmpezar };
};

const boton = (name) => screen.getByRole('button', { name });

let espiaAlerta;
let espiaConfirmacion;
beforeEach(async () => {
  jest.useFakeTimers({
    doNotFake: [
      'nextTick', 'setImmediate', 'clearImmediate', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval',
      'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame', 'requestIdleCallback', 'cancelIdleCallback',
      'hrtime', 'performance',
    ],
  });
  jest.setSystemTime(new Date(2026, 10, 29, 10, 0, 0));
  jest.clearAllMocks();
  deshacer.reiniciarDeshacerParaTests();
  await AsyncStorage.clear();
  espiaAlerta = jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
  espiaConfirmacion = jest.spyOn(confirmacion, 'mostrarConfirmacion');
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('CA-7 pantalla', () => {
  test('«Abrir rutinas» en Entrenos mide 44 pt o más y abre la pantalla', async () => {
    await render(<EntrenamientosView entrenamientos={[]} />);
    await vaciar();
    const abrir = boton('Rutinas: abrir la lista');
    const estilo = StyleSheet.flatten(typeof abrir.props.style === 'function' ? abrir.props.style({ pressed: false }) : abrir.props.style);
    expect(estilo.minHeight).toBeGreaterThanOrEqual(44);
    expect(boton('Registrar cardio')).toBeTruthy();
    await fireEvent.press(abrir);
    await vaciar();
    expect(screen.getByRole('header', { name: 'Rutinas' })).toBeTruthy();
    await fireEvent.press(boton('Cerrar rutinas'));
    expect(screen.queryByRole('header', { name: 'Rutinas' })).toBeNull();
  });

  test('mis rutinas vacía, los 3 programas y las 6 plantillas sin editar ni borrar', async () => {
    await montar();
    expect(screen.getByRole('header', { name: 'Mis rutinas' })).toBeTruthy();
    expect(screen.getByText('0 de 20')).toBeTruthy();
    expect(screen.getByText('Aún no tienes rutinas. Guarda el entreno de un día o crea una nueva.')).toBeTruthy();
    ['Cuerpo completo', 'Torso / Pierna', 'Empuje / Tirón / Pierna'].forEach((t) =>
      expect(screen.getByRole('header', { name: t })).toBeTruthy()
    );
    expect(screen.getByText('Alterna torso y pierna. Para 4 días por semana.')).toBeTruthy();
    PLANTILLAS_RUTINA.forEach((p) => {
      expect(boton(`Empezar plantilla ${p.nombre}`)).toBeTruthy();
      expect(boton(`Copiar plantilla ${p.nombre} a mis rutinas`)).toBeTruthy();
      expect(screen.queryByRole('button', { name: `Editar rutina ${p.nombre}` })).toBeNull();
      expect(screen.queryByRole('button', { name: `Borrar rutina ${p.nombre}` })).toBeNull();
    });
    expect(screen.getByText('5 ejercicios · Press de banca plano con barra, Press inclinado con mancuernas, Press militar de pie con barra (OHP)')).toBeTruthy();
    // Sin entreno de fuerza ese día no hay «Guardar el entreno…».
    expect(screen.queryByRole('button', { name: /Guardar el entreno/ })).toBeNull();
  });
});

describe('CA-8 crear', () => {
  test('nombre, dos ejercicios del catálogo y guardar', async () => {
    await montar();
    await fireEvent.press(boton('Nueva rutina'));
    expect(screen.getByRole('header', { name: 'Nueva rutina' })).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Nombre de la rutina, obligatorio'), 'Empuje A');
    await fireEvent.press(boton('Añadir ejercicio'));
    await fireEvent.press(boton('Elegir Press de banca plano con barra'));
    expect(anunciar).toHaveBeenCalledWith('Press de banca plano con barra añadido');
    expect(screen.queryByRole('button', { name: 'Elegir Remo con barra pronado' })).toBeNull();
    await fireEvent.press(boton('Añadir ejercicio'));
    await fireEvent.press(boton('Elegir Remo con barra pronado'));
    expect(screen.getAllByText('3 series')).toHaveLength(2);
    await fireEvent.press(boton('Guardar rutina'));
    await vaciar();
    const guardadas = await leerClave();
    expect(guardadas).toHaveLength(1);
    expect(guardadas[0]).toMatchObject({
      nombre: 'Empuje A',
      ejercicios: [ej('Press de banca plano con barra'), ej('Remo con barra pronado')],
    });
    expect(espiaConfirmacion).toHaveBeenCalledWith('Rutina guardada');
    expect(screen.getByRole('header', { name: 'Rutinas' })).toBeTruthy();
    expect(screen.getByText('Empuje A')).toBeTruthy();
    expect(screen.getByText('1 de 20')).toBeTruthy();
  });

  test('sin nombre y sin ejercicios: errores, anunciarError y sin setItem', async () => {
    await montar();
    await fireEvent.press(boton('Nueva rutina'));
    const espiaSet = jest.spyOn(AsyncStorage, 'setItem');
    await fireEvent.press(boton('Guardar rutina'));
    await vaciar();
    expect(screen.getByText('Escribe un nombre para la rutina.')).toBeTruthy();
    expect(screen.getByText('Añade al menos un ejercicio.')).toBeTruthy();
    expect(anunciarError).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Nombre de la rutina, obligatorio').props['aria-invalid']).toBe(true);
    expect(espiaSet).not.toHaveBeenCalled();
  });

  test('nombre repetido y fallo de escritura', async () => {
    await montar({ guardadas: [rutina('r1', 'Empuje')] });
    await fireEvent.press(boton('Nueva rutina'));
    await fireEvent.changeText(screen.getByLabelText('Nombre de la rutina, obligatorio'), ' empuje ');
    await fireEvent.press(boton('Añadir ejercicio'));
    await fireEvent.press(boton('Elegir Press de banca plano con barra'));
    await fireEvent.press(boton('Guardar rutina'));
    expect(screen.getByText('Ya tienes una rutina con ese nombre.')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Nombre de la rutina, obligatorio'), 'Otra');
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('lleno'));
    await fireEvent.press(boton('Guardar rutina'));
    await vaciar();
    expect(espiaAlerta).toHaveBeenCalledWith('Error al guardar', 'lleno', expect.any(Array));
    expect(screen.getByRole('header', { name: 'Nueva rutina' })).toBeTruthy();
  });

  test('salir con cambios pregunta y vuelve a la lista, sin cerrar la pantalla', async () => {
    const { onCerrar } = await montar();
    await fireEvent.press(boton('Nueva rutina'));
    await fireEvent.press(boton('Cancelar'));
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(screen.getByRole('header', { name: 'Rutinas' })).toBeTruthy();
    await fireEvent.press(boton('Nueva rutina'));
    await fireEvent.changeText(screen.getByLabelText('Nombre de la rutina, obligatorio'), 'X');
    await fireEvent.press(boton('Volver a rutinas'));
    expect(espiaAlerta).toHaveBeenCalledWith('Descartar cambios', '¿Descartar los cambios?', expect.any(Array));
    const descartar = espiaAlerta.mock.calls[0][2].find((b) => b.text === 'Descartar');
    await act(async () => descartar.onPress());
    expect(screen.getByRole('header', { name: 'Rutinas' })).toBeTruthy();
    expect(onCerrar).not.toHaveBeenCalled();
  });
});

describe('CA-9 guardar el día', () => {
  test('hoy: 2 de fuerza en orden y sin el cardio', async () => {
    await montar({ registros: [cardio, fuerza('b', 'Remo', 2), fuerza('a', 'Sentadilla', 1, 3, 8)] });
    await fireEvent.press(boton('Guardar el entreno de hoy como rutina'));
    expect(screen.getByLabelText('Nombre de la rutina, obligatorio').props.value).toBe('Entreno del 29 de noviembre');
    const nombres = screen.getAllByText(/^(Sentadilla|Remo|Correr)$/).map((n) => n.props.children);
    expect(nombres).toEqual(['Sentadilla', 'Remo']);
    expect(screen.getByText('3 series · 8 reps')).toBeTruthy();
    expect(screen.getByText('2 series · 10 reps')).toBeTruthy();
  });

  test('un día pasado nombra el día', async () => {
    await montar({ fecha: PASADO, registros: [fuerza('a', 'Remo', 1)] });
    expect(boton('Guardar el entreno del 27 de noviembre como rutina')).toBeTruthy();
  });

  test('con solo cardio el botón no aparece (vacío: CA-7)', async () => {
    await montar({ registros: [cardio] });
    expect(screen.queryByRole('button', { name: /Guardar el entreno/ })).toBeNull();
  });

  test('con más de 12 ejercicios avisa del recorte', async () => {
    const catorce = Array.from({ length: 14 }, (_, i) => fuerza(`e${i}`, `E${i}`, i));
    await montar({ registros: catorce });
    await fireEvent.press(boton('Guardar el entreno de hoy como rutina'));
    expect(screen.getByText('Se guardan los primeros 12 ejercicios.')).toBeTruthy();
    expect(screen.getAllByText(/^E\d+$/)).toHaveLength(12);
  });
});

describe('CA-10 editar', () => {
  test('renombrar, bajar y añadir una serie conserva id y creadoEn', async () => {
    await montar({ guardadas: [rutina('r1', 'Torso', [ej('Press'), ej('Remo')])] });
    await fireEvent.press(boton('Editar rutina Torso'));
    expect(screen.getByRole('header', { name: 'Editar rutina' })).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Nombre de la rutina, obligatorio'), 'Torso B');
    expect(boton('Subir Press')).toBeDisabled();
    expect(boton('Bajar Remo')).toBeDisabled();
    await fireEvent.press(boton('Bajar Press'));
    await fireEvent.press(boton('Añadir una serie a Remo'));
    await fireEvent.press(boton('Guardar rutina'));
    await vaciar();
    const [guardada] = await leerClave();
    expect(guardada).toMatchObject({ id: 'r1', creadoEn: 5, nombre: 'Torso B', ejercicios: [ej('Remo', 4), ej('Press', 3)] });
    expect(espiaConfirmacion).toHaveBeenCalledWith('Rutina actualizada');
  });

  test('límites de series y de ejercicios con aria-disabled', async () => {
    const doce = Array.from({ length: 12 }, (_, i) => ej(`E${i}`, i === 0 ? 1 : i === 1 ? 20 : 3));
    await montar({ guardadas: [rutina('r1', 'Larga', doce)] });
    await fireEvent.press(boton('Editar rutina Larga'));
    expect(boton('Quitar una serie de E0')).toBeDisabled();
    expect(boton('Añadir una serie a E0')).not.toBeDisabled();
    expect(boton('Añadir una serie a E1')).toBeDisabled();
    // Spec 108 (RF-6): lleno, el nombre empieza por el texto visible.
    expect(boton('Máximo 12 ejercicios: no se pueden añadir más')).toBeDisabled();
    expect(screen.getByText('Máximo 12 ejercicios')).toBeTruthy();
    await fireEvent.press(boton('Quitar E11'));
    expect(boton('Añadir ejercicio')).not.toBeDisabled();
  });
});

describe('CA-11 borrar', () => {
  test('un toque la quita sin alerta y «Deshacer» la devuelve a su índice', async () => {
    const espiaOfrecer = jest.spyOn(deshacer, 'ofrecerDeshacer');
    await montar({ guardadas: [rutina('r1', 'Uno'), rutina('r2', 'Dos'), rutina('r3', 'Tres')] });
    await fireEvent.press(boton('Borrar rutina Dos'));
    await vaciar();
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(screen.queryByText('Dos')).toBeNull();
    expect((await leerClave()).map((r) => r.id)).toEqual(['r1', 'r3']);
    expect(espiaOfrecer).toHaveBeenCalledWith(expect.objectContaining({ texto: 'Rutina borrada' }));
    const id = espiaOfrecer.mock.results[0].value;
    await act(async () => {
      await deshacer.deshacerPendiente(id);
    });
    expect((await leerClave()).map((r) => r.id)).toEqual(['r1', 'r2', 'r3']);
    expect(screen.getByText('Dos')).toBeTruthy();
  });
});

describe('CA-12 copiar y límite', () => {
  test('copiar Torso con una «Torso» guardada propone «Torso 2» con 6 ejercicios', async () => {
    const plantillasAntes = JSON.stringify(PLANTILLAS_RUTINA);
    await montar({ guardadas: [rutina('r1', 'Torso')] });
    await fireEvent.press(boton('Copiar plantilla Torso a mis rutinas'));
    expect(screen.getByLabelText('Nombre de la rutina, obligatorio').props.value).toBe('Torso 2');
    expect(screen.getAllByText('3 series · 8 reps').length + screen.getAllByText(/3 series · 1[02] reps/).length).toBe(6);
    await fireEvent.press(boton('Quitar una serie de Remo con barra pronado'));
    await fireEvent.press(boton('Guardar rutina'));
    await vaciar();
    const [nueva] = await leerClave();
    expect(nueva.nombre).toBe('Torso 2');
    expect(nueva.id.startsWith('plantilla-')).toBe(false);
    expect(nueva.ejercicios).toHaveLength(6);
    expect(JSON.stringify(PLANTILLAS_RUTINA)).toBe(plantillasAntes);
  });

  test('con 20 rutinas los tres botones de crear quedan desactivados', async () => {
    const veinte = Array.from({ length: 20 }, (_, i) => rutina(`r${i}`, `R${i}`));
    await montar({ guardadas: veinte, registros: [fuerza('a', 'Remo', 1)] });
    expect(screen.getByText('20 de 20')).toBeTruthy();
    expect(screen.getByText('Máximo 20 rutinas')).toBeTruthy();
    expect(boton('Nueva rutina')).toBeDisabled();
    expect(boton('Guardar el entreno de hoy como rutina')).toBeDisabled();
    expect(boton('Copiar plantilla Empuje a mis rutinas')).toBeDisabled();
    expect(boton('Empezar plantilla Empuje')).not.toBeDisabled();
  });

  test('«Empezar» entrega la rutina', async () => {
    const { onEmpezar } = await montar({ guardadas: [rutina('r1', 'Mía')] });
    await fireEvent.press(boton('Empezar rutina Mía'));
    expect(onEmpezar).toHaveBeenCalledWith(expect.objectContaining({ id: 'r1', nombre: 'Mía' }));
    await fireEvent.press(boton('Empezar plantilla Empuje'));
    expect(onEmpezar).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'plantilla-empuje' }));
  });
});

test('la fecha de prueba es hoy', () => {
  expect(obtenerFechaLocal()).toBe(HOY);
});
