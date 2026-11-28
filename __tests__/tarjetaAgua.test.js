/**
 * Tarjeta «Agua» de Nutrición (Spec 063, CA-3).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import TarjetaAgua, { formatearCantidadAgua, textoAgua } from '../src/components/nutricion/TarjetaAgua';
import * as storage from '../src/services/storage';
import { CLAVE_PREFERENCIAS } from '../src/services/sonidos';
import { cargarMetaAgua } from '../src/services/preferenciaMetaAgua';
import { vibrarExito } from '../src/services/haptics';
import { anunciar } from '../src/utils/accesibilidad';
import { mostrarAlerta } from '../src/utils/alertUtils';

jest.mock('../src/services/storage', () => {
  const real = jest.requireActual('../src/services/storage');
  return { ...real, sumarAgua: jest.fn((...args) => real.sumarAgua(...args)) };
});
jest.mock('../src/services/preferenciaMetaAgua', () => {
  const real = jest.requireActual('../src/services/preferenciaMetaAgua');
  return { ...real, cargarMetaAgua: jest.fn((...args) => real.cargarMetaAgua(...args)) };
});
jest.mock('../src/services/haptics', () => ({
  ...jest.requireActual('../src/services/haptics'),
  vibrarExito: jest.fn(),
}));
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
}));
jest.mock('../src/utils/alertUtils', () => ({
  ...jest.requireActual('../src/utils/alertUtils'),
  mostrarAlerta: jest.fn(),
}));

const HOY = '2026-11-28';
const AYER = '2026-11-27';
const MAS = 'Añadir un vaso de agua, 250 mililitros';
const MENOS = 'Quitar un vaso de agua';

const sembrar = (mapa) => AsyncStorage.setItem(storage.STORAGE_KEY_AGUA, JSON.stringify(mapa));
const leer = async () => JSON.parse((await AsyncStorage.getItem(storage.STORAGE_KEY_AGUA)) ?? '{}');
const boton = (nombre) => screen.getByRole('button', { name: nombre });
const esperarCifra = (texto) => screen.findByText(texto);

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  const real = jest.requireActual('../src/services/storage');
  storage.sumarAgua.mockImplementation((...args) => real.sumarAgua(...args));
  const realMeta = jest.requireActual('../src/services/preferenciaMetaAgua');
  cargarMetaAgua.mockImplementation((...args) => realMeta.cargarMetaAgua(...args));
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

describe('formato', () => {
  test.each([
    [0, '0 ml'],
    [250, '250 ml'],
    [750, '750 ml'],
    [1000, '1 L'],
    [1250, '1,25 L'],
    [1500, '1,5 L'],
    [2000, '2 L'],
    [10000, '10 L'],
  ])('%i ml → %s', (ml, esperado) => {
    expect(formatearCantidadAgua(ml)).toBe(esperado);
  });

  test('la cadena completa lleva la meta', () => {
    expect(textoAgua(250)).toBe('250 ml de 2 L');
    expect(textoAgua(1250)).toBe('1,25 L de 2 L');
  });
});

describe('CA-3: tarjeta de agua', () => {
  it('con 0, «− 250 ml» está desactivado y «+ 250 ml» no', async () => {
    await render(<TarjetaAgua fecha={HOY} />);
    await esperarCifra('0 ml de 2 L');
    expect(boton(MENOS)).toBeDisabled();
    expect(boton(MAS)).not.toBeDisabled();
    expect(screen.getByText('− 250 ml')).toBeTruthy();
    expect(screen.getByText('+ 250 ml')).toBeTruthy();
  });

  it('al tocar «+ 250 ml» se ve «250 ml de 2 L», se anuncia y se guarda', async () => {
    await render(<TarjetaAgua fecha={HOY} />);
    await esperarCifra('0 ml de 2 L');
    await fireEvent.press(boton(MAS));
    expect(await esperarCifra('250 ml de 2 L')).toBeTruthy();
    expect(anunciar).toHaveBeenCalledWith('Agua: 250 ml de 2 L');
    expect(storage.sumarAgua).toHaveBeenCalledWith(HOY, 250);
    expect(await leer()).toEqual({ [HOY]: 250 });
    expect(screen.getByRole('progressbar', { name: 'Agua: 250 ml de 2 L' })).toBeTruthy();
    expect(boton(MENOS)).not.toBeDisabled();
  });

  it('dos vasos y quitar uno; con 1,25 L la cifra va en litros', async () => {
    await sembrar({ [HOY]: 1000 });
    await render(<TarjetaAgua fecha={HOY} />);
    await esperarCifra('1 L de 2 L');
    await fireEvent.press(boton(MAS));
    await esperarCifra('1,25 L de 2 L');
    await fireEvent.press(boton(MAS));
    await esperarCifra('1,5 L de 2 L');
    await fireEvent.press(boton(MENOS));
    await esperarCifra('1,25 L de 2 L');
    expect(anunciar).toHaveBeenLastCalledWith('Agua: 1,25 L de 2 L');
  });

  it('un día pasado muestra su propia cantidad', async () => {
    await sembrar({ [HOY]: 500, [AYER]: 1750 });
    const vista = await render(<TarjetaAgua fecha={AYER} />);
    await esperarCifra('1,75 L de 2 L');
    await vista.rerender(<TarjetaAgua fecha={HOY} />);
    await esperarCifra('500 ml de 2 L');
  });

  it('al llegar a 2000 ml el háptico de éxito suena una sola vez por día', async () => {
    await sembrar({ [HOY]: 1750 });
    await render(<TarjetaAgua fecha={HOY} />);
    await esperarCifra('1,75 L de 2 L');
    await fireEvent.press(boton(MAS));
    await esperarCifra('2 L de 2 L');
    expect(vibrarExito).toHaveBeenCalledTimes(1);
    await fireEvent.press(boton(MAS));
    await esperarCifra('2,25 L de 2 L');
    await fireEvent.press(boton(MENOS));
    await fireEvent.press(boton(MENOS));
    await esperarCifra('1,75 L de 2 L');
    await fireEvent.press(boton(MAS));
    await esperarCifra('2 L de 2 L');
    expect(vibrarExito).toHaveBeenCalledTimes(1);
  });

  it('abrir un día que ya está en la meta no hace sonar el háptico', async () => {
    await sembrar({ [HOY]: 2000 });
    await render(<TarjetaAgua fecha={HOY} />);
    await esperarCifra('2 L de 2 L');
    await fireEvent.press(boton(MAS));
    await esperarCifra('2,25 L de 2 L');
    expect(vibrarExito).not.toHaveBeenCalled();
  });

  it('con 10000 ml «+ 250 ml» queda desactivado', async () => {
    await sembrar({ [HOY]: 10000 });
    await render(<TarjetaAgua fecha={HOY} />);
    await esperarCifra('10 L de 2 L');
    expect(boton(MAS)).toBeDisabled();
    expect(boton(MENOS)).not.toBeDisabled();
  });

  it('si falla el guardado aparece una alerta y la cifra no cambia', async () => {
    storage.sumarAgua.mockRejectedValueOnce(new Error('disco lleno'));
    await sembrar({ [HOY]: 500 });
    await render(<TarjetaAgua fecha={HOY} />);
    await esperarCifra('500 ml de 2 L');
    await fireEvent.press(boton(MAS));
    expect(mostrarAlerta).toHaveBeenCalledWith('No se pudo guardar el agua', 'Inténtalo de nuevo en un momento.');
    expect(screen.getByText('500 ml de 2 L')).toBeTruthy();
    expect(anunciar).not.toHaveBeenCalled();
    expect(boton(MAS)).not.toBeDisabled();
  });

  it('mientras guarda los botones se desactivan y un segundo toque no suma', async () => {
    let resolver;
    storage.sumarAgua.mockImplementationOnce(
      () =>
        new Promise((r) => {
          resolver = r;
        })
    );
    await render(<TarjetaAgua fecha={HOY} />);
    await esperarCifra('0 ml de 2 L');
    await fireEvent.press(boton(MAS));
    expect(boton(MAS)).toBeDisabled();
    await fireEvent.press(boton(MAS));
    expect(storage.sumarAgua).toHaveBeenCalledTimes(1);
    await act(async () => resolver({ [HOY]: 250 }));
    await esperarCifra('250 ml de 2 L');
    expect(boton(MAS)).not.toBeDisabled();
  });

  it('si la fecha cambia mientras guarda, la respuesta no se aplica al día nuevo', async () => {
    await sembrar({ [AYER]: 750 });
    let resolver;
    storage.sumarAgua.mockImplementationOnce(
      () =>
        new Promise((r) => {
          resolver = r;
        })
    );
    const vista = await render(<TarjetaAgua fecha={HOY} />);
    await esperarCifra('0 ml de 2 L');
    await fireEvent.press(boton(MAS));
    await vista.rerender(<TarjetaAgua fecha={AYER} />);
    await esperarCifra('750 ml de 2 L');
    await act(async () => resolver({ [HOY]: 1900, [AYER]: 750 }));
    expect(screen.getByText('750 ml de 2 L')).toBeTruthy();
    expect(screen.queryByText('1,9 L de 2 L')).toBeNull();
    expect(anunciar).not.toHaveBeenCalled();
    expect(vibrarExito).not.toHaveBeenCalled();
    expect(boton(MAS)).not.toBeDisabled();
  });
});

describe('CA-2: meta de agua configurable (Spec 066)', () => {
  const CAMBIAR = 'Cambiar meta de agua';
  const leerPreferenciasGuardadas = async () =>
    JSON.parse((await AsyncStorage.getItem(CLAVE_PREFERENCIAS)) ?? '{}');

  it('«Cambiar meta» abre el selector con los 5 chips y marca la meta actual', async () => {
    await render(<TarjetaAgua fecha={HOY} />);
    await esperarCifra('0 ml de 2 L');
    expect(boton(CAMBIAR)).toBeCollapsed();
    expect(screen.queryByLabelText('Meta diaria de agua')).toBeNull();
    await fireEvent.press(boton(CAMBIAR));
    expect(boton(CAMBIAR)).toBeExpanded();
    expect(screen.getByLabelText('Meta diaria de agua')).toBeTruthy();
    const radios = screen.getAllByRole('radio');
    expect(radios.map((r) => r.props.accessibilityLabel)).toEqual(['1,5 L', '2 L', '2,5 L', '3 L', '3,5 L']);
    expect(screen.getByRole('radio', { name: '2 L' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '3 L' })).not.toBeChecked();
  });

  it('elegir «3 L» muestra «… de 3 L», guarda 3000, cierra y anuncia', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ sonidos: false }));
    await sembrar({ [HOY]: 500 });
    await render(<TarjetaAgua fecha={HOY} />);
    await esperarCifra('500 ml de 2 L');
    await fireEvent.press(boton(CAMBIAR));
    await fireEvent.press(screen.getByRole('radio', { name: '3 L' }));
    expect(await esperarCifra('500 ml de 3 L')).toBeTruthy();
    expect(await leerPreferenciasGuardadas()).toEqual({ sonidos: false, metaAguaMl: 3000 });
    expect(anunciar).toHaveBeenCalledWith('Meta de agua: 3 L');
    expect(screen.queryByLabelText('Meta diaria de agua')).toBeNull();
    expect(screen.getByRole('progressbar', { name: 'Agua: 500 ml de 3 L' })).toBeTruthy();
  });

  it('con 2500 ml y meta de 3 L, «+» no vibra; al llegar a 3000 vibra una vez', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ metaAguaMl: 3000 }));
    await sembrar({ [HOY]: 2000 });
    await render(<TarjetaAgua fecha={HOY} />);
    await esperarCifra('2 L de 3 L');
    await fireEvent.press(boton(MAS));
    await esperarCifra('2,25 L de 3 L');
    await fireEvent.press(boton(MAS));
    await esperarCifra('2,5 L de 3 L');
    expect(vibrarExito).not.toHaveBeenCalled();
    await fireEvent.press(boton(MAS));
    await esperarCifra('2,75 L de 3 L');
    expect(vibrarExito).not.toHaveBeenCalled();
    await fireEvent.press(boton(MAS));
    await esperarCifra('3 L de 3 L');
    expect(vibrarExito).toHaveBeenCalledTimes(1);
    expect(anunciar).toHaveBeenLastCalledWith('Agua: 3 L de 3 L');
  });

  it('si falla el guardado de la meta aparece una alerta y la meta anterior se queda', async () => {
    await render(<TarjetaAgua fecha={HOY} />);
    await esperarCifra('0 ml de 2 L');
    AsyncStorage.setItem.mockImplementationOnce(() => Promise.reject(new Error('disco lleno')));
    await fireEvent.press(boton(CAMBIAR));
    await fireEvent.press(screen.getByRole('radio', { name: '3,5 L' }));
    expect(mostrarAlerta).toHaveBeenCalledWith('No se pudo guardar la meta de agua', 'Inténtalo de nuevo en un momento.');
    expect(screen.getByText('0 ml de 2 L')).toBeTruthy();
    expect(screen.getByRole('radio', { name: '2 L' })).toBeChecked();
  });

  it('una carga tardía de la meta no pisa la que la persona acaba de elegir', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ metaAguaMl: 1500 }));
    let soltarCarga;
    cargarMetaAgua.mockImplementationOnce(
      () =>
        new Promise((r) => {
          soltarCarga = () => r(1500);
        })
    );
    await render(<TarjetaAgua fecha={HOY} />);
    await esperarCifra('0 ml de 2 L');
    await fireEvent.press(boton(CAMBIAR));
    await fireEvent.press(screen.getByRole('radio', { name: '3 L' }));
    await esperarCifra('0 ml de 3 L');
    await act(async () => soltarCarga());
    expect(screen.getByText('0 ml de 3 L')).toBeTruthy();
  });
});
