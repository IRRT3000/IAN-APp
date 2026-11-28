/**
 * Microcelebración al cumplir la meta semanal (Spec 053, CA-1 y CA-2) y su clave fuera del respaldo.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, renderHook, screen, waitFor } from '@testing-library/react-native';
import EntrenamientosView from '../src/components/EntrenamientosView';
import TarjetaMotivacion from '../src/components/TarjetaMotivacion';
import { resumenSemanaEntrenos } from '../src/utils/motivacionEntrenos';
import {
  CLAVE_CELEBRACIONES,
  MENSAJE_META_CUMPLIDA,
  useCelebracionMetaSemanal,
} from '../src/utils/useCelebracionMetaSemanal';
import { TEXTO_META_CUMPLIDA } from '../src/components/entrenamientos/FranjaMetaCumplida';
import { CLAVE_PREFERENCIAS, reproducirSonido } from '../src/services/sonidos';
import { vibrarExito } from '../src/services/haptics';
import { anunciar } from '../src/utils/accesibilidad';
import * as storage from '../src/services/storage';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/LiveModeModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/services/haptics', () => ({
  ...jest.requireActual('../src/services/haptics'),
  vibrarExito: jest.fn(() => Promise.resolve()),
}));
jest.mock('../src/services/sonidos', () => ({
  ...jest.requireActual('../src/services/sonidos'),
  reproducirSonido: jest.fn(() => Promise.resolve()),
}));
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
  anunciarError: jest.fn(),
}));

const HOY = '2026-11-28'; // sábado; la semana empieza el lunes 2026-11-23
const LUNES = '2026-11-23';
const e = (fecha, id = `${fecha}-${Math.random()}`) => ({ id, fecha, ejercicio: 'Press', series: 1, repeticiones: 5 });
const semanaDe = (fechas, meta = 2, hoy = HOY) => resumenSemanaEntrenos(fechas.map((f) => e(f)), hoy, meta);

const leerGuardado = async () => JSON.parse((await AsyncStorage.getItem(CLAVE_CELEBRACIONES)) || 'null');
const esperar = () => act(async () => {
  await new Promise((r) => setTimeout(r, 0));
});

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe('CA-1: useCelebracionMetaSemanal', () => {
  // Spec 055: `cargado` va explícito; los casos de siempre parten de entrenos ya cargados.
  const montar = async (semana, cargado = true) =>
    renderHook(({ semana: s, cargado: c = true }) => useCelebracionMetaSemanal({ semana: s, cargado: c }), {
      initialProps: { semana, cargado },
    });

  it('Spec 055: sin cargar no fija el punto de partida; al cargar con la meta ya cumplida no celebra (un paso)', async () => {
    const { result, rerender } = await montar(semanaDe([]), false);
    await rerender({ semana: semanaDe(['2026-11-24', '2026-11-25']), cargado: true });
    await esperar();
    expect(result.current.celebrando).toBe(false);
    expect(vibrarExito).not.toHaveBeenCalled();
    expect(await leerGuardado()).toBeNull();
  });

  it('Spec 055: primero llegan los entrenos y después `cargado` (dos pasos): no celebra', async () => {
    const { result, rerender } = await montar(semanaDe([]), false);
    await rerender({ semana: semanaDe(['2026-11-24', '2026-11-25']), cargado: false });
    await esperar();
    await rerender({ semana: semanaDe(['2026-11-24', '2026-11-25']), cargado: true });
    await esperar();
    expect(result.current.celebrando).toBe(false);
    expect(vibrarExito).not.toHaveBeenCalled();
  });

  it('Spec 055: tras cargar celebra si después sube diasEntrenados hasta la meta', async () => {
    const { result, rerender } = await montar(semanaDe([], 2), false);
    await rerender({ semana: semanaDe(['2026-11-24'], 2), cargado: true });
    await esperar();
    expect(result.current.celebrando).toBe(false);
    await rerender({ semana: semanaDe(['2026-11-24', HOY], 2), cargado: true });
    await waitFor(() => expect(result.current.celebrando).toBe(true));
    expect(vibrarExito).toHaveBeenCalledTimes(1);
  });

  it('no celebra al montar con la meta ya cumplida', async () => {
    const { result } = await montar(semanaDe(['2026-11-24', '2026-11-25']));
    await esperar();
    expect(result.current.celebrando).toBe(false);
    expect(vibrarExito).not.toHaveBeenCalled();
    expect(await leerGuardado()).toBeNull();
  });

  it('no celebra mientras la semana no ha cargado (null) y luego llega ya cumplida', async () => {
    const { result, rerender } = await montar(null);
    await rerender({ semana: semanaDe(['2026-11-24', '2026-11-25']) });
    await esperar();
    expect(result.current.celebrando).toBe(false);
    expect(vibrarExito).not.toHaveBeenCalled();
  });

  it('celebra al pasar de no cumplida a cumplida y guarda el lunes', async () => {
    const { result, rerender } = await montar(semanaDe(['2026-11-24']));
    await rerender({ semana: semanaDe(['2026-11-24', HOY]) });
    await waitFor(() => expect(result.current.celebrando).toBe(true));
    expect(vibrarExito).toHaveBeenCalledTimes(1);
    expect(reproducirSonido).toHaveBeenCalledWith('exito');
    expect(anunciar).toHaveBeenCalledWith(MENSAJE_META_CUMPLIDA);
    expect(await leerGuardado()).toEqual({ metaSemanal: LUNES });
  });

  it('no celebra si la meta se cumple porque se bajó (sin un registro nuevo)', async () => {
    const { result, rerender } = await montar(semanaDe(['2026-11-24'], 2));
    await rerender({ semana: semanaDe(['2026-11-24'], 1) });
    await esperar();
    expect(result.current.celebrando).toBe(false);
    expect(vibrarExito).not.toHaveBeenCalled();
  });

  it('no celebra dos veces la misma semana, aunque se desmonte y vuelva a montar', async () => {
    const primero = await montar(semanaDe(['2026-11-24']));
    await primero.rerender({ semana: semanaDe(['2026-11-24', HOY]) });
    await waitFor(() => expect(primero.result.current.celebrando).toBe(true));
    await primero.unmount();

    // Se borra un registro (deja de estar cumplida) y se vuelve a registrar.
    const segundo = await montar(semanaDe(['2026-11-24']));
    await segundo.rerender({ semana: semanaDe(['2026-11-24', '2026-11-26']) });
    await esperar();
    expect(segundo.result.current.celebrando).toBe(false);
    expect(vibrarExito).toHaveBeenCalledTimes(1);
  });

  it('vuelve a celebrar la semana siguiente', async () => {
    await AsyncStorage.setItem(CLAVE_CELEBRACIONES, JSON.stringify({ metaSemanal: LUNES }));
    const HOY2 = '2026-12-01'; // martes; lunes 2026-11-30
    const { result, rerender } = await montar(semanaDe(['2026-11-30'], 2, HOY2));
    await rerender({ semana: semanaDe(['2026-11-30', HOY2], 2, HOY2) });
    await waitFor(() => expect(result.current.celebrando).toBe(true));
    expect(vibrarExito).toHaveBeenCalledTimes(1);
    expect(await leerGuardado()).toEqual({ metaSemanal: '2026-11-30' });
  });

  it('el cambio de semana se toma como nuevo punto de partida, sin celebrar', async () => {
    const { result, rerender } = await montar(semanaDe(['2026-11-24'], 2));
    await rerender({ semana: semanaDe(['2026-11-30', '2026-12-01'], 2, '2026-12-01') });
    await esperar();
    expect(result.current.celebrando).toBe(false);
    expect(vibrarExito).not.toHaveBeenCalled();
  });
});

describe('CA-2: franja en Entrenos', () => {
  it('al recibir una lista nueva que cumple la meta aparece la franja, vibra y se anuncia', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ metaSemanalEntrenos: 1 }));
    const hoy = storage.obtenerFechaLocal();
    const { rerender } = await render(
      <EntrenamientosView entrenamientos={[]} diasConActividad={[]} onEntrenamientosActualizados={jest.fn()} />
    );
    await esperar();
    expect(screen.queryByText(TEXTO_META_CUMPLIDA)).toBeNull();

    await rerender(
      <EntrenamientosView entrenamientos={[e(hoy, 'n1')]} diasConActividad={[hoy]} onEntrenamientosActualizados={jest.fn()} />
    );
    await waitFor(() => expect(screen.getByText(TEXTO_META_CUMPLIDA)).toBeTruthy());
    expect(screen.getByLabelText(TEXTO_META_CUMPLIDA)).toBeTruthy();
    expect(vibrarExito).toHaveBeenCalledTimes(1);
    expect(anunciar).toHaveBeenCalledWith(MENSAJE_META_CUMPLIDA);
  });

  it('abrir Entrenos con la meta ya cumplida no muestra la franja', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ metaSemanalEntrenos: 1 }));
    const hoy = storage.obtenerFechaLocal();
    await render(
      <EntrenamientosView entrenamientos={[e(hoy, 'n1')]} diasConActividad={[hoy]} onEntrenamientosActualizados={jest.fn()} />
    );
    await esperar();
    expect(screen.queryByText(TEXTO_META_CUMPLIDA)).toBeNull();
    expect(vibrarExito).not.toHaveBeenCalled();
  });
});

describe('RF-3: icono en «Esta semana»', () => {
  const props = (fechas, meta) => ({
    racha: { actual: 1, mejor: 1 },
    semana: semanaDe(fechas, meta),
    meta,
    cargado: true,
    cambiarMeta: jest.fn(),
  });

  it('cumplida: el estado sale en verde y no vibra', async () => {
    await render(<TarjetaMotivacion {...props([HOY], 1)} />);
    expect(screen.getByText('Meta de la semana cumplida.')).toBeTruthy();
    expect(vibrarExito).not.toHaveBeenCalled();
  });

  it('sin cumplir: el texto de siempre', async () => {
    await render(<TarjetaMotivacion {...props([], 3)} />);
    expect(screen.getByText('Te faltan 3 días para tu meta.')).toBeTruthy();
  });
});

describe('Respaldo', () => {
  it('la clave de celebraciones no viaja en el respaldo', () => {
    const { esClavePermitida } = require('../src/services/respaldo');
    expect(esClavePermitida(CLAVE_CELEBRACIONES)).toBe(false);
    expect(esClavePermitida(CLAVE_CELEBRACIONES, { incluirFotos: true })).toBe(false);
  });
});
