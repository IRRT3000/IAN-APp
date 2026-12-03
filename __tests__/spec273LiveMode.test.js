/**
 * Spec 273, etapa 273b: la sugerencia de «Mi próxima sesión» en Live Mode. Funciones puras (CA-5, CA-6, CA-8, CA-12)
 * y `LiveModeModal` real con la prop `sugerencia` (CA-4 a CA-8, CA-10 y CA-12). Lo de hoy sin la prop está fijado en
 * `spec273Caracterizacion.test.js`. Sin llamadas a Gemini.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { AccessibilityInfo, Keyboard } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import LiveModeModal from '../src/components/LiveModeModal';
import * as alertUtils from '../src/utils/alertUtils';
import * as sonidos from '../src/services/sonidos';
import { anunciar } from '../src/utils/accesibilidad';
import { cargarSesionActivaDraft } from '../src/services/storage';
import { STORAGE_KEY_PROGRESION_PENDIENTE } from '../src/services/progresionPendiente';
import {
  filasDeSugerencia,
  filasSonSugerencia,
  textoSeriesSugerencia,
  todasSugerenciaSinTocar,
} from '../src/utils/progresionSugerida';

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
const DOMINADAS = { id: 'e2', nombre: 'Dominadas', grupoMuscular: 'Espalda', implemento: 'Corporal' };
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
const item = (extra = {}) => ({ ejercicio: 'Press de banca', series: 4, repeticiones: 10, ...extra });
const rutina = (ejercicios) => ({ id: 'r1', nombre: 'Empuje', indice: 0, ejercicios });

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
afterEach(() => {
  jest.restoreAllMocks();
});

describe('funciones puras', () => {
  test('textoSeriesSugerencia: carga, corporal, tiempo y pesos distintos', () => {
    expect(textoSeriesSugerencia(SUG)).toBe(`82,5${NBSP}kg × 8, 8, 8`);
    expect(
      textoSeriesSugerencia(pendiente({ modo: 'corporal', series: [11, 11, 10].map((r) => ({ peso: 0, repeticiones: r })) }))
    ).toBe('11, 11, 10 repeticiones');
    expect(
      textoSeriesSugerencia(
        pendiente({ modo: 'tiempo', series: [45, 45, 45].map((r) => ({ peso: 0, repeticiones: r, segundos: true })) })
      )
    ).toBe(`45${NBSP}s, 45${NBSP}s, 45${NBSP}s`);
    expect(
      textoSeriesSugerencia(pendiente({ tipo: 'repetir', series: [{ peso: 80, repeticiones: 8 }, { peso: 77.5, repeticiones: 7 }] }))
    ).toBe(`80${NBSP}kg × 8, 77,5${NBSP}kg × 7`);
  });

  test('filasDeSugerencia: peso con coma (vacío sin carga), segundos en tiempo y copiaAuto en cada fila', () => {
    expect(filasDeSugerencia(SUG)).toEqual([1, 2, 3].map((serie) => ({ serie, peso: '82,5', repeticiones: '8', copiaAuto: true })));
    expect(filasDeSugerencia(pendiente({ modo: 'corporal', series: [{ peso: 0, repeticiones: 11 }] }))).toEqual([
      { serie: 1, peso: '', repeticiones: '11', copiaAuto: true },
    ]);
    expect(filasDeSugerencia(pendiente({ modo: 'tiempo', series: [{ peso: 0, repeticiones: 45, segundos: true }] }))).toEqual([
      { serie: 1, peso: '', repeticiones: '45', segundos: true, copiaAuto: true },
    ]);
  });

  test('todasSugerenciaSinTocar y filasSonSugerencia', () => {
    const filasSug = filasDeSugerencia(SUG);
    expect(todasSugerenciaSinTocar(filasSug)).toBe(true);
    expect(todasSugerenciaSinTocar([])).toBe(false);
    expect(todasSugerenciaSinTocar([{ ...filasSug[0], hecha: true }, ...filasSug.slice(1)])).toBe(false);
    expect(todasSugerenciaSinTocar([{ serie: 1, peso: '82,5', repeticiones: '8' }])).toBe(false);
    expect(filasSonSugerencia(filasSug, SUG)).toBe(true);
    expect(filasSonSugerencia(filasSug, null)).toBe(false);
    expect(filasSonSugerencia(filasSug.slice(1), SUG)).toBe(false);
    expect(filasSonSugerencia([{ ...filasSug[0], repeticiones: '9' }, ...filasSug.slice(1)], SUG)).toBe(false);
  });
});

describe('CA-5 y CA-6: abrir con sugerencia', () => {
  test('sin rutina: las filas de la sugerencia y el aviso con «Usar lo de la última vez»', async () => {
    await montar({ sugerencia: SUG, ultimaSesion: ULTIMA });
    expect(valores()).toEqual(['82,5/8', '82,5/8', '82,5/8']);
    expect(screen.getByTestId('aviso-sugerencia')).toBeTruthy();
    expect(screen.getByText(TEXTO_AVISO)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Usar lo de la última vez' })).toBeTruthy();
    expect(screen.queryByText(/^La última vez · /)).toBeNull();
  });

  test('sin última vez: solo el texto, sin botón', async () => {
    await montar({ sugerencia: SUG });
    expect(screen.getByText(TEXTO_AVISO)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Usar lo de la última vez' })).toBeNull();
  });

  test('peso corporal: sin peso y con las repeticiones', async () => {
    await montar({
      ejercicioActivo: DOMINADAS,
      sugerencia: pendiente({ modo: 'corporal', series: [11, 11, 10].map((r) => ({ peso: 0, repeticiones: r })) }),
    });
    expect(valores()).toEqual(['/11', '/11', '/10']);
    expect(screen.getByText('Sugerencia de tu próxima sesión: 11, 11, 10 repeticiones. Puedes cambiar cualquier dato.')).toBeTruthy();
  });

  test('tiempo: segundos en las filas', async () => {
    await montar({
      ejercicioActivo: PLANCHA,
      sugerencia: pendiente({ modo: 'tiempo', series: [45, 45].map((r) => ({ peso: 0, repeticiones: r, segundos: true })) }),
    });
    expect(valores().map((v) => v.split('/')[1])).toEqual(['45', '45']);
    expect(screen.getByTestId('aviso-sugerencia')).toBeTruthy();
  });

  test('rutina normal: la sugerencia manda sobre la última vez y las 4 series del ítem; sin «Subir a…»', async () => {
    await montar({ sugerencia: SUG, rutinaEnCurso: rutina([item()]), ultimaSesion: ULTIMA_12 });
    expect(valores()).toEqual(['82,5/8', '82,5/8', '82,5/8']);
    expect(screen.getByTestId('aviso-sugerencia')).toBeTruthy();
    expect(screen.queryByTestId('aviso-subir-peso')).toBeNull();
  });

  test('plan «Empiezo de cero»: las filas de hoy, sin aviso', async () => {
    await montar({ sugerencia: SUG, rutinaEnCurso: rutina([item({ plan: true, series: 2, repeticiones: 12 })]), ultimaSesion: ULTIMA });
    expect(valores()).toEqual(['80/12', '80/12']);
    expect(screen.queryByTestId('aviso-sugerencia')).toBeNull();
  });

  test('superserie: las filas de hoy, sin aviso', async () => {
    await montar({
      sugerencia: SUG,
      rutinaEnCurso: rutina([
        item({ series: 2, grupo: 0, ronda: 1 }),
        { ejercicio: 'Remo', series: 2, repeticiones: 10, grupo: 0, ronda: 1, descansoTras: true },
      ]),
    });
    expect(screen.queryByTestId('aviso-sugerencia')).toBeNull();
    expect(valores()).toEqual(['/10', '/10']);
  });

  test('en edición, nunca', async () => {
    await montar({
      sugerencia: SUG,
      registroEditando: {
        id: 'x',
        ejercicio: 'Press de banca',
        implemento: 'Barra',
        fecha: '2026-11-29',
        series: 1,
        seriesDetalle: [{ serie: 1, peso: 70, repeticiones: 5 }],
      },
    });
    expect(valores()).toEqual(['70/5']);
    expect(screen.queryByTestId('aviso-sugerencia')).toBeNull();
  });

  test('editar una fila no quita el aviso', async () => {
    await montar({ sugerencia: SUG, ultimaSesion: ULTIMA });
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '9');
    await vaciar();
    expect(screen.getByTestId('aviso-sugerencia')).toBeTruthy();
  });
});

describe('CA-7: «Usar lo de la última vez»', () => {
  // Spec 275 (CA-7): el aviso ya no se quita; cambia a «Cargaste las series de la última vez.».
  test('carga la última vez, cambia el aviso, anuncia y no borra la sugerencia guardada', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_PROGRESION_PENDIENTE, JSON.stringify({ 'press de banca': SUG }));
    await montar({ sugerencia: SUG, ultimaSesion: ULTIMA });
    await pulsar('Usar lo de la última vez');
    expect(valores()).toEqual(['80/8', '80/8', '77,5/7']);
    expect(screen.getByText('Cargaste las series de la última vez.')).toBeTruthy();
    expect(anunciar).toHaveBeenCalledWith('Series de la última vez cargadas');
    expect((await cargarSesionActivaDraft())?.seriesDetalle?.map((s) => s.repeticiones)).toEqual(['8', '8', '7']);
    expect(await AsyncStorage.getItem(STORAGE_KEY_PROGRESION_PENDIENTE)).not.toBeNull();
  });

  test('en una rutina, después «Saltar» con esas filas pregunta, como hoy', async () => {
    const p = await montar({
      sugerencia: SUG,
      rutinaEnCurso: rutina([item(), { ejercicio: 'Fondos', series: 2, repeticiones: 10 }]),
      ultimaSesion: ULTIMA,
    });
    await pulsar('Usar lo de la última vez');
    await pulsar('Saltar Press de banca');
    expect(espiaAlerta.mock.calls.at(-1)[0]).toBe('Saltar ejercicio');
    expect(p.onSaltarEjercicio).not.toHaveBeenCalled();
  });
});

describe('CA-8: nada de la sugerencia se guarda en silencio', () => {
  test('todas sin tocar: «¿Hiciste la sugerencia tal cual?»; «Cancelar» no guarda y «Sí, guardar» sí', async () => {
    const p = await montar({ sugerencia: SUG, ultimaSesion: ULTIMA });
    await guardar();
    const [titulo, , botones] = espiaAlerta.mock.calls.at(-1);
    expect(titulo).toBe('¿Hiciste la sugerencia tal cual?');
    expect(botones.map((b) => b.text)).toEqual(['Cancelar', 'Sí, guardar']);
    await responder('Cancelar');
    expect(p.onTerminarEjercicio).not.toHaveBeenCalled();
    await guardar();
    expect(espiaAlerta).toHaveBeenCalledTimes(2);
    await responder('Sí, guardar');
    expect(p.onTerminarEjercicio).toHaveBeenCalledTimes(1);
    expect(p.onTerminarEjercicio.mock.calls[0][0].seriesDetalle.map((s) => [s.peso, s.repeticiones])).toEqual([
      [82.5, 8],
      [82.5, 8],
      [82.5, 8],
    ]);
  });

  test('la primera tocada: la pregunta de copias de siempre', async () => {
    const p = await montar({ sugerencia: SUG, ultimaSesion: ULTIMA });
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '9');
    await guardar();
    expect(espiaAlerta.mock.calls.at(-1)[0]).toBe('¿Hiciste las series 2 y 3?');
    expect(p.onTerminarEjercicio).not.toHaveBeenCalled();
  });

  test('todas marcadas como hechas: guarda sin preguntar', async () => {
    const p = await montar({ sugerencia: SUG, ultimaSesion: ULTIMA });
    for (const n of [1, 2, 3]) {
      await fireEvent.press(screen.getByRole('checkbox', { name: `Serie ${n} hecha` }));
      await vaciar();
    }
    await guardar();
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(p.onTerminarEjercicio).toHaveBeenCalledTimes(1);
  });

  test('tras «Usar lo de la última vez», sin pregunta nueva', async () => {
    const p = await montar({ sugerencia: SUG, ultimaSesion: ULTIMA });
    await pulsar('Usar lo de la última vez');
    await guardar();
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(p.onTerminarEjercicio).toHaveBeenCalledTimes(1);
  });

  test('en una rutina, saltar con la sugerencia sin tocar no pregunta', async () => {
    const p = await montar({
      sugerencia: SUG,
      rutinaEnCurso: rutina([item(), { ejercicio: 'Fondos', series: 2, repeticiones: 10 }]),
      ultimaSesion: ULTIMA,
    });
    await pulsar('Saltar Press de banca');
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect(p.onSaltarEjercicio).toHaveBeenCalledTimes(1);
  });
});

describe('CA-10 y CA-12: borrador', () => {
  // Spec 280 (CA-1 y CA-2): antes sin aviso; ahora sale «Retomaste tus series» con la sugerencia.
  test('un borrador con otras series gana y avisa de la sugerencia', async () => {
    await montar({
      sugerencia: SUG,
      ultimaSesion: ULTIMA,
      draftInicial: { seriesDetalle: [{ serie: 1, peso: '70', repeticiones: '6' }] },
    });
    expect(valores()).toEqual(['70/6']);
    expect(screen.getByText('Retomaste tus series. Tu sugerencia: 82,5 kg × 8, 8, 8.')).toBeTruthy();
    expect(screen.queryByText(TEXTO_AVISO)).toBeNull();
  });

  test('cancelar y reanudar con las filas de la sugerencia sin tocar: vuelve el aviso y la pregunta', async () => {
    const p = await montar({ sugerencia: SUG, ultimaSesion: ULTIMA });
    await guardar();
    await responder('Cancelar');
    const borrador = await cargarSesionActivaDraft();
    expect(borrador.seriesDetalle).toEqual(filasDeSugerencia(SUG));
    p.vista.unmount();
    const q = await montar({ sugerencia: SUG, ultimaSesion: ULTIMA, draftInicial: borrador });
    expect(valores()).toEqual(['82,5/8', '82,5/8', '82,5/8']);
    expect(screen.getByText(TEXTO_AVISO)).toBeTruthy();
    espiaAlerta.mockClear();
    await guardar();
    expect(espiaAlerta.mock.calls.at(-1)[0]).toBe('¿Hiciste la sugerencia tal cual?');
    expect(p.onTerminarEjercicio).not.toHaveBeenCalled();
    expect(q.onTerminarEjercicio).not.toHaveBeenCalled();
  });

  test('reanudar sin la prop `sugerencia`: como hoy, sin aviso', async () => {
    await montar({ ultimaSesion: ULTIMA, draftInicial: { seriesDetalle: filasDeSugerencia(SUG) } });
    expect(valores()).toEqual(['82,5/8', '82,5/8', '82,5/8']);
    expect(screen.queryByTestId('aviso-sugerencia')).toBeNull();
  });
});
