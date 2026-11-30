/**
 * Objetivo de hoy por serie y estancamiento (Spec 083, CA-1 a CA-4).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import LiveModeModal from '../src/components/LiveModeModal';
import { resumenSeriesCorto } from '../src/components/entrenamientos/TarjetaUltimaSesion';
import { detectarEstancamiento, ejercicioEstancado, objetivoDeHoy } from '../src/utils/objetivoSerie';
import { siguienteAccion } from '../src/utils/siguienteAccion';
import * as storage from '../src/services/storage';
import { anunciar } from '../src/utils/accesibilidad';

jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  guardarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  eliminarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  cargarSesionActivaDraft: jest.fn(() => Promise.resolve(null)),
}));
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
  anunciarError: jest.fn(),
}));

const s = (peso, repeticiones) => ({ peso, repeticiones });
const obj = (...series) => objetivoDeHoy({ fecha: '2026-11-25', series });

describe('objetivoDeHoy (CA-1)', () => {
  it('una repetición más', () => {
    expect(obj(s(60, 10), s(60, 8))).toEqual({ tipo: 'reps', series: [s(60, 11), s(60, 9)] });
  });
  it('todas en 12: sube el peso y vuelve a 8', () => {
    expect(obj(s(60, 12), s(60, 12))).toEqual({ tipo: 'peso', series: [s(62.5, 8), s(62.5, 8)] });
    expect(obj(s(15, 12))).toEqual({ tipo: 'peso', series: [s(16, 8)] });
    expect(obj(s(17.5, 12))).toEqual({ tipo: 'peso', series: [s(18.5, 8)] });
    expect(obj(s(60, 15), s(60, 12)).tipo).toBe('peso');
  });
  it('peso corporal: siempre una repetición más, sin tope', () => {
    expect(obj(s(0, 15))).toEqual({ tipo: 'reps', series: [s(0, 16)] });
  });
  it('nunca baja de lo hecho', () => {
    expect(obj(s(60, 12), s(60, 10)).series).toEqual([s(60, 12), s(60, 11)]);
    expect(obj(s(60, 13), s(60, 10)).series).toEqual([s(60, 13), s(60, 11)]);
  });
  it('series mixtas y reps en 0', () => {
    expect(obj(s(0, 10), s(40, 12))).toEqual({ tipo: 'peso', series: [s(0, 11), s(42.5, 8)] });
    expect(obj(s(40, 0), s(40, 12))).toEqual({ tipo: 'reps', series: [s(40, 1), s(40, 12)] });
  });
  it('null sin sesión', () => {
    expect(objetivoDeHoy(null)).toBeNull();
    expect(objetivoDeHoy({ fecha: '2026-11-25', series: [] })).toBeNull();
  });
  it('resumen mixto', () => {
    expect(resumenSeriesCorto([s(0, 9), s(0, 8)])).toBe('Mi peso × 9 · Mi peso × 8');
    expect(resumenSeriesCorto([s(0, 9), s(20, 8)])).toBe('Mi peso × 9 · 20 × 8 kg');
  });
});

const dia = (fecha, mejor1RM, pesoMaximo = 60) => ({ fecha, mejor1RM, pesoMaximo });

describe('detectarEstancamiento (CA-2)', () => {
  it('con 3 sesiones, null', () => {
    expect(detectarEstancamiento([dia('a', 80), dia('b', 79), dia('c', 78)])).toBeNull();
  });
  it('4 sesiones con las 3 últimas por debajo o igual', () => {
    expect(detectarEstancamiento([dia('a', 80), dia('b', 80), dia('c', 79), dia('d', 78)])).toEqual({ sesiones: 3 });
  });
  it('con una de las 3 últimas por encima, null', () => {
    expect(detectarEstancamiento([dia('a', 80), dia('b', 79), dia('c', 81), dia('d', 78)])).toBeNull();
  });
  it('sin 1RM usa el peso máximo', () => {
    const h = [dia('a', 0, 40), dia('b', 0, 40), dia('c', 0, 37.5), dia('d', 0, 37.5)];
    expect(detectarEstancamiento(h)).toEqual({ sesiones: 3 });
    expect(detectarEstancamiento([...h.slice(0, 3), dia('d', 0, 42.5)])).toBeNull();
  });
  it('Spec 171 (CA-3): si la última sesión supera a la anterior, no se avisa aunque no llegue al mejor', () => {
    const h = [dia('a', 0, 80), dia('b', 0, 70), dia('c', 0, 68), dia('d', 0, 72)];
    expect(detectarEstancamiento(h)).toBeNull();
    expect(detectarEstancamiento([...h.slice(0, 3), dia('d', 0, 68)])).toEqual({ sesiones: 3 });
  });
  it('peso corporal nunca se marca', () => {
    expect(detectarEstancamiento([dia('a', 0, 0), dia('b', 0, 0), dia('c', 0, 0), dia('d', 0, 0)])).toBeNull();
  });
});

const reg = (fecha, ejercicio, peso, reps) => ({
  id: `${fecha}-${ejercicio}`,
  fecha,
  ejercicio,
  creadoEn: 1,
  series: 1,
  peso,
  repeticiones: reps,
  seriesDetalle: [{ serie: 1, peso: String(peso), repeticiones: String(reps) }],
});

describe('ejercicioEstancado e Inicio (CA-4)', () => {
  const HOY = '2026-11-28';
  const estancadoPress = [
    reg('2026-11-01', 'Press banca', 80, 5),
    reg('2026-11-08', 'Press banca', 77.5, 5),
    reg('2026-11-15', 'Press banca', 77.5, 5),
    reg('2026-11-22', 'press bánca', 75, 5),
  ];
  it('devuelve el nombre de la última vez', () => {
    expect(ejercicioEstancado(estancadoPress, HOY)).toEqual({ nombre: 'press bánca' });
  });
  it('fuera de 30 días no cuenta', () => {
    expect(ejercicioEstancado(estancadoPress, '2027-01-10')).toBeNull();
  });
  it('desempate por el más reciente y luego por nombre', () => {
    const sentadilla = ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-22'].map((f) => reg(f, 'Sentadilla', 100, 5));
    expect(ejercicioEstancado([...estancadoPress, ...sentadilla], HOY)).toEqual({ nombre: 'press bánca' });
  });
  it('el más reciente gana aunque vaya después por nombre', () => {
    const sentadilla = ['2026-11-04', '2026-11-11', '2026-11-18', '2026-11-25'].map((f) => reg(f, 'Sentadilla', 100, 5));
    expect(ejercicioEstancado([...estancadoPress, ...sentadilla], HOY)).toEqual({ nombre: 'Sentadilla' });
  });
  it('ignora registros con fecha futura', () => {
    const futura = reg('2026-12-05', 'Press banca', 90, 5);
    expect(ejercicioEstancado([...estancadoPress, futura], HOY)).toEqual({ nombre: 'press bánca' });
  });
  it('siguienteAccion: regla estancamiento antes de «al día»', () => {
    const base = {
      perfilCompleto: true,
      hayMeta: true,
      ejerciciosHoy: 1,
      diasEntrenadosSemana: 3,
      metaSemanal: 3,
      proteinas: 120,
      metaProteinas: 120,
      aguaMl: 3000,
      metaAgua: 3000,
      comidasHoy: 2,
      kcal: 2000,
      metaKcal: 2000,
    };
    expect(siguienteAccion({ ...base, estancado: { nombre: 'Press banca' } }, 20)).toMatchObject({
      id: 'estancamiento',
      texto: 'Press banca lleva 3 sesiones sin mejorar. Prueba bajar un poco el peso y sumar repeticiones.',
      accion: { id: 'entreno', texto: 'Ir a Entrenos' },
    });
    expect(siguienteAccion({ ...base, estancado: null }, 20).id).toBe('al-dia');
    expect(siguienteAccion({ ...base, ejerciciosHoy: 0, diasEntrenadosSemana: 1, estancado: { nombre: 'X' } }, 9).id).toBe(
      'entreno'
    );
  });
});

describe('Live Mode (CA-3)', () => {
  const EJERCICIO = { id: 'e1', nombre: 'Press banca', grupoMuscular: 'Pecho', implemento: 'Barra' };
  const ULTIMA = { fecha: '2026-11-25', series: [s(60, 10), s(60, 8)] };
  const montar = (props) =>
    render(
      <LiveModeModal
        visible
        ejercicioActivo={EJERCICIO}
        onTerminarEjercicio={jest.fn(() => Promise.resolve(true))}
        onDescartarEjercicio={jest.fn()}
        {...props}
      />
    );

  it('muestra el objetivo y «Usar objetivo» lo carga', async () => {
    await montar({ ultimaSesion: ULTIMA });
    expect(screen.getByText('Objetivo de hoy: 60 × 11 · 60 × 9 kg')).toBeTruthy();
    expect(screen.getByText('Una repetición más que la última vez')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Usar el objetivo de hoy: 60 × 11 · 60 × 9 kg' }));
    expect(screen.getByLabelText('Repeticiones, serie 1').props.value).toBe('11');
    expect(screen.getByLabelText('Repeticiones, serie 2').props.value).toBe('9');
    expect(storage.guardarSesionActivaDraft).toHaveBeenCalled();
    expect(anunciar).toHaveBeenCalledWith('Objetivo de hoy cargado');
  });

  it('con estancamiento muestra el aviso', async () => {
    await montar({ ultimaSesion: ULTIMA, estancado: { sesiones: 3 } });
    expect(screen.getByText(/^Llevas 3 sesiones sin mejorar en este ejercicio/)).toBeTruthy();
  });
});
