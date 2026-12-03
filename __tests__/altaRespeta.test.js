/**
 * El alta respeta lo que respondes (Spec 105, CA-e1 a CA-e4 y el guardado del paso 6 de 105e.2).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { render, screen } from '@testing-library/react-native';
import OnboardingBienvenidaModal from '../src/components/OnboardingBienvenidaModal';
import { CLAVE_PREFERENCIAS } from '../src/services/sonidos';
import { cargarMetaSemanal, recargarMetaSemanal } from '../src/services/preferenciaMetaSemanal';
import { STORAGE_KEY_PERFIL, cargarPerfilUsuario } from '../src/services/storage';
import * as accesibilidad from '../src/utils/accesibilidad';
import { avanzarTiempo, escribir, pulsarEtiqueta, pulsarTexto, rellenarPasoActual, rellenarYContinuar } from '../test-utils/altaOnboarding';

const AHORA = new Date(2026, 10, 28, 10, 0, 0);

const PERFIL_ADULTO = {
  nombre: 'Ana',
  sexo: 'Mujer',
  fechaNacimiento: '1990-01-15',
  alturaCm: 165,
  pesoKgBase: 70,
  pesoKgActual: 70,
  fechaInicioEntreno: '2024-01-15',
  objetivo: 'Mantenimiento',
  diasEntrenoSemana: 3,
  onboardingCompletado: true,
};

beforeEach(async () => {
  jest.useFakeTimers({ now: AHORA, doNotFake: ['nextTick', 'queueMicrotask'] });
  jest.spyOn(Math, 'random').mockReturnValue(0.5);
  jest.spyOn(accesibilidad, 'anunciarError').mockImplementation(() => {});
  await AsyncStorage.clear();
  await recargarMetaSemanal();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const montarAlta = async () => {
  await render(<OnboardingBienvenidaModal visible onCerrar={jest.fn()} />);
  await avanzarTiempo();
  await pulsarTexto('Empezar');
};

/**
 * Spec 249: el alta corta acaba en Objetivo; la actividad se pregunta en «Terminar mis metas»
 * (modo metas con metas pendientes, que empieza por la experiencia). Mantenimiento: sin paso de ritmo.
 */
const irAActividad = async () => {
  await montarAlta();
  await pulsarTexto('Continuar'); // nombre (opcional)
  await rellenarYContinuar(3);
  await rellenarPasoActual();
  await pulsarTexto('Guardar perfil');
  await screen.unmount();
  const perfil = await cargarPerfilUsuario();
  await render(<OnboardingBienvenidaModal visible modo="metas" perfilInicial={perfil} onCerrar={jest.fn()} />);
  await avanzarTiempo();
  // Spec 267 (CA-9): la fecha de inicio empieza vacía hasta responderla.
  await pulsarEtiqueta('Empecé hoy (Usar fecha actual)');
  await pulsarTexto('Continuar'); // ¿Desde cuándo entrenas?
  expect(screen.getByText('¿Cuánto te mueves fuera del gimnasio?')).toBeTruthy();
};

/** Primer alta hasta el paso de días, eligiendo «Ligera». */
const irADias = async () => {
  await irAActividad();
  await rellenarYContinuar(1);
  expect(screen.getByText('¿Cuántos días entrenas a la semana?')).toBeTruthy();
};

const ACTIVIDADES = ['Sedentaria', 'Ligera', 'Activa', 'Muy activa'].map((t) => `Actividad ${t}`);
const DIAS = [0, 1, 2, 3, 4, 5, 6, 7].map((d) => (d === 1 ? '1 día' : `${d} días`));
const ningunaMarcada = (etiquetas) => etiquetas.forEach((e) => expect(screen.getByLabelText(e)).not.toBeChecked());

/** Desde el paso de días hasta guardar las metas (proteína, grasa y resumen). */
// Spec 249: las metas del alta se guardan ahora en «Terminar mis metas» («Guardar metas»).
const terminarDesdeDias = async (boton = 'Guardar metas') => {
  await pulsarTexto('Continuar');
  await pulsarTexto('Continuar');
  await pulsarTexto('Continuar');
  await pulsarTexto(boton);
};

describe('CA-e1: la meta semanal sale del alta', () => {
  test('eligiendo 2 días, la meta semanal es 2', async () => {
    await irADias();
    await pulsarEtiqueta('2 días');
    await terminarDesdeDias();
    expect(await cargarMetaSemanal()).toBe(2);
  });

  test('eligiendo 0 días, la meta semanal es 1 (D2)', async () => {
    await irADias();
    await pulsarEtiqueta('0 días');
    await terminarDesdeDias();
    expect(await cargarMetaSemanal()).toBe(1);
  });

  test('saltando la pregunta se conserva la meta que había', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ metaSemanalEntrenos: 4 }));
    await irADias();
    await pulsarEtiqueta('6 días');
    await pulsarEtiqueta('Saltar esta pregunta');
    await pulsarTexto('Continuar');
    await pulsarTexto('Continuar');
    await pulsarTexto('Guardar metas'); // Spec 249
    expect(await cargarMetaSemanal()).toBe(4);
  });

  test('en «Recalcular» sin tocar los días, la meta semanal no cambia', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ metaSemanalEntrenos: 4 }));
    await AsyncStorage.setItem(STORAGE_KEY_PERFIL, JSON.stringify(PERFIL_ADULTO));
    await render(
      <OnboardingBienvenidaModal visible modo="metas" perfilInicial={PERFIL_ADULTO} onCerrar={jest.fn()} />
    );
    await avanzarTiempo();
    await pulsarTexto('Continuar');
    await terminarDesdeDias('Guardar metas');
    expect(await cargarMetaSemanal()).toBe(4);
  });

  test('en «Recalcular» eligiendo 5, la meta semanal es 5', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_PERFIL, JSON.stringify(PERFIL_ADULTO));
    await render(
      <OnboardingBienvenidaModal visible modo="metas" perfilInicial={PERFIL_ADULTO} onCerrar={jest.fn()} />
    );
    await avanzarTiempo();
    await pulsarTexto('Continuar');
    await pulsarEtiqueta('5 días');
    await terminarDesdeDias('Guardar metas');
    expect(await cargarMetaSemanal()).toBe(5);
  });
});

describe('CA-e2: actividad y días obligatorios en el primer alta', () => {
  test('sin elegir actividad, «Continuar» no avanza y avisa', async () => {
    await irAActividad();
    ningunaMarcada(ACTIVIDADES);
    await pulsarTexto('Continuar');
    expect(screen.getByText('¿Cuánto te mueves fuera del gimnasio?')).toBeTruthy();
    expect(screen.getByText('Elige una opción para seguir.')).toBeTruthy();
  });

  test('sin elegir días, «Continuar» no avanza y avisa', async () => {
    await irADias();
    ningunaMarcada(DIAS);
    await pulsarTexto('Continuar');
    expect(screen.getByText('¿Cuántos días entrenas a la semana?')).toBeTruthy();
    expect(screen.getByText('Elige una opción para seguir.')).toBeTruthy();
  });

  test('en edición con «activa» guardada, entra marcada y «Continuar» avanza', async () => {
    const perfil = { ...PERFIL_ADULTO, nivelActividad: 'activa' };
    await AsyncStorage.setItem(STORAGE_KEY_PERFIL, JSON.stringify(perfil));
    await render(<OnboardingBienvenidaModal visible modo="metas" perfilInicial={perfil} onCerrar={jest.fn()} />);
    await avanzarTiempo();
    expect(screen.getByLabelText('Actividad Activa')).toBeChecked();
    await pulsarTexto('Continuar');
    expect(screen.getByText('¿Cuántos días entrenas a la semana?')).toBeTruthy();
  });
});

describe('105e.2: el guardado del paso 6 no deja null', () => {
  test('al entrar en actividad, el perfil guardado ya tiene actividad y días', async () => {
    await irAActividad();
    const perfil = await cargarPerfilUsuario();
    expect(perfil.onboardingCompletado).toBe(true);
    expect(perfil.nivelActividad).toBe('ligera');
    expect(perfil.diasEntrenoSemana).toBe(3);
  });

  test('el resumen guarda lo que se eligió', async () => {
    await irAActividad();
    await pulsarEtiqueta('Actividad Sedentaria');
    await pulsarTexto('Continuar');
    await pulsarEtiqueta('5 días');
    await terminarDesdeDias();
    const perfil = await cargarPerfilUsuario();
    expect(perfil.nivelActividad).toBe('sedentaria');
    expect(perfil.diasEntrenoSemana).toBe(5);
  });
});

describe('CA-e3: el aviso del paso se va al corregir', () => {
  test('teclear el día quita el aviso general', async () => {
    await montarAlta();
    await pulsarTexto('Continuar'); // nombre
    await rellenarYContinuar(1); // sexo
    expect(screen.getByText('¿Cuándo naciste?')).toBeTruthy();
    await pulsarTexto('Continuar');
    expect(screen.getByText('Escribe el día, el mes y el año de nacimiento.')).toBeTruthy();
    await escribir('Día de nacimiento', '14');
    expect(screen.queryByText('Escribe el día, el mes y el año de nacimiento.')).toBeNull();
  });

  test('pulsar «+» también lo quita', async () => {
    await montarAlta();
    await pulsarTexto('Continuar');
    await rellenarYContinuar(1);
    await pulsarTexto('Continuar');
    expect(screen.getByText('Escribe el día, el mes y el año de nacimiento.')).toBeTruthy();
    await pulsarEtiqueta('Aumentar mes');
    expect(screen.queryByText('Escribe el día, el mes y el año de nacimiento.')).toBeNull();
  });
});

describe('CA-e4: vista previa de la fecha', () => {
  const irANacimiento = async () => {
    await montarAlta();
    await pulsarTexto('Continuar');
    await rellenarYContinuar(1);
  };
  const teclear = async (dia, mes, anio) => {
    await escribir('Día de nacimiento', dia);
    await escribir('Mes de nacimiento', mes);
    await escribir('Año de nacimiento', anio);
  };

  test.each([
    ['15', '06', '1800'],
    ['15', '06', '2030'],
    ['31', '02', '2000'],
  ])('%s/%s/%s: «--/--/----» y sin edad', async (dia, mes, anio) => {
    await irANacimiento();
    await teclear(dia, mes, anio);
    expect(screen.getByText('--/--/----')).toBeTruthy();
    expect(screen.getByText('-- AÑOS')).toBeTruthy();
    expect(screen.queryByText(/^\d+ AÑOS$/)).toBeNull();
    expect(screen.queryByText('26/11/2010')).toBeNull();
  });

  test('14/03/2000 se muestra con su edad', async () => {
    await irANacimiento();
    await teclear('14', '03', '2000');
    expect(screen.getByText('14/03/2000')).toBeTruthy();
    expect(screen.getByText('26 AÑOS')).toBeTruthy();
  });
});
