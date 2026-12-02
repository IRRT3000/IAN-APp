/**
 * Spec 181: borrador del alta nueva. Cerrar a mitad (pasos Nombre a Objetivo) no pierde lo escrito.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as storage from '../src/services/storage';
import * as preferenciaMetaSemanal from '../src/services/preferenciaMetaSemanal';
import OnboardingBienvenidaModal from '../src/components/OnboardingBienvenidaModal';
import {
  CLAVE_BORRADOR_ALTA,
  borrarBorradorAlta,
  cargarBorradorAlta,
  guardarBorradorAlta,
  limpiarBorradorAlta,
} from '../src/services/borradorAlta';
import { esClavePermitida } from '../src/services/respaldo';
import { PREFIJO_CLAVES_APP } from '../src/services/borrarTodo';
import { pasoParaReanudar } from '../src/utils/reanudarAlta';
import { PASO_EXPERIENCIA, PASO_MEDIDAS, PASO_NACIMIENTO, PASO_OBJETIVO } from '../src/components/onboarding/base';
import { escribir, rellenarYContinuar } from '../test-utils/altaOnboarding';

const AHORA = new Date(2026, 10, 23, 10, 0, 0);
const HOY = '2026-11-23';
const COMPLETO = {
  escena: PASO_OBJETIVO,
  nombre: 'Ana',
  sexo: 'Mujer',
  anioNac: 2005,
  mesNac: 3,
  diaNac: 14,
  estaturaCm: 165,
  pesoInicialKg: 60,
  pesoObjetivoKg: null,
  anioInicio: 2025,
  mesInicio: 1,
  diaInicio: 10,
  objetivo: null,
  sinEntreno: false,
  diasEntrenoSemana: 3,
  diasElegidos: false,
  preferenciaProteina: 'auto',
};

describe('servicio y reglas', () => {
  test('limpiarBorradorAlta: lista cerrada y valores saneados; roto o escena fuera de rango → null', () => {
    const limpio = limpiarBorradorAlta({ ...COMPLETO, sexo: 'Otro', estaturaCm: '165', extra: 1 });
    expect(limpio.sexo).toBeNull();
    expect(limpio.estaturaCm).toBeNull();
    expect(limpio).not.toHaveProperty('extra');
    expect(limpiarBorradorAlta(null)).toBeNull();
    expect(limpiarBorradorAlta('x')).toBeNull();
    expect(limpiarBorradorAlta({ ...COMPLETO, escena: 7 })).toBeNull();
    expect(limpiarBorradorAlta({ ...COMPLETO, escena: 0 })).toBeNull();
  });

  test('pasoParaReanudar: el primer paso que no valida, o el guardado', () => {
    const opciones = { anioActual: 2026, hoyISO: HOY };
    expect(pasoParaReanudar(COMPLETO, opciones)).toBe(PASO_OBJETIVO);
    expect(pasoParaReanudar({ ...COMPLETO, estaturaCm: 300 }, opciones)).toBe(PASO_MEDIDAS);
    expect(pasoParaReanudar({ ...COMPLETO, anioNac: 2020 }, opciones)).toBe(PASO_NACIMIENTO);
    expect(pasoParaReanudar({ ...COMPLETO, anioInicio: null }, opciones)).toBe(PASO_EXPERIENCIA);
    // Lo que va después del paso guardado no se mira (aún no se había rellenado).
    expect(pasoParaReanudar({ ...COMPLETO, escena: PASO_NACIMIENTO, estaturaCm: null }, opciones)).toBe(PASO_NACIMIENTO);
  });

  test('guardar y borrar seguidos: no queda nada; la clave va con el prefijo y fuera del respaldo', async () => {
    guardarBorradorAlta(COMPLETO);
    await borrarBorradorAlta();
    expect(await AsyncStorage.getItem(CLAVE_BORRADOR_ALTA)).toBeNull();
    await guardarBorradorAlta(COMPLETO);
    expect(await cargarBorradorAlta()).toEqual(COMPLETO);
    expect(CLAVE_BORRADOR_ALTA.startsWith(PREFIJO_CLAVES_APP)).toBe(true);
    expect(esClavePermitida(CLAVE_BORRADOR_ALTA)).toBe(false);
    await borrarBorradorAlta();
  });
});

describe('en el alta', () => {
  const avanzar = async (ms) => {
    await act(async () => {
      if (ms) await jest.advanceTimersByTimeAsync(ms);
      else await jest.runOnlyPendingTimersAsync();
    });
  };
  const pulsar = async (texto) => {
    await fireEvent.press(screen.getByText(texto));
    await avanzar();
  };
  const modal = () => <OnboardingBienvenidaModal visible onCerrar={jest.fn()} onSaltar={jest.fn()} />;
  const montar = async () => {
    const r = await render(modal());
    await avanzar();
    return r;
  };
  // Cerrar la app: se desmonta el alta (el raíz del test sigue, para no romper `screen`).
  const cerrar = async (vista) => {
    await vista.rerender(<View />);
    await avanzar();
  };
  const reabrir = async (vista) => {
    await vista.rerender(modal());
    await avanzar();
  };
  const leer = async () => JSON.parse(await AsyncStorage.getItem(CLAVE_BORRADOR_ALTA));

  beforeEach(async () => {
    // Tras el guardado pendiente del test anterior (van en cadena).
    await borrarBorradorAlta();
    await AsyncStorage.clear();
    jest.useFakeTimers({ now: AHORA, doNotFake: ['nextTick', 'queueMicrotask'] });
    jest.spyOn(storage, 'guardarPerfilCompletoUsuario').mockImplementation(async (p) => ({ ...p, id: 'p' }));
    jest.spyOn(storage, 'cargarMetaNutricion').mockResolvedValue({ modo: 'auto' });
    jest.spyOn(preferenciaMetaSemanal, 'cargarMetaSemanal').mockResolvedValue(3);
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  test('CA-1 y CA-2: cerrar en Nacimiento y volver: «Seguir donde lo dejé» con el nombre y el sexo', async () => {
    const vista = await montar();
    expect(screen.getByText('Empezar')).toBeTruthy();
    await pulsar('Empezar');
    await escribir('Nombre o alias, opcional', 'Ana');
    await pulsar('Continuar');
    await rellenarYContinuar(1);
    expect(screen.getByText('¿Cuándo naciste?')).toBeTruthy();
    await avanzar(500);
    expect((await leer()).escena).toBe(PASO_NACIMIENTO);
    await cerrar(vista);

    await reabrir(vista);
    await pulsar('Seguir donde lo dejé');
    expect(screen.getByText('¿Cuándo naciste?')).toBeTruthy();
    // Al volver atrás, lo de antes sigue ahí.
    await fireEvent.press(screen.getByLabelText('Atrás'));
    await avanzar();
    await avanzar();
    expect(screen.getByText('¿Cuál es tu sexo?')).toBeTruthy();
    expect(screen.getByLabelText('Seleccionar Hombre')).toBeChecked();
    await fireEvent.press(screen.getByLabelText('Atrás'));
    await avanzar();
    expect(screen.getByLabelText('Nombre o alias, opcional').props.value).toBe('Ana');
  });

  test('CA-3: pasar Objetivo borra el borrador (también lo pendiente)', async () => {
    await montar();
    await pulsar('Empezar');
    await pulsar('Continuar');
    await rellenarYContinuar(5);
    await avanzar(1000);
    expect(screen.queryByText('¿Cuál es tu objetivo?')).toBeNull();
    expect(await AsyncStorage.getItem(CLAVE_BORRADOR_ALTA)).toBeNull();
  });

  test('Spec 244: «Saltar» y desmontar: el borrador se queda para «Seguir donde lo dejé»', async () => {
    const vista = await montar();
    await pulsar('Empezar');
    await escribir('Nombre o alias, opcional', 'Ana');
    await avanzar(500);
    expect(await leer()).not.toBeNull();
    await escribir('Nombre o alias, opcional', 'Anita');
    // Volver a la Bienvenida y saltar.
    await fireEvent.press(screen.getByLabelText('Atrás'));
    await avanzar();
    await fireEvent.press(screen.getByLabelText('Saltar por ahora'));
    await avanzar();
    await cerrar(vista);
    await avanzar(1000);
    expect(JSON.parse(await AsyncStorage.getItem(CLAVE_BORRADOR_ALTA))?.nombre).toBe('Anita');
  });

  test('CA-5: «No entreno» sigue elegido al volver', async () => {
    const vista = await montar();
    await pulsar('Empezar');
    await pulsar('Continuar');
    await rellenarYContinuar(3);
    expect(screen.getByText('¿Desde cuándo entrenas?')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('No entreno: solo quiero cuidar mi salud'));
    await avanzar(500);
    expect((await leer()).sinEntreno).toBe(true);
    await cerrar(vista);

    await reabrir(vista);
    await pulsar('Seguir donde lo dejé');
    expect(screen.getByText('¿Cuál es tu objetivo?')).toBeTruthy();
    // Sin entreno, tras Objetivo y Actividad no se pregunta por los días.
    await rellenarYContinuar(2);
    expect(screen.queryByText('¿Cuántos días entrenas a la semana?')).toBeNull();
    expect(screen.queryByText('¿Cuánto te mueves fuera del gimnasio?')).toBeNull();
  });
});
