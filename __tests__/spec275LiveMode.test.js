/**
 * Spec 275, etapa 275b: Live Mode con el objetivo de la regla única (CA-3), peso 0 con barra (CA-5), pregunta y
 * «Volver a la sugerencia» (CA-6, CA-7, C2) y «M:SS» y «±5 s» en segundos (CA-9, CA-10, C1). Sin snapshots ni Gemini.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { AccessibilityInfo, Keyboard, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import LiveModeModal from '../src/components/LiveModeModal';
import * as alertUtils from '../src/utils/alertUtils';
import * as sonidos from '../src/services/sonidos';
import { anunciar } from '../src/utils/accesibilidad';
import { cargarSesionActivaDraft } from '../src/services/storage';
import { TEXTO_ESTANCAMIENTO } from '../src/components/entrenamientos/TarjetaUltimaSesion';
import { filasCambiadas, filasDeSugerencia, filasSonSugerencia } from '../src/utils/progresionSugerida';

jest.mock('../src/utils/useTemporizadorDescanso', () => ({
  useTemporizadorDescanso: () => ({
    activo: false,
    terminado: false,
    restante: 0,
    iniciar: jest.fn(),
    sumar: jest.fn(),
    saltar: jest.fn(),
  }),
}));
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
  anunciarError: jest.fn(),
}));
jest.mock('../src/services/haptics', () => {
  const real = jest.requireActual('../src/services/haptics');
  return Object.fromEntries(Object.keys(real).map((k) => [k, typeof real[k] === 'function' ? jest.fn() : real[k]]));
});

const NBSP = ' ';
const BANCA = { id: 'e1', nombre: 'Press de banca', grupoMuscular: 'Pecho', implemento: 'Barra' };
const PLANCHA = { id: 'e3', nombre: 'Plancha', grupoMuscular: 'Core', implemento: 'Corporal' };
const ULTIMA = {
  fecha: '2026-11-29',
  series: [
    { peso: 80, repeticiones: 8 },
    { peso: 80, repeticiones: 8 },
    { peso: 77.5, repeticiones: 7 },
  ],
};
const ULTIMA_12 = { fecha: '2026-11-29', series: [{ peso: 60, repeticiones: 12 }, { peso: 60, repeticiones: 12 }] };
const pendiente = (extra = {}) => ({
  basadaEn: '2026-11-29',
  tipo: 'subirPeso',
  modo: 'carga',
  series: [
    { peso: 82.5, repeticiones: 8 },
    { peso: 82.5, repeticiones: 8 },
    { peso: 82.5, repeticiones: 8 },
  ],
  creadoEn: 1,
  ...extra,
});
const SUG = pendiente();
const TEXTO_AVISO = `Sugerencia de tu próxima sesión: 82,5${NBSP}kg × 8, 8, 8. Puedes cambiar cualquier dato.`;

const vaciar = () =>
  act(async () => {
    for (let i = 0; i < 25; i += 1) await Promise.resolve();
  });
const props = (extra = {}) => ({
  visible: true,
  ejercicioActivo: BANCA,
  onTerminarEjercicio: jest.fn(() => Promise.resolve(true)),
  onDescartarEjercicio: jest.fn(),
  onSaltarEjercicio: jest.fn(),
  ...extra,
});
const montar = async (extra = {}) => {
  const p = props(extra);
  const vista = await render(<LiveModeModal {...p} />);
  await screen.findByLabelText(/^(Repeticiones, serie 1|Segundos de la serie 1)$/);
  await vaciar();
  return { ...p, vista };
};
const filas = () => screen.queryAllByLabelText(/^(Repeticiones, serie|Segundos de la serie) \d+$/);
const valores = () =>
  filas().map((f, i) => {
    const peso = screen.queryByLabelText(`Peso en kilogramos, serie ${i + 1}`);
    return `${peso ? peso.props.value : '-'}/${f.props.value}`;
  });
const pulsar = async (name) => {
  await fireEvent.press(screen.getByRole('button', { name }));
  await vaciar();
};
const guardar = () => pulsar('Terminar y guardar ejercicio');
const responder = async (texto) => {
  const boton = espiaAlerta.mock.calls.at(-1)[2].find((b) => b.text === texto);
  await act(async () => {
    await boton.onPress();
  });
  await vaciar();
};

let espiaAlerta;
beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  espiaAlerta = jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
  jest.spyOn(Keyboard, 'addListener').mockImplementation(() => ({ remove: () => {} }));
});
const osOriginal = Platform.OS;
afterEach(() => {
  jest.restoreAllMocks();
  Platform.OS = osOriginal;
});

const ULTIMA_70 = {
  fecha: '2026-11-29',
  series: [
    { peso: 70, repeticiones: 8 },
    { peso: 70, repeticiones: 8 },
    { peso: 70, repeticiones: 8 },
  ],
};
const OBJ_REPS = {
  tipo: 'reps',
  series: [
    { peso: 70, repeticiones: 9 },
    { peso: 70, repeticiones: 8 },
    { peso: 70, repeticiones: 8 },
  ],
  explicacion: 'Completaste todas las series la última vez.',
};
const SUG_CORPORAL = pendiente({ tipo: 'subirReps', modo: 'corporal', series: [12, 12, 12].map((r) => ({ peso: 0, repeticiones: r })) });

describe('filasCambiadas y conPeso (puras)', () => {
  test('filasCambiadas: sin cargadas, false; peso, reps o número de filas distintos, true', () => {
    const cargadas = filasDeSugerencia(SUG);
    expect(filasCambiadas(cargadas, null)).toBe(false);
    expect(filasCambiadas(cargadas.map((f) => ({ ...f, copiaAuto: undefined })), cargadas)).toBe(false);
    expect(filasCambiadas(cargadas.slice(1), cargadas)).toBe(true);
    expect(filasCambiadas(cargadas.map((f, i) => (i === 1 ? { ...f, peso: '80' } : f)), cargadas)).toBe(true);
    expect(filasCambiadas(cargadas.map((f, i) => (i === 2 ? { ...f, repeticiones: '9' } : f)), cargadas)).toBe(true);
  });

  test('conPeso: «0» solo en peso corporal; por defecto, como antes', () => {
    expect(filasDeSugerencia(SUG_CORPORAL).map((f) => f.peso)).toEqual(['', '', '']);
    expect(filasDeSugerencia(SUG_CORPORAL, { conPeso: true }).map((f) => f.peso)).toEqual(['0', '0', '0']);
    expect(filasDeSugerencia(SUG, { conPeso: true }).map((f) => f.peso)).toEqual(['82,5', '82,5', '82,5']);
    const filas0 = filasDeSugerencia(SUG_CORPORAL, { conPeso: true });
    expect(filasSonSugerencia(filas0, SUG_CORPORAL, { conPeso: true })).toBe(true);
    expect(filasSonSugerencia(filas0, SUG_CORPORAL)).toBe(false);
  });
});

describe('CA-3: objetivo con la regla única', () => {
  test('con `objetivoProgresion`, su texto, su explicación y «Usar objetivo» carga esas series', async () => {
    await montar({ ultimaSesion: ULTIMA_70, objetivoProgresion: OBJ_REPS });
    expect(screen.getByText('Objetivo de hoy: 70 × 9 · 70 × 8 · 70 × 8 kg')).toBeTruthy();
    expect(screen.getByText('Completaste todas las series la última vez.')).toBeTruthy();
    await pulsar(/^Usar el objetivo de hoy/);
    expect(valores()).toEqual(['70/9', '70/8', '70/8']);
  });

  test('con null, sin «Objetivo de hoy»', async () => {
    await montar({ ultimaSesion: ULTIMA_70, objetivoProgresion: null });
    expect(screen.queryByText(/^Objetivo de hoy/)).toBeNull();
    expect(screen.queryByRole('button', { name: /^Usar el objetivo de hoy/ })).toBeNull();
  });

  test('con undefined, el objetivo de la Spec 083 como antes', async () => {
    await montar({ ultimaSesion: ULTIMA_12 });
    expect(screen.getByText(/^Objetivo de hoy: /)).toBeTruthy();
    expect(screen.getByText('Llegaste a 12: toca subir peso')).toBeTruthy();
  });

  test('con una descarga, sin el aviso de estancamiento y con el porqué de la descarga', async () => {
    const descarga = {
      tipo: 'descarga',
      series: [63, 63, 63].map((peso) => ({ peso, repeticiones: 8 })),
      explicacion: 'Llevas 3 sesiones sin superar tu mejor marca.',
    };
    await montar({ ultimaSesion: ULTIMA_70, objetivoProgresion: descarga, estancado: { sesiones: 3 } });
    expect(screen.queryByText(TEXTO_ESTANCAMIENTO)).toBeNull();
    expect(screen.getByText('Llevas 3 sesiones sin superar tu mejor marca.')).toBeTruthy();
  });
});

describe('CA-5: sugerencia de peso corporal con barra', () => {
  test('filas con «0» y, sin tocar, «¿Hiciste la sugerencia tal cual?» guarda 3 × 0 kg × 12', async () => {
    const p = await montar({ sugerencia: SUG_CORPORAL, ultimaSesion: ULTIMA });
    expect(valores()).toEqual(['0/12', '0/12', '0/12']);
    await guardar();
    expect(espiaAlerta.mock.calls.at(-1)[0]).toBe('¿Hiciste la sugerencia tal cual?');
    await responder('Sí, guardar');
    expect(p.onTerminarEjercicio.mock.calls[0][0].seriesDetalle.map((s) => [s.peso, s.repeticiones])).toEqual([
      [0, 12],
      [0, 12],
      [0, 12],
    ]);
  });
});

describe('CA-6 y CA-7: «Usar lo de la última vez» y «Volver a la sugerencia»', () => {
  test('sin tocar, carga sin preguntar y el aviso cambia', async () => {
    await montar({ sugerencia: SUG, ultimaSesion: ULTIMA });
    await pulsar('Usar lo de la última vez');
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(valores()).toEqual(['80/8', '80/8', '77,5/7']);
    expect(screen.getByTestId('aviso-sugerencia')).toBeTruthy();
    expect(screen.getByText('Cargaste las series de la última vez.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Volver a la sugerencia' })).toBeTruthy();
  });

  test('tocando una fila, pregunta; «Cancelar» deja la fila y «Cambiar» carga', async () => {
    await montar({ sugerencia: SUG, ultimaSesion: ULTIMA });
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '10');
    await vaciar();
    await pulsar('Usar lo de la última vez');
    const [titulo, mensaje, botones] = espiaAlerta.mock.calls.at(-1);
    expect(titulo).toBe('¿Cambiar tus series por las de la última vez?');
    expect(mensaje).toBe('Se pierden los cambios que hiciste.');
    expect(botones.map((b) => b.text)).toEqual(['Cancelar', 'Cambiar']);
    // «Cancelar» no tiene acción: nada cambia.
    expect(botones[0].onPress).toBeUndefined();
    expect(valores()).toEqual(['82,5/10', '82,5/8', '82,5/8']);
    await pulsar('Usar lo de la última vez');
    await responder('Cambiar');
    expect(valores()).toEqual(['80/8', '80/8', '77,5/7']);
  });

  test('«Volver a la sugerencia» deja sus filas, guarda el borrador, vuelve al aviso y anuncia', async () => {
    await montar({ sugerencia: SUG, ultimaSesion: ULTIMA });
    await pulsar('Usar lo de la última vez');
    await pulsar('Volver a la sugerencia');
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(valores()).toEqual(['82,5/8', '82,5/8', '82,5/8']);
    expect(screen.getByText(TEXTO_AVISO)).toBeTruthy();
    expect(anunciar).toHaveBeenCalledWith('Sugerencia cargada');
    expect((await cargarSesionActivaDraft())?.seriesDetalle?.map((s) => s.peso)).toEqual(['82,5', '82,5', '82,5']);
  });

  test('«Volver a la sugerencia» con filas tocadas pregunta', async () => {
    await montar({ sugerencia: SUG, ultimaSesion: ULTIMA });
    await pulsar('Usar lo de la última vez');
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 2'), '6');
    await vaciar();
    await pulsar('Volver a la sugerencia');
    expect(espiaAlerta.mock.calls.at(-1)[0]).toBe('¿Cambiar tus series por la sugerencia?');
    await responder('Cambiar');
    expect(valores()).toEqual(['82,5/8', '82,5/8', '82,5/8']);
  });

  test('C2: al reabrir un borrador con la sugerencia sin tocar, tocar una fila hace preguntar', async () => {
    await montar({ sugerencia: SUG, ultimaSesion: ULTIMA, draftInicial: { seriesDetalle: filasDeSugerencia(SUG) } });
    expect(screen.getByText(TEXTO_AVISO)).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 3'), '7');
    await vaciar();
    await pulsar('Usar lo de la última vez');
    expect(espiaAlerta.mock.calls.at(-1)[0]).toBe('¿Cambiar tus series por las de la última vez?');
  });
});

describe('CA-9 y CA-10: segundos en la plancha', () => {
  const seg = () => screen.getByLabelText('Segundos de la serie 1');
  const teclear = async (...textos) => {
    for (const t of textos) {
      await fireEvent.changeText(seg(), t);
      await vaciar();
    }
  };

  test('«1», «1:», «1:3», «1:30» tecla a tecla acaba en «90»', async () => {
    await montar({ ejercicioActivo: PLANCHA });
    await teclear('1', '1:');
    expect(seg().props.value).toBe('1:');
    await teclear('1:3');
    expect(seg().props.value).toBe('1:3');
    await teclear('1:30');
    expect(seg().props.value).toBe('90');
  });

  test('«1:75» no cambia el campo y «1:7» tras «1:» lo deja en «1:»', async () => {
    await montar({ ejercicioActivo: PLANCHA });
    await teclear('45', '1:75');
    expect(seg().props.value).toBe('45');
    await teclear('1', '1:', '1:7');
    expect(seg().props.value).toBe('1:');
  });

  test('«1:» y salir del campo deja «60»', async () => {
    await montar({ ejercicioActivo: PLANCHA });
    await teclear('1', '1:');
    await fireEvent(seg(), 'blur');
    await vaciar();
    expect(seg().props.value).toBe('60');
  });

  test('«1:3» y «Terminar» guarda 63 s', async () => {
    const p = await montar({ ejercicioActivo: PLANCHA });
    await teclear('1', '1:', '1:3');
    await guardar();
    expect(p.onTerminarEjercicio).toHaveBeenCalledTimes(1);
    const [serie] = p.onTerminarEjercicio.mock.calls[0][0].seriesDetalle;
    expect(serie).toMatchObject({ repeticiones: 63, segundos: true });
  });

  test('«+5 s» suma 5 y el lector dice «Sumar 5 s»', async () => {
    Platform.OS = 'web';
    await montar({ ejercicioActivo: PLANCHA });
    await teclear('30');
    expect(seg().props.accessibilityActions[0].label).toBe('Sumar 5 s');
    await fireEvent(seg(), 'focus');
    await pulsar(`+5${NBSP}s: sumar a la serie 1`);
    expect(seg().props.value).toBe('35');
    await pulsar(`\u22125${NBSP}s: restar a la serie 1`);
    expect(seg().props.value).toBe('30');
    expect(anunciar).toHaveBeenCalledWith('Serie 1: 30 segundos');
  });
});
