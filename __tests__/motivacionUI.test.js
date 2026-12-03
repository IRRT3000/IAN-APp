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
  const props = (entrenos, meta, cambiarMeta = jest.fn()) => ({
    semana: resumenSemanaEntrenos(entrenos, HOY, meta),
    meta,
    cargado: true,
    cambiarMeta,
  });

  it('etiquetas accesibles, puntos ocultos y estado en plural', async () => {
    await render(<TarjetaMotivacion {...props([e('2026-11-23'), e('2026-11-25')], 4)} />);
    expect(screen.getByLabelText('Esta semana: 2 de 4 días')).toBeTruthy();
    expect(screen.getByRole('image').props.accessibilityLabel).toBe(
      'Esta semana entrenaste 2 de 4 días: lunes y miércoles'
    );
    expect(screen.getByText('Te faltan 2 días para tu meta.')).toBeTruthy();
    expect(screen.queryAllByTestId(/^punto-/)).toHaveLength(0);
    expect(screen.getAllByTestId(/^punto-/, { includeHiddenElements: true })).toHaveLength(7);
    // Spec 099, CA-2: sin racha ni comodines en textos ni etiquetas.
    expect(screen.queryByText(/racha|comod/i)).toBeNull();
    expect(screen.queryByLabelText(/racha|comod/i)).toBeNull();
  });

  it('singular, sin entrenos y meta cumplida', async () => {
    await render(<TarjetaMotivacion {...props([], 1)} />);
    expect(screen.getByRole('image').props.accessibilityLabel).toBe('Esta semana entrenaste 0 de 1 día: aún no entrenaste');
    expect(screen.getByLabelText('Esta semana: 0 de 1 día')).toBeTruthy();
    expect(screen.getByText('Te falta 1 día para tu meta.')).toBeTruthy();
  });

  it('meta cumplida', async () => {
    await render(<TarjetaMotivacion {...props([e(HOY)], 1)} />);
    expect(screen.getByText('Meta de la semana cumplida.')).toBeTruthy();
  });

  it('Spec 111 (D2): con la meta superada no dice «2 de 1», sino «2 días» y meta cumplida', async () => {
    const ayer = '2026-11-27';
    await render(<TarjetaMotivacion {...props([e(HOY), e(ayer)], 1)} />);
    expect(screen.getByLabelText('Esta semana: meta cumplida, 2 días')).toBeTruthy();
    expect(screen.getByText('2')).toBeTruthy();
    expect(screen.getByText('días')).toBeTruthy();
    expect(screen.queryByText(/2 de 1/)).toBeNull();
    expect(screen.getByRole('image').props.accessibilityLabel).toMatch(/^Esta semana entrenaste 2 días, meta cumplida:/);
  });

  it('«Cambiar meta» muestra 7 radios; elegir 5 guarda, anuncia y oculta', async () => {
    const cambiarMeta = jest.fn();
    await render(<TarjetaMotivacion {...props([], 3, cambiarMeta)} />);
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
    await render(<TarjetaMotivacion {...props([], 3)} cargado={false} />);
    expect(screen.queryByText('Esta semana')).toBeNull();
    expect(screen.getByTestId('reserva-tarjeta-motivacion', { includeHiddenElements: true })).toBeTruthy();
  });
});

describe('useMotivacionEntrenos', () => {
  it('no lee los descansos y devuelve sus claves (Spec 099, CA-3; Spec 123 suma 2)', async () => {
    const espia = jest.spyOn(storage, 'cargarDiasDescanso');
    const { result } = await renderHook(() => useMotivacionEntrenos({ entrenamientos: [e(HOY)], fechaHoy: HOY }));
    await act(async () => {});
    expect(result.current.cargado).toBe(true);
    // Spec 123: se suman la cuenta efectiva y la guardada de la meta.
    expect(Object.keys(result.current).sort()).toEqual(['cambiarMeta', 'cargado', 'cuenta', 'cuentaGuardada', 'meta', 'semana']);
    expect(espia).toHaveBeenCalledTimes(0);
    espia.mockRestore();
  });

  it('un aviso de meta antes de terminar la carga gana a la carga', async () => {
    let terminarCarga;
    const espia = jest
      .spyOn(preferencia, 'cargarMetaSemanal')
      .mockImplementation(() => new Promise((r) => { terminarCarga = r; }));
    const { result } = await renderHook(() => useMotivacionEntrenos({ entrenamientos: [], fechaHoy: HOY }));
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
  it('muestra la semana con su etiqueta, también sin diasConActividad', async () => {
    const hoy = storage.obtenerFechaLocal();
    await render(<EntrenamientosView entrenamientos={[e(hoy), e(hoy)]} />);
    expect(await screen.findByLabelText('Esta semana: 1 de 3 días')).toBeTruthy();
    // Spec 292 (CA-1): cifra principal «1» + «de 3 entrenos esta semana».
    expect(screen.getByText('de 3 entrenos esta semana')).toBeTruthy();
    expect(screen.queryByText(/racha/i)).toBeNull();
  });

  it('Spec 111, CA-7: con la meta alcanzada dice «Meta cumplida · 1 día», no «Semana 1 de 1»', async () => {
    await preferencia.guardarMetaSemanal(1);
    const hoy = storage.obtenerFechaLocal();
    await render(<EntrenamientosView entrenamientos={[e(hoy)]} />);
    expect(await screen.findByLabelText('Esta semana: meta cumplida, 1 día')).toBeTruthy();
    // Spec 292 (CA-1): la cifra lleva check y salvia; el texto «Meta cumplida» queda en la etiqueta.
    expect(screen.getByText('de 1 entrenos esta semana')).toBeTruthy();
    expect(screen.queryByText('1 de 1 día esta semana')).toBeNull();
  });
});
