/**
 * Entrenos v2 (Spec 040, CA-1, CA-2) y repetir la última sesión en Live Mode (CA-3, CA-4; Spec 036).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import EntrenamientosView from '../src/components/EntrenamientosView';
import LiveModeModal from '../src/components/LiveModeModal';
import { resumenSeriesCorto, etiquetaRepetir } from '../src/components/entrenamientos/TarjetaUltimaSesion';
import * as storage from '../src/services/storage';
import { anunciar } from '../src/utils/accesibilidad';
import { etiquetaFecha } from '../src/utils/etiquetasFecha';
import { usarDomingo } from '../test-utils/relojFijo';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  guardarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  eliminarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  cargarSesionActivaDraft: jest.fn(() => Promise.resolve(null)),
  cargarCatalogoPersonalizado: jest.fn(() => Promise.resolve([])),
}));
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
  anunciarError: jest.fn(),
}));

const EJERCICIO = { id: 'e1', nombre: 'Press banca', grupoMuscular: 'Pecho', implemento: 'Barra' };
const reg = (id, fecha, series, extra = {}) => ({
  id,
  ejercicio: 'Press banca',
  fecha,
  creadoEn: 1,
  grupoMuscular: 'Pecho',
  implemento: 'Barra',
  series: series.length,
  repeticiones: series.reduce((a, [, r]) => a + r, 0),
  pesoMaximo: Math.max(...series.map(([p]) => p)),
  seriesDetalle: series.map(([peso, repeticiones], i) => ({ serie: i + 1, peso, repeticiones })),
  ...extra,
});
const ayer = () => {
  const d = new Date();
  return storage.obtenerFechaLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1));
};

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe('CA-1: lista de hoy', () => {
  it('encabezado, resumen del día, contador y acción principal', async () => {
    const hoy = storage.obtenerFechaLocal();
    // 3 × 10 × 30 = 900 y 2 × 10 × 20 = 400 → 1300 kg; el segundo es legado (sin volumenTotal).
    const lista = [
      reg('a', hoy, [[30, 10], [30, 10], [30, 10]], { volumenTotal: 900 }),
      { id: 'b', ejercicio: 'Remo', fecha: hoy, series: 2, repeticiones: 10, peso: 20 },
    ];
    await render(<EntrenamientosView entrenamientos={lista} diasConActividad={[hoy]} onEntrenamientosActualizados={jest.fn()} />);
    await act(async () => {});
    expect(screen.getByRole('header', { name: 'Entrenos' })).toBeTruthy();
    expect(screen.getByLabelText('Ejercicios: 2')).toBeTruthy();
    expect(screen.getByLabelText('Series: 5')).toBeTruthy();
    expect(screen.getByLabelText('Kilos movidos: 1300 kg')).toBeTruthy();
    expect(screen.getByText('Hoy · 2 ejercicios')).toBeTruthy();
    // Spec 292 (CA-1): la semana es una cifra principal («1» + «de 3 entrenos esta semana»).
    expect(screen.getByText(/^de \d entrenos esta semana$/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Empezar ejercicio' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Buscar en catálogo de ejercicios' })).toBeTruthy();
    expect(screen.getByText('3 series · máx 30 kg · volumen 900 kg')).toBeTruthy();
    expect(screen.queryByText(/ejercicio\(s\)/)).toBeNull();
    expect(screen.queryByText(/Lbs/)).toBeNull();
  });

  it('vacío: una frase sin botón extra', async () => {
    await render(<EntrenamientosView entrenamientos={[]} diasConActividad={[]} />);
    await act(async () => {});
    // Spec 054: el vacío dice qué hacer.
    expect(screen.getByText('Aún no hay ejercicios hoy.')).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Hoy' })).toBeTruthy();
    expect(screen.queryByText(/0 ejercicios/)).toBeNull();
  });
});

describe('CA-2: día pasado', () => {
  // Spec 141: reloj fijo (solo `Date`) en domingo 29/11/2026: ayer es el sábado, sexto día de la semana lunes-domingo.
  usarDomingo();
  // Spec 051: el día pasado ya no es de solo lectura (se puede añadir y corregir).
  it('banner con fecha legible, acciones para completar el día, y «Volver a hoy»', async () => {
    const lista = [reg('p', ayer(), [[50, 8]])];
    await render(<EntrenamientosView entrenamientos={lista} diasConActividad={[ayer()]} />);
    await act(async () => {});
    const dias = screen.getAllByRole('radio');
    await fireEvent.press(dias[5]);
    const legible = etiquetaFecha(ayer(), { conAnio: false });
    expect(screen.getByText(`Viendo el ${legible}`)).toBeTruthy();
    // Spec 099, CA-4: la línea de la semana solo sale hoy.
    expect(screen.queryByText(/^Semana \d\/\d$/)).toBeNull();
    expect(screen.getByText(`${legible} · 1 ejercicio`)).toBeTruthy();
    expect(screen.queryByText(new RegExp(ayer()))).toBeNull();
    expect(screen.getByText('Puedes añadir o corregir registros de este día.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Empezar ejercicio' })).toBeNull();
    expect(screen.getByRole('button', { name: `Añadir ejercicio al ${legible}` })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Buscar en catálogo de ejercicios' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Más opciones de Press banca' })); // Spec 152: menú «…»
    expect(screen.getByRole('button', { name: 'Editar Press banca' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Volver a hoy' }));
    expect(screen.queryByText(/^Viendo el /)).toBeNull();
    expect(screen.getByRole('button', { name: 'Empezar ejercicio' })).toBeTruthy();
  });
});

const ULTIMA = { fecha: '2026-11-25', series: [{ peso: 60, repeticiones: 10 }, { peso: 60, repeticiones: 8 }, { peso: 55.5, repeticiones: 8 }] };
const montarLive = (props = {}) =>
  render(
    <LiveModeModal
      visible
      ejercicioActivo={EJERCICIO}
      onTerminarEjercicio={jest.fn(() => Promise.resolve(true))}
      onDescartarEjercicio={jest.fn()}
      {...props}
    />
  );

describe('CA-3: repetir la última sesión', () => {
  it('la tarjeta carga las series, guarda el borrador y desaparece', async () => {
    const vista = await montarLive({ ultimaSesion: ULTIMA });
    // Spec 060: badge sin anglicismo.
    expect(screen.getByText('En curso')).toBeTruthy();
    expect(screen.queryByText('LIVE MODE')).toBeNull();
    expect(screen.getByText(/^La última vez · /)).toBeTruthy();
    expect(screen.getByText('60 × 10 · 60 × 8 · 55,5 × 8 kg')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: /^Repetir las 3 series del / }));
    expect(screen.getByLabelText('Peso en kilogramos, serie 3').props.value).toBe('55,5'); // Spec 106: con coma
    expect(screen.getByLabelText('Repeticiones, serie 2').props.value).toBe('8');
    expect(storage.guardarSesionActivaDraft).toHaveBeenCalledWith(
      expect.objectContaining({
        seriesDetalle: [
          { serie: 1, peso: '60', repeticiones: '10' },
          { serie: 2, peso: '60', repeticiones: '8' },
          { serie: 3, peso: '55,5', repeticiones: '8' },
        ],
      })
    );
    expect(anunciar).toHaveBeenCalledWith('Series de la última vez cargadas');
    expect(screen.queryByText(/^La última vez · /)).toBeNull();
    // La vista no cambia draftInicial a media sesión (plan 040): un rerender con las mismas props no reinicia la tabla.
    await vista.rerender(
      <LiveModeModal
        visible
        ejercicioActivo={EJERCICIO}
        ultimaSesion={ULTIMA}
        onTerminarEjercicio={jest.fn(() => Promise.resolve(true))}
        onDescartarEjercicio={jest.fn()}
      />
    );
    expect(screen.getByLabelText('Peso en kilogramos, serie 3').props.value).toBe('55,5'); // Spec 106: con coma
  });

  it('no sale en edición, con borrador con datos ni sin última sesión', async () => {
    await montarLive({ ultimaSesion: ULTIMA, registroEditando: reg('h1', storage.obtenerFechaLocal(), [[60, 10]]) });
    expect(screen.queryByText(/^La última vez · /)).toBeNull();
    await montarLive({
      ultimaSesion: ULTIMA,
      draftInicial: { ejercicio: 'Press banca', seriesDetalle: [{ serie: 1, peso: '40', repeticiones: '5' }] },
    });
    expect(screen.queryByText(/^La última vez · /)).toBeNull();
    await montarLive({ ultimaSesion: null });
    expect(screen.queryByText(/^La última vez · /)).toBeNull();
  });

  it('resumen con más de 5 series y etiqueta con el número real', () => {
    const muchas = Array.from({ length: 7 }, () => ({ peso: 20, repeticiones: 12 }));
    expect(resumenSeriesCorto(muchas)).toBe('20 × 12 · 20 × 12 · 20 × 12 · 20 × 12 · 20 × 12 kg · +2');
    expect(etiquetaRepetir({ fecha: '2026-11-25', series: muchas })).toMatch(/^Repetir las 7 series del /);
    expect(etiquetaRepetir({ fecha: '2026-11-25', series: [muchas[0]] })).toMatch(/^Repetir la serie del /);
  });
});

describe('CA-4: valores anteriores en gris', () => {
  it('el placeholder de cada fila es la serie anterior', async () => {
    await montarLive({ ultimaSesion: ULTIMA });
    expect(screen.getByLabelText('Peso en kilogramos, serie 1').props.placeholder).toBe('60');
    expect(screen.getByLabelText('Repeticiones, serie 1').props.placeholder).toBe('10');
  });

  // Spec 112 (RF-6): sin dato anterior, la unidad en vez de un «0» que parezca un dato.
  it('sin historial el placeholder es la unidad, no 0', async () => {
    await montarLive({ ultimaSesion: null });
    expect(screen.getByLabelText('Peso en kilogramos, serie 1').props.placeholder).toBe('kg');
    expect(screen.getByLabelText('Repeticiones, serie 1').props.placeholder).toBe('reps');
  });
});
