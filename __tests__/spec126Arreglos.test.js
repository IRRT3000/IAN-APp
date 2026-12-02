/**
 * Spec 126: Espacio en las casillas (CA-1), alta sin la pregunta de días tras «No entreno» (CA-4) y series en
 * segundos guardadas y mostradas como «40 s» (CA-5).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { Keyboard, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import LiveModeModal from '../src/components/LiveModeModal';
import * as alertUtils from '../src/utils/alertUtils';
import { alPulsarEspacio, manejarEspacio } from '../src/utils/teclaEspacio';
import { STORAGE_KEY, cargarEntrenamientos, guardarEntrenamiento } from '../src/services/storage';
import { construirRespaldo, restaurarRespaldo, validarRespaldo } from '../src/services/respaldo';
import { entrenoEnRango } from '../src/utils/topesRespaldo';
import { PASO_DIAS, pasosDelFlujo, textoDuracionAlta } from '../src/components/onboarding/base';
import {
  opcionalesValidos,
  pesoEfectivo,
  quitarOpcionalesInvalidos,
  textoSerie,
} from '../src/utils/tipoSerie';
import { motivoValorRaro, prepararSeriesParaGuardar } from '../src/utils/validacionSeries';
import { historialEjercicio, recordsEjercicio, registroEsRecord } from '../src/utils/progresoEjercicio';
import { resumenParaCompartir } from '../src/utils/tarjetaCompartir';
import { csvMes } from '../src/utils/csvMes';
import { construirContextoSesion, construirPromptAnalisisSesion } from '../src/utils/analisisSesion';
import { filasSesion } from '../src/components/entrenamientos/HojaSesionEjercicio';
import { resumenSeriesCorto } from '../src/components/entrenamientos/TarjetaUltimaSesion';
import EntrenamientosView from '../src/components/EntrenamientosView';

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
jest.mock('../src/services/haptics', () => {
  const real = jest.requireActual('../src/services/haptics');
  return Object.fromEntries(Object.keys(real).map((k) => [k, typeof real[k] === 'function' ? jest.fn() : real[k]]));
});
jest.mock('../src/services/sonidos', () => ({
  ...jest.requireActual('../src/services/sonidos'),
  reproducirSonido: jest.fn(),
}));

const BASE_RESPALDO = { app: 'mi-fitness-app', version: 1, creado: '2026-11-29 18:00', plataforma: 'android', fotos: [] };
const PLANCHA = { id: 'base-core-3', nombre: 'Plancha isométrica abdominal', grupoMuscular: 'Core', implemento: 'Corporal' };
const RUTINA_PLAN = {
  id: 'plan-casa',
  nombre: 'Casa · Sesión A',
  indice: 0,
  ejercicios: [{ ejercicio: PLANCHA.nombre, series: 2, repeticiones: 40, plan: true, segundos: true }],
};
const REGISTRO_PLANCHA = {
  id: 'p1',
  ejercicio: PLANCHA.nombre,
  grupoMuscular: 'Core',
  implemento: 'Corporal',
  fecha: '2026-11-20',
  creadoEn: 1,
  series: 2,
  repeticiones: 0,
  pesoMaximo: 0,
  seriesDetalle: [
    { serie: 1, peso: 0, repeticiones: 40, segundos: true },
    { serie: 2, peso: 0, repeticiones: 35, segundos: true },
  ],
};
const REGISTRO_VIEJO = {
  id: 'v1',
  ejercicio: PLANCHA.nombre,
  grupoMuscular: 'Core',
  implemento: 'Corporal',
  fecha: '2026-11-18',
  creadoEn: 1,
  series: 1,
  repeticiones: 30,
  pesoMaximo: 0,
  seriesDetalle: [{ serie: 1, peso: 0, repeticiones: 30 }],
};

const osOriginal = Platform.OS;
beforeEach(async () => {
  await AsyncStorage.clear();
  jest.spyOn(Keyboard, 'addListener').mockImplementation(() => ({ remove: () => {} }));
  jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
});
afterEach(() => {
  Platform.OS = osOriginal;
  jest.restoreAllMocks();
});

const tecla = (key, extra = {}) => ({ key, preventDefault: jest.fn(), ...extra });

describe('CA-1: Espacio en las casillas', () => {
  test('manejarEspacio: Espacio ejecuta una vez, la repetición solo evita el scroll y otra tecla no hace nada', () => {
    const fn = jest.fn();
    const e1 = tecla(' ');
    expect(manejarEspacio(e1, fn)).toBe(true);
    expect(e1.preventDefault).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledTimes(1);

    const repetida = tecla(' ', { repeat: true });
    expect(manejarEspacio(repetida, fn)).toBe(false);
    expect(repetida.preventDefault).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledTimes(1);

    expect(manejarEspacio(tecla('Spacebar'), fn)).toBe(true);
    expect(fn).toHaveBeenCalledTimes(2);

    const enter = tecla('Enter');
    expect(manejarEspacio(enter, fn)).toBe(false);
    expect(enter.preventDefault).not.toHaveBeenCalled();
    expect(fn).toHaveBeenCalledTimes(2);
  });

  test('alPulsarEspacio solo da manejador en la web', () => {
    Platform.OS = 'ios';
    expect(alPulsarEspacio(jest.fn())).toBeUndefined();
    Platform.OS = 'web';
    const fn = jest.fn();
    alPulsarEspacio(fn)(tecla(' '));
    expect(fn).toHaveBeenCalledTimes(1);
  });

  test('en Live Mode (web), Espacio marca «Serie 1 hecha» y mantenerlo no la desmarca', async () => {
    Platform.OS = 'web';
    await render(
      <LiveModeModal
        visible
        ejercicioActivo={{ id: 'e1', nombre: 'Press de banca', grupoMuscular: 'Pecho', implemento: 'Barra' }}
        ultimaSesion={{ fecha: '2026-11-20', series: [{ peso: 60, repeticiones: 8 }] }}
        onTerminarEjercicio={jest.fn(() => Promise.resolve(true))}
        onDescartarEjercicio={jest.fn()}
      />
    );
    await screen.findByLabelText('Peso en kilogramos, serie 1');
    await act(async () => {});
    const casilla = () => screen.getByRole('checkbox', { name: 'Serie 1 hecha' });
    expect(casilla()).not.toBeChecked();
    await fireEvent(casilla(), 'keyDown', tecla(' '));
    expect(casilla()).toBeChecked();
    await fireEvent(casilla(), 'keyDown', tecla(' ', { repeat: true }));
    await fireEvent(casilla(), 'keyDown', tecla(' ', { repeat: true }));
    expect(casilla()).toBeChecked();
  });
});

describe('CA-4: sin la pregunta de días tras «No entreno»', () => {
  // Spec 249: los días se preguntan en «Terminar mis metas» (con la experiencia), no en el alta corta.
  test('el flujo sin entreno no tiene el paso de días: 4 pasos en Recomposición y 5 en Volumen', () => {
    const terminar = (opciones) => pasosDelFlujo({ modo: 'metas', conExperiencia: true, ...opciones });
    expect(terminar({ objetivo: 'Recomposición', sinEntreno: true })).not.toContain(PASO_DIAS);
    expect(terminar({ objetivo: 'Recomposición', sinEntreno: true })).toHaveLength(4);
    expect(terminar({ objetivo: 'Volumen', sinEntreno: true })).toHaveLength(5);
    expect(terminar({ objetivo: 'Recomposición' })).toContain(PASO_DIAS);
    expect(terminar({ objetivo: 'Recomposición' })).toHaveLength(6);
    // Spec 152 (CA-2): la bienvenida ya no da el número de preguntas.
    expect(textoDuracionAlta({ sinEntreno: true })).not.toMatch(/preguntas/);
  });
});

describe('CA-5: series en segundos', () => {
  test('el flag solo vale como `true`; sin él la serie es de reps', () => {
    expect(opcionalesValidos({ segundos: true })).toEqual({ segundos: true });
    expect(opcionalesValidos({ segundos: 'sí' })).toEqual({});
    expect(quitarOpcionalesInvalidos({ serie: 1, peso: 0, repeticiones: 40, segundos: 1 })).toEqual({
      serie: 1,
      peso: 0,
      repeticiones: 40,
    });
    expect(quitarOpcionalesInvalidos({ serie: 1, peso: 0, repeticiones: 40 })).toEqual({ serie: 1, peso: 0, repeticiones: 40 });
    expect(pesoEfectivo({ peso: 10, segundos: true })).toBe(0);
    expect(textoSerie({ repeticiones: 40, segundos: true })).toEqual({ texto: '40 s', leido: '40 segundos' });
    expect(textoSerie({ repeticiones: 1, segundos: true }).leido).toBe('1 segundo');
    expect(textoSerie({ peso: 0, repeticiones: 12 }, { corporal: true })).toEqual({ texto: 'Mi peso × 12', leido: 'Mi peso por 12' });
  });

  test('prepararSeriesParaGuardar conserva el flag y 120 s no se toma por un valor raro', () => {
    const r = prepararSeriesParaGuardar([{ serie: 1, peso: '', repeticiones: '120', segundos: true }], { corporal: true });
    expect(r.ok).toBe(true);
    expect(r.series).toEqual([{ serie: 1, peso: 0, repeticiones: 120, segundos: true }]);
    expect(motivoValorRaro(r.series)).toBeNull();
    expect(motivoValorRaro([{ peso: 0, repeticiones: 120 }])).not.toBeNull();
  });

  test('una sesión del plan con plancha se guarda desde Live Mode con `segundos: true` en cada serie', async () => {
    const onTerminar = jest.fn(() => Promise.resolve(true));
    await render(
      <LiveModeModal
        visible
        ejercicioActivo={PLANCHA}
        rutinaEnCurso={RUTINA_PLAN}
        onTerminarEjercicio={onTerminar}
        onDescartarEjercicio={jest.fn()}
      />
    );
    await screen.findByLabelText('Segundos de la serie 1');
    await act(async () => {});
    expect(screen.getByLabelText('Segundos de la serie 1').props.value).toBe('40');
    await fireEvent.press(screen.getByRole('button', { name: 'Terminar y guardar ejercicio' }));
    const guardadas = onTerminar.mock.calls[0][0].seriesDetalle;
    expect(guardadas).toEqual([
      { serie: 1, peso: 0, repeticiones: 40, segundos: true },
      { serie: 2, peso: 0, repeticiones: 40, segundos: true },
    ]);
  });

  test('storage conserva el flag y no suma los segundos como reps, volumen ni peso', async () => {
    const { id: _id, ...nuevo } = REGISTRO_PLANCHA;
    await guardarEntrenamiento(nuevo);
    const [guardado] = await cargarEntrenamientos();
    expect(guardado.seriesDetalle.map((s) => s.segundos)).toEqual([true, true]);
    expect(guardado.repeticiones).toBe(0);
    expect(guardado.volumenTotal).toBe(0);
    expect(guardado.pesoMaximo).toBe(0);
  });

  test('«40 s» en la hoja de la sesión, la última vez, compartir, el CSV y el prompt del análisis', () => {
    const filas = filasSesion([REGISTRO_PLANCHA]);
    expect(filas.map((f) => f.texto)).toEqual(['40 s', '35 s']);
    expect(filas[0].leido).toBe('Serie 1: 40 segundos');

    expect(resumenSeriesCorto(REGISTRO_PLANCHA.seriesDetalle, { corporal: true })).toBe('40 s · 35 s');

    const tarjeta = resumenParaCompartir({ registros: [REGISTRO_PLANCHA] });
    expect(tarjeta.filas[0].detalle).toBe('40 s');
    expect(tarjeta.volumen).toBe(0);

    const csv = csvMes({ mes: '2026-11', entrenamientos: [REGISTRO_PLANCHA] });
    expect(csv).toContain(`2026-11-20,fuerza,${PLANCHA.nombre} serie 1,40,s`);
    expect(csv).toContain(`2026-11-20,fuerza,${PLANCHA.nombre} serie 2,35,s`);

    const contexto = construirContextoSesion([REGISTRO_PLANCHA], [REGISTRO_PLANCHA], '2026-11-20');
    expect(contexto.volumen).toBe(0);
    expect(construirPromptAnalisisSesion(contexto)).toContain('40 s, 35 s');
  });

  test('«Ver progreso»: el día de plancha da su serie más larga y no crea récords de peso', () => {
    const historial = historialEjercicio([REGISTRO_PLANCHA], PLANCHA.nombre);
    expect(historial).toHaveLength(1);
    expect(historial[0]).toEqual(expect.objectContaining({ pesoMaximo: 0, mejor1RM: 0, volumen: 0, maxSegundos: 40 }));
    expect(historial[0].mejorSerie).toEqual({ peso: 0, repeticiones: 40, segundos: true });
    expect(recordsEjercicio(historial).pesoMaximo.valor).toBe(0);
    expect(registroEsRecord([REGISTRO_PLANCHA], REGISTRO_PLANCHA)).toBe(false);
  });

  test('el historial de Entrenos muestra «40 s» y un registro antiguo sigue como «Mi peso × 30»', async () => {
    const lista = [{ ...REGISTRO_PLANCHA, fecha: obtenerHoy() }, { ...REGISTRO_VIEJO, id: 'v2', fecha: obtenerHoy(), creadoEn: 2 }];
    await render(<EntrenamientosView entrenamientos={lista} onEntrenamientosActualizados={jest.fn()} />);
    await act(async () => {});
    const botones = screen.getAllByRole('button', { name: /^Ver \d+ series?$/ });
    for (const b of botones) await fireEvent.press(b);
    expect(screen.getByText('40 s')).toBeTruthy();
    expect(screen.getByText('35 s')).toBeTruthy();
    expect(screen.getByText('Mi peso × 30')).toBeTruthy();
  });

  test('un registro antiguo sin el campo sigue igual: textos, cálculos y respaldo', async () => {
    expect(filasSesion([REGISTRO_VIEJO])[0].texto).toBe('Mi peso × 30');
    expect(csvMes({ mes: '2026-11', entrenamientos: [REGISTRO_VIEJO] })).toContain(
      `2026-11-18,fuerza,${PLANCHA.nombre} serie 1,0 x 30,kg x reps`
    );
    expect(historialEjercicio([REGISTRO_VIEJO], PLANCHA.nombre)[0].mejorSerie).toEqual({ peso: 0, repeticiones: 30 });

    // Respaldo viejo (sin el campo) y uno nuevo (con el campo): ida y vuelta sin cambios.
    expect(entrenoEnRango(REGISTRO_PLANCHA)).toBe(true);
    const v = validarRespaldo({ ...BASE_RESPALDO, datos: { [STORAGE_KEY]: JSON.stringify([REGISTRO_VIEJO]) } });
    expect(v.ok).toBe(true);
    await restaurarRespaldo(v);
    expect(JSON.parse(await AsyncStorage.getItem(STORAGE_KEY))).toEqual([REGISTRO_VIEJO]);

    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([REGISTRO_VIEJO, REGISTRO_PLANCHA]));
    const r = await construirRespaldo();
    await AsyncStorage.clear();
    const v2 = validarRespaldo(JSON.parse(JSON.stringify(r)));
    expect(v2.ok).toBe(true);
    await restaurarRespaldo(v2);
    expect(JSON.parse(await AsyncStorage.getItem(STORAGE_KEY))).toEqual([REGISTRO_VIEJO, REGISTRO_PLANCHA]);
    const cargados = await cargarEntrenamientos();
    expect(cargados[0].seriesDetalle[0]).not.toHaveProperty('segundos');
    expect(cargados[1].seriesDetalle[0].segundos).toBe(true);
  });
});

describe('CA-5 (revisión): ejercicio mixto y edición', () => {
  const MIXTO = {
    id: 'm1',
    ejercicio: 'Press de banca',
    grupoMuscular: 'Pecho',
    implemento: 'Barra',
    fecha: '2026-11-21',
    creadoEn: 1,
    series: 2,
    repeticiones: 8,
    pesoMaximo: 60,
    seriesDetalle: [
      { serie: 1, peso: 60, repeticiones: 8 },
      { serie: 2, peso: 0, repeticiones: 40, segundos: true },
    ],
  };

  test('hoja, «La última vez», compartir y CSV: cada serie con su unidad', () => {
    expect(filasSesion([MIXTO]).map((f) => f.texto)).toEqual(['60 kg × 8', '40\u00A0s']);
    const corto = resumenSeriesCorto(MIXTO.seriesDetalle);
    expect(corto).toBe('60\u00A0kg × 8 · 40\u00A0s');
    expect(corto).not.toMatch(/s\s?kg/);
    expect(resumenSeriesCorto([{ peso: 60, repeticiones: 8 }, { peso: 60, repeticiones: 6 }])).toBe('60 × 8 · 60 × 6 kg');
    const tarjeta = resumenParaCompartir({ registros: [MIXTO] });
    expect(tarjeta.filas[0].detalle).toBe('60 kg × 8');
    expect(tarjeta.volumen).toBe(480);
    const csv = csvMes({ mes: '2026-11', entrenamientos: [MIXTO] });
    expect(csv).toContain('2026-11-21,fuerza,Press de banca serie 1,60 x 8,kg x reps');
    expect(csv).toContain('2026-11-21,fuerza,Press de banca serie 2,40,s');
  });

  test('el historial de Entrenos muestra «60 kg × 8» y «40 s» en el mismo ejercicio', async () => {
    await render(<EntrenamientosView entrenamientos={[{ ...MIXTO, fecha: obtenerHoy() }]} onEntrenamientosActualizados={jest.fn()} />);
    await act(async () => {});
    await fireEvent.press(screen.getByRole('button', { name: 'Ver 2 series' }));
    expect(screen.getByText('60 kg × 8')).toBeTruthy();
    expect(screen.getByText('40\u00A0s')).toBeTruthy();
  });

  test('editar en Live Mode un registro en segundos conserva el flag (también en la serie añadida)', async () => {
    const onTerminar = jest.fn(() => Promise.resolve(true));
    await render(
      <LiveModeModal
        visible
        ejercicioActivo={PLANCHA}
        registroEditando={REGISTRO_PLANCHA}
        onTerminarEjercicio={onTerminar}
        onDescartarEjercicio={jest.fn()}
      />
    );
    await screen.findByLabelText('Segundos de la serie 1');
    await act(async () => {});
    await fireEvent.changeText(screen.getByLabelText('Segundos de la serie 2'), '45');
    await fireEvent.press(screen.getByRole('button', { name: 'Agregar serie' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(onTerminar.mock.calls[0][0].seriesDetalle).toEqual([
      { serie: 1, peso: 0, repeticiones: 40, segundos: true },
      { serie: 2, peso: 0, repeticiones: 45, segundos: true },
      { serie: 3, peso: 0, repeticiones: 45, segundos: true },
    ]);
  });

  test('editar un registro mixto no convierte sus series de reps en segundos', async () => {
    const onTerminar = jest.fn(() => Promise.resolve(true));
    await render(
      <LiveModeModal
        visible
        ejercicioActivo={{ id: 'e1', nombre: 'Press de banca', grupoMuscular: 'Pecho', implemento: 'Barra' }}
        registroEditando={MIXTO}
        onTerminarEjercicio={onTerminar}
        onDescartarEjercicio={jest.fn()}
      />
    );
    await screen.findByLabelText('Peso en kilogramos, serie 1');
    await act(async () => {});
    expect(screen.getByText('Reps')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(onTerminar.mock.calls[0][0].seriesDetalle).toEqual([
      { serie: 1, peso: 60, repeticiones: 8 },
      { serie: 2, peso: 0, repeticiones: 40, segundos: true },
    ]);
  });
});

function obtenerHoy() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
