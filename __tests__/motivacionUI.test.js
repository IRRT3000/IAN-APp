/**
 * Motivación en Inicio y Entrenos (Spec 034, CA-4).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import TarjetaMotivacion from '../src/components/TarjetaMotivacion';
import EntrenamientosView from '../src/components/EntrenamientosView';
import { resumenSemanaEntrenos } from '../src/utils/motivacionEntrenos';
import { useMotivacionEntrenos } from '../src/utils/useMotivacionEntrenos';
import * as preferencia from '../src/services/preferenciaMetaSemanal';
import * as storage from '../src/services/storage';
import { anunciar } from '../src/utils/accesibilidad';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/LiveModeModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
}));

const HOY = '2026-11-28'; // sábado
const e = (fecha) => ({ id: `${fecha}-${Math.random()}`, fecha, ejercicio: 'Press', series: 1, repeticiones: 5 });

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe('TarjetaMotivacion', () => {
  const props = (entrenos, meta, racha, cambiarMeta = jest.fn()) => ({
    racha,
    semana: resumenSemanaEntrenos(entrenos, HOY, meta),
    meta,
    cargado: true,
    cambiarMeta,
  });

  it('etiquetas accesibles, puntos ocultos y estado en plural', async () => {
    await render(<TarjetaMotivacion {...props([e('2026-11-23'), e('2026-11-25')], 4, { actual: 3, mejor: 9 })} />);
    expect(screen.getByLabelText('Racha: 3 días seguidos. Mejor racha: 9 días')).toBeTruthy();
    expect(screen.getByLabelText('Esta semana: 2 de 4 días')).toBeTruthy();
    expect(screen.getByRole('image').props.accessibilityLabel).toBe(
      'Esta semana entrenaste 2 de 4 días: lunes y miércoles'
    );
    expect(screen.getByText('Te faltan 2 días para tu meta.')).toBeTruthy();
    expect(screen.queryAllByTestId(/^punto-/)).toHaveLength(0);
    expect(screen.getAllByTestId(/^punto-/, { includeHiddenElements: true })).toHaveLength(7);
  });

  it('singular, sin entrenos y meta cumplida', async () => {
    await render(<TarjetaMotivacion {...props([], 1, { actual: 1, mejor: 1 })} />);
    expect(screen.getByLabelText('Racha: 1 día seguido. Mejor racha: 1 día')).toBeTruthy();
    expect(screen.getByRole('image').props.accessibilityLabel).toBe('Esta semana entrenaste 0 de 1 día: aún no entrenaste');
    expect(screen.getByLabelText('Esta semana: 0 de 1 día')).toBeTruthy();
    expect(screen.getByText('Te falta 1 día para tu meta.')).toBeTruthy();
  });

  it('meta cumplida', async () => {
    await render(<TarjetaMotivacion {...props([e(HOY)], 1, { actual: 1, mejor: 1 })} />);
    expect(screen.getByText('Meta de la semana cumplida.')).toBeTruthy();
  });

  it('«Cambiar meta» muestra 7 radios; elegir 5 guarda, anuncia y oculta', async () => {
    const cambiarMeta = jest.fn();
    await render(<TarjetaMotivacion {...props([], 3, { actual: 0, mejor: 0 }, cambiarMeta)} />);
    const boton = screen.getByRole('button', { name: 'Cambiar meta semanal' });
    expect(boton).not.toBeExpanded();
    await fireEvent.press(boton);
    expect(screen.getByRole('button', { name: 'Cambiar meta semanal' })).toBeExpanded();
    expect(screen.getAllByRole('radio')).toHaveLength(7);
    expect(screen.getByRole('radio', { name: '3 días por semana' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '1 día por semana' })).not.toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: '5 días por semana' }));
    expect(cambiarMeta).toHaveBeenCalledWith(5);
    expect(anunciar).toHaveBeenCalledWith('Meta semanal: 5 días por semana');
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
  });

  it('no se muestra mientras no ha cargado', async () => {
    await render(<TarjetaMotivacion {...props([], 3, { actual: 0, mejor: 0 })} cargado={false} />);
    expect(screen.queryByText('MOTIVACIÓN')).toBeNull();
  });
});

describe('useMotivacionEntrenos', () => {
  it('un array nuevo en cada render no vuelve a cargar los descansos', async () => {
    const espia = jest.spyOn(storage, 'cargarDiasDescanso');
    const { result, rerender } = await renderHook(
      ({ recarga }) => useMotivacionEntrenos({ entrenamientos: [], fechaHoy: HOY, recarga }),
      { initialProps: { recarga: ['2026-11-20'] } }
    );
    await act(async () => {});
    expect(result.current.cargado).toBe(true);
    await rerender({ recarga: ['2026-11-20'] });
    await rerender({ recarga: ['2026-11-20'] });
    expect(espia).toHaveBeenCalledTimes(1);
    await rerender({ recarga: ['2026-11-20', HOY] });
    await act(async () => {});
    expect(espia).toHaveBeenCalledTimes(2);
    espia.mockRestore();
  });

  it('una versión nueva recarga los descansos aunque los días con actividad no cambien', async () => {
    const espia = jest.spyOn(storage, 'cargarDiasDescanso').mockResolvedValueOnce([]).mockResolvedValueOnce(['2026-11-27']);
    const entrenos = [e('2026-11-26'), e(HOY)];
    const { result, rerender } = await renderHook(
      ({ recarga }) => useMotivacionEntrenos({ entrenamientos: entrenos, fechaHoy: HOY, recarga }),
      { initialProps: { recarga: 1 } }
    );
    await act(async () => {});
    expect(result.current.racha.actual).toBe(1);
    await rerender({ recarga: 2 });
    await act(async () => {});
    expect(espia).toHaveBeenCalledTimes(2);
    expect(result.current.racha.actual).toBe(2);
    espia.mockRestore();
  });

  it('un aviso de meta antes de terminar la carga gana a la carga', async () => {
    let terminarCarga;
    const espia = jest
      .spyOn(preferencia, 'cargarMetaSemanal')
      .mockImplementation(() => new Promise((r) => { terminarCarga = r; }));
    const { result } = await renderHook(() => useMotivacionEntrenos({ entrenamientos: [], fechaHoy: HOY, recarga: [] }));
    await act(async () => {
      await preferencia.guardarMetaSemanal(6);
    });
    await act(async () => {
      terminarCarga(2);
    });
    expect(result.current.meta).toBe(6);
    espia.mockRestore();
  });
});

describe('línea de Entrenos', () => {
  it('muestra semana y racha con su etiqueta, también sin diasConActividad', async () => {
    const hoy = storage.obtenerFechaLocal();
    await render(<EntrenamientosView entrenamientos={[e(hoy), e(hoy)]} />);
    expect(await screen.findByLabelText('Esta semana 1 de 3 días. Racha de 1 día')).toBeTruthy();
    expect(screen.getByText('Semana 1/3 · Racha 1 día')).toBeTruthy();
  });
});
