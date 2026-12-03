/**
 * Spec 280: Live Mode al retomar con sugerencia (CA-1 a CA-3), peso corporal sin «0» (CA-4), doble toque al saltar
 * (CA-5) y el peso en cascada al marcar (CA-6). Sin snapshots ni Gemini.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { AccessibilityInfo, Keyboard } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import LiveModeModal from '../src/components/LiveModeModal';
import * as alertUtils from '../src/utils/alertUtils';
import * as sonidos from '../src/services/sonidos';
import { filasDeSugerencia } from '../src/utils/progresionSugerida';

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

const NBSP = ' ';
const BANCA = { id: 'e1', nombre: 'Press de banca', grupoMuscular: 'Pecho', implemento: 'Barra' };
const DOMINADAS = { id: 'e2', nombre: 'Dominadas pronadas', grupoMuscular: 'Espalda', implemento: 'Corporal' };
const REMO = { id: 'e4', nombre: 'Remo con barra', grupoMuscular: 'Espalda', implemento: 'Barra' };
const ULTIMA = {
  fecha: '2026-11-29',
  series: [
    { peso: 80, repeticiones: 8 },
    { peso: 80, repeticiones: 8 },
    { peso: 77.5, repeticiones: 7 },
  ],
};
const SUG = {
  basadaEn: '2026-11-29',
  tipo: 'subirPeso',
  modo: 'carga',
  series: [
    { peso: 82.5, repeticiones: 8 },
    { peso: 82.5, repeticiones: 8 },
    { peso: 82.5, repeticiones: 8 },
  ],
  creadoEn: 1,
};
const TEXTO_AVISO = `Sugerencia de tu próxima sesión: 82,5${NBSP}kg × 8, 8, 8. Puedes cambiar cualquier dato.`;
const TEXTO_RETOMADO = `Retomaste tus series. Tu sugerencia: 82,5${NBSP}kg × 8, 8, 8.`;
const BORRADOR_CAMBIADO = {
  seriesDetalle: [
    { serie: 1, peso: '85', repeticiones: '8' },
    { serie: 2, peso: '82,5', repeticiones: '8' },
    { serie: 3, peso: '82,5', repeticiones: '8' },
  ],
};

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
  await screen.findByLabelText('Repeticiones, serie 1');
  await vaciar();
  return { ...p, vista };
};
const filas = () => screen.queryAllByLabelText(/^Repeticiones, serie \d+$/);
const peso = (n) => screen.getByLabelText(`Peso en kilogramos, serie ${n}`);
const valores = () => filas().map((f, i) => `${peso(i + 1).props.value}/${f.props.value}`);
const pulsar = async (name) => {
  await fireEvent.press(screen.getByRole('button', { name }));
  await vaciar();
};
const responder = async (texto) => {
  const boton = espiaAlerta.mock.calls.at(-1)[2].find((b) => b.text === texto);
  await act(async () => {
    await boton.onPress();
  });
  await vaciar();
};

let espiaAlerta;
let ahora;
beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  espiaAlerta = jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
  jest.spyOn(Keyboard, 'addListener').mockImplementation(() => ({ remove: () => {} }));
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe('CA-1 a CA-3: retomar con sugerencia', () => {
  test('borrador cambiado: aviso «Retomaste tus series» y «Volver a la sugerencia» pregunta; «Cambiar» la carga', async () => {
    await montar({ sugerencia: SUG, ultimaSesion: ULTIMA, draftInicial: BORRADOR_CAMBIADO });
    expect(valores()).toEqual(['85/8', '82,5/8', '82,5/8']);
    expect(screen.getByText(TEXTO_RETOMADO)).toBeTruthy();
    expect(screen.queryByText(TEXTO_AVISO)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Usar lo de la última vez' })).toBeNull();
    await pulsar('Volver a la sugerencia');
    expect(espiaAlerta.mock.calls.at(-1)[0]).toBe('¿Cambiar tus series por la sugerencia?');
    await responder('Cambiar');
    expect(valores()).toEqual(['82,5/8', '82,5/8', '82,5/8']);
    expect(screen.getByText(TEXTO_AVISO)).toBeTruthy();
    expect(screen.queryByText(TEXTO_RETOMADO)).toBeNull();
    expect(screen.getByRole('button', { name: 'Usar lo de la última vez' })).toBeTruthy();
  });

  test('«Cancelar» no cambia nada', async () => {
    await montar({ sugerencia: SUG, ultimaSesion: ULTIMA, draftInicial: BORRADOR_CAMBIADO });
    await pulsar('Volver a la sugerencia');
    const [, , botones] = espiaAlerta.mock.calls.at(-1);
    expect(botones.find((x) => x.text === 'Cancelar')).toEqual({ text: 'Cancelar', style: 'cancel' });
    expect(valores()).toEqual(['85/8', '82,5/8', '82,5/8']);
    expect(screen.getByText(TEXTO_RETOMADO)).toBeTruthy();
  });

  test('borrador con la sugerencia sin tocar: el aviso de la Spec 273', async () => {
    await montar({ sugerencia: SUG, ultimaSesion: ULTIMA, draftInicial: { seriesDetalle: filasDeSugerencia(SUG) } });
    expect(screen.getByText(TEXTO_AVISO)).toBeTruthy();
    expect(screen.queryByText(TEXTO_RETOMADO)).toBeNull();
  });

  test('sin sugerencia, ningún aviso', async () => {
    await montar({ ultimaSesion: ULTIMA, draftInicial: BORRADOR_CAMBIADO });
    expect(screen.queryByTestId('aviso-sugerencia')).toBeNull();
  });
});

describe('CA-4: peso corporal sin «0»', () => {
  const ULTIMA_DOM = {
    fecha: '2026-11-29',
    series: [
      { peso: 0, repeticiones: 7 },
      { peso: 0, repeticiones: 6 },
      { peso: 0, repeticiones: 5 },
    ],
  };
  const OBJ_DOM = { tipo: 'reps', series: ULTIMA_DOM.series, explicacion: 'Una repetición más.' };

  test('«Usar objetivo» deja el peso vacío («Mi peso») y guarda 3 series de 0 kg', async () => {
    const p = await montar({ ejercicioActivo: DOMINADAS, ultimaSesion: ULTIMA_DOM, objetivoProgresion: OBJ_DOM });
    await pulsar(/^Usar el objetivo de hoy/);
    expect(valores()).toEqual(['/7', '/6', '/5']);
    expect(peso(1).props.placeholder).toBe('Mi peso');
    await pulsar('Terminar y guardar ejercicio');
    expect(p.onTerminarEjercicio.mock.calls[0][0].seriesDetalle.map((s) => [s.peso, s.repeticiones])).toEqual([
      [0, 7],
      [0, 6],
      [0, 5],
    ]);
  });

  test('«Repetir» deja el peso vacío', async () => {
    await montar({ ejercicioActivo: DOMINADAS, ultimaSesion: ULTIMA_DOM, objetivoProgresion: null });
    await pulsar(/^Repetir las 3 series/);
    expect(valores()).toEqual(['/7', '/6', '/5']);
  });

  test('«Repetir» con lastre de 10 kg deja «10»', async () => {
    const conLastre = { ...ULTIMA_DOM, series: ULTIMA_DOM.series.map((s) => ({ ...s, peso: 10 })) };
    await montar({ ejercicioActivo: DOMINADAS, ultimaSesion: conLastre, objetivoProgresion: null });
    await pulsar(/^Repetir las 3 series/);
    expect(valores()).toEqual(['10/7', '10/6', '10/5']);
  });
});

describe('CA-5: doble toque al saltar', () => {
  const PRENSA = { id: 'e5', nombre: 'Prensa de piernas 45°', grupoMuscular: 'Pierna', implemento: 'Máquina' };
  const rutina = (indice) => ({
    id: 'r1',
    nombre: 'Torso',
    indice,
    ejercicios: [
      { nombre: BANCA.nombre, series: 3, repeticiones: 8 },
      { nombre: PRENSA.nombre, series: 3, repeticiones: 10 },
      { nombre: REMO.nombre, series: 3, repeticiones: 8 },
    ],
  });
  const hoja = () => screen.queryByRole('header', { name: `Cómo se hace: ${PRENSA.nombre}` });

  test('a los 120 ms ni salta otra vez ni abre «Cómo se hace»; a los 700 ms sí lo abre', async () => {
    ahora = 1_000_000;
    jest.spyOn(Date, 'now').mockImplementation(() => ahora);
    const p = await montar({ rutinaEnCurso: rutina(0) });
    await pulsar(`Saltar ${BANCA.nombre}`);
    expect(p.onSaltarEjercicio).toHaveBeenCalledTimes(1);
    // El padre pasa al ejercicio siguiente, con sus botones en el mismo hueco.
    await p.vista.rerender(<LiveModeModal {...p} ejercicioActivo={PRENSA} rutinaEnCurso={rutina(1)} />);
    await vaciar();
    ahora += 120;
    await pulsar(`Cómo se hace: ${PRENSA.nombre}`);
    await pulsar(`Saltar ${PRENSA.nombre}`);
    expect(hoja()).toBeNull();
    expect(p.onSaltarEjercicio).toHaveBeenCalledTimes(1);
    ahora += 580;
    await pulsar(`Cómo se hace: ${PRENSA.nombre}`);
    expect(hoja()).toBeTruthy();
  });
});

describe('CA-6: el peso baja en cascada', () => {
  const RUTINA_REMO = { id: 'r2', nombre: 'Torso', indice: 0, ejercicios: [{ nombre: REMO.nombre, series: 3, repeticiones: 8 }] };
  const marcar = (n) => fireEvent.press(screen.getByRole('checkbox', { name: `Serie ${n} hecha` }));

  test('marcar la serie 1 con 40 × 12 deja la 2 y la 3 en 40 kg', async () => {
    await montar({ ejercicioActivo: REMO, rutinaEnCurso: RUTINA_REMO });
    expect(valores()).toEqual(['/8', '/8', '/8']);
    await fireEvent.changeText(peso(1), '40');
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '12');
    await marcar(1);
    await vaciar();
    expect(valores()).toEqual(['40/12', '40/8', '40/8']);
  });

  test('con la serie 2 escrita a mano, no se tocan ni la 2 ni la 3', async () => {
    await montar({ ejercicioActivo: REMO, rutinaEnCurso: RUTINA_REMO });
    await fireEvent.changeText(peso(2), '35');
    await fireEvent.changeText(peso(1), '40');
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '12');
    await marcar(1);
    await vaciar();
    expect(valores()).toEqual(['40/12', '35/8', '/8']);
  });
});
