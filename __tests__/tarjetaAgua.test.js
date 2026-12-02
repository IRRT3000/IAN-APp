/**
 * Tarjeta «Agua» de Nutrición (Spec 063, CA-3). Spec 073: la meta llega por props (la carga NutricionView)
 * y la tarjeta ya no tiene selector propio; aquí se fija en 2 L con `metaGuardada`.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import TarjetaAgua, { formatearCantidadAgua, textoAgua } from '../src/components/nutricion/TarjetaAgua';
import * as storage from '../src/services/storage';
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
const MAS = '+ 250 ml: añadir un vaso de agua';
const MENOS = '− 250 ml: quitar un vaso de agua';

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
    await render(<TarjetaAgua fecha={HOY} metaGuardada={2000} />);
    await esperarCifra('0 ml de 2 L');
    expect(boton(MENOS)).toBeDisabled();
    expect(boton(MAS)).not.toBeDisabled();
    expect(screen.getByText('− 250 ml')).toBeTruthy();
    expect(screen.getByText('+ 250 ml')).toBeTruthy();
  });

  it('al tocar «+ 250 ml» se ve «250 ml de 2 L», se anuncia y se guarda', async () => {
    await render(<TarjetaAgua fecha={HOY} metaGuardada={2000} />);
    await esperarCifra('0 ml de 2 L');
    await fireEvent.press(boton(MAS));
    expect(await esperarCifra('250 ml de 2 L')).toBeTruthy();
    expect(anunciar).toHaveBeenCalledWith('Sumaste 250 mililitros de agua. Agua: 250 ml de 2 L');
    expect(storage.sumarAgua).toHaveBeenCalledWith(HOY, 250);
    expect(await leer()).toEqual({ [HOY]: 250 });
    expect(screen.getByRole('progressbar', { name: 'Agua: 250 ml de 2 L' })).toBeTruthy();
    expect(boton(MENOS)).not.toBeDisabled();
  });

  it('dos vasos y quitar uno; con 1,25 L la cifra va en litros', async () => {
    await sembrar({ [HOY]: 1000 });
    await render(<TarjetaAgua fecha={HOY} metaGuardada={2000} />);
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
    const vista = await render(<TarjetaAgua fecha={AYER} metaGuardada={2000} />);
    await esperarCifra('1,75 L de 2 L');
    await vista.rerender(<TarjetaAgua fecha={HOY} metaGuardada={2000} />);
    await esperarCifra('500 ml de 2 L');
  });

  it('al llegar a 2000 ml el háptico de éxito suena una sola vez por día', async () => {
    await sembrar({ [HOY]: 1750 });
    await render(<TarjetaAgua fecha={HOY} metaGuardada={2000} />);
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
    await render(<TarjetaAgua fecha={HOY} metaGuardada={2000} />);
    await esperarCifra('2 L de 2 L');
    await fireEvent.press(boton(MAS));
    await esperarCifra('2,25 L de 2 L');
    expect(vibrarExito).not.toHaveBeenCalled();
  });

  it('con 10000 ml «+ 250 ml» queda desactivado', async () => {
    await sembrar({ [HOY]: 10000 });
    await render(<TarjetaAgua fecha={HOY} metaGuardada={2000} />);
    await esperarCifra('10 L de 2 L');
    expect(boton(MAS)).toBeDisabled();
    expect(boton(MENOS)).not.toBeDisabled();
  });

  it('si falla el guardado aparece una alerta y la cifra no cambia', async () => {
    storage.sumarAgua.mockRejectedValueOnce(new Error('disco lleno'));
    await sembrar({ [HOY]: 500 });
    await render(<TarjetaAgua fecha={HOY} metaGuardada={2000} />);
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
    await render(<TarjetaAgua fecha={HOY} metaGuardada={2000} />);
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
    const vista = await render(<TarjetaAgua fecha={HOY} metaGuardada={2000} />);
    await esperarCifra('0 ml de 2 L');
    await fireEvent.press(boton(MAS));
    await vista.rerender(<TarjetaAgua fecha={AYER} metaGuardada={2000} />);
    await esperarCifra('750 ml de 2 L');
    await act(async () => resolver({ [HOY]: 1900, [AYER]: 750 }));
    expect(screen.getByText('750 ml de 2 L')).toBeTruthy();
    expect(screen.queryByText('1,9 L de 2 L')).toBeNull();
    expect(anunciar).not.toHaveBeenCalled();
    expect(vibrarExito).not.toHaveBeenCalled();
    expect(boton(MAS)).not.toBeDisabled();
  });
});

describe('Spec 073: meta por props, automática según el perfil', () => {
  it('sin meta propia, la meta sale del perfil (80 kg, 4 días → 2,5 L; Spec 257)', async () => {
    await render(<TarjetaAgua fecha={HOY} metaGuardada={null} perfil={{ pesoKgActual: 80, alturaCm: 180, diasEntrenoSemana: 4, onboardingCompletado: true }} />);
    await esperarCifra('0 ml de 2,5 L');
    expect(screen.queryByLabelText('Cambiar meta de agua')).toBeNull();
  });

  it('con meta de 3 L, «+» no vibra en 2500 y vibra una vez al llegar a 3000', async () => {
    await sembrar({ [HOY]: 2500 });
    await render(<TarjetaAgua fecha={HOY} metaGuardada={3000} />);
    await esperarCifra('2,5 L de 3 L');
    await fireEvent.press(boton(MAS));
    await esperarCifra('2,75 L de 3 L');
    expect(vibrarExito).not.toHaveBeenCalled();
    await fireEvent.press(boton(MAS));
    await esperarCifra('3 L de 3 L');
    expect(vibrarExito).toHaveBeenCalledTimes(1);
  });

  it('mientras la meta no está cargada, los botones están desactivados', async () => {
    await render(<TarjetaAgua fecha={HOY} metaGuardada={null} metaCargada={false} />);
    await act(async () => {});
    expect(boton(MAS)).toBeDisabled();
  });

  it('incrustada no pinta su propia tarjeta y sigue sumando', async () => {
    await render(<TarjetaAgua fecha={HOY} metaGuardada={2000} incrustada />);
    await esperarCifra('0 ml de 2 L');
    await fireEvent.press(boton(MAS));
    await esperarCifra('250 ml de 2 L');
    expect((await leer())[HOY]).toBe(250);
  });
});
