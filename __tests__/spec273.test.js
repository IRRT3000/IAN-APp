/**
 * Spec 273, etapa 273a: «Usar en mi próxima sesión». Servicio de sugerencias guardadas (CA-1), vigencia pura (CA-2),
 * botón de la tarjeta (CA-3), la misma última sesión que ve Live Mode (CA-13) y la prop `sugerencia` que calcula
 * Entrenos (CA-9). Live Mode se sustituye por un doble que guarda sus props: en 273a aún no usa la sugerencia.
 * Sin llamadas a Gemini.
 */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as alertas from '../src/utils/alertUtils';
import * as storage from '../src/services/storage';
import ModalProgresoEjercicio from '../src/components/entrenamientos/ModalProgresoEjercicio';
import EntrenamientosView from '../src/components/EntrenamientosView';
import LiveModeModal from '../src/components/LiveModeModal';
import { STORAGE_KEY_RUTINAS } from '../src/services/rutinas';
import { decidirProgresion, esPendienteValida, sugerenciaVigente } from '../src/utils/progresionSugerida';
import {
  MAX_PENDIENTES,
  STORAGE_KEY_PROGRESION_PENDIENTE,
  cargarProgresionesPendientes,
  guardarProgresionPendiente,
  quitarProgresionPendiente,
} from '../src/services/progresionPendiente';
import { avanzarGeneracionDatos } from '../src/utils/generacionDatos';
import { esClavePermitida } from '../src/services/respaldo';

jest.mock('../src/components/LiveModeModal', () => {
  const doble = jest.fn(() => null);
  return { __esModule: true, default: doble, textoGuardadoRutina: () => '' };
});
jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);

const ADULTO = { onboardingCompletado: true, fechaNacimiento: '1995-05-05' };
let n = 0;
const reg = (fecha, series, ejercicio = 'Press banca') => ({
  id: `r${(n += 1)}`,
  ejercicio,
  fecha,
  grupoMuscular: 'Pecho',
  implemento: 'Barra',
  creadoEn: n,
  series: series.length,
  seriesDetalle: series.map(([peso, repeticiones], i) => ({ serie: i + 1, peso, repeticiones })),
});
const x3 = (peso, reps = 8) => [[peso, reps], [peso, reps], [peso, reps]];
// 4 sesiones, las 3 últimas con 80 kg × 8 completas: la regla sugiere 82,5 kg × 8, 8, 8 (adulto).
const LISTA = [
  reg('2026-11-20', x3(77.5)),
  reg('2026-11-23', x3(80)),
  reg('2026-11-26', x3(80)),
  reg('2026-11-29', x3(80)),
];
const DECISION = decidirProgresion({ entrenamientos: LISTA, nombre: 'Press banca', menor: false });
const entrada = (extra = {}) => ({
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
const guardadoCrudo = async () => JSON.parse((await AsyncStorage.getItem(STORAGE_KEY_PROGRESION_PENDIENTE)) ?? 'null');

const vaciar = () =>
  act(async () => {
    for (let i = 0; i < 25; i += 1) await Promise.resolve();
  });

let espiaAlerta;
beforeEach(async () => {
  await AsyncStorage.clear();
  espiaAlerta = jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
});
afterEach(() => {
  espiaAlerta.mockRestore();
  jest.restoreAllMocks();
});

describe('Comprobación contra la 271', () => {
  it('la decisión tiene la forma que guarda el servicio', () => {
    expect(DECISION).toMatchObject({ tipo: 'subirPeso', modo: 'carga', basadaEn: '2026-11-29' });
    expect(DECISION.series).toEqual(entrada().series);
    expect(esPendienteValida({ ...DECISION, creadoEn: 1 })).toBe(true);
  });

  it('tiempo lleva `segundos: true` y peso 0; peso corporal, peso 0', () => {
    const tiempo = { ...entrada(), modo: 'tiempo', tipo: 'subirReps', series: [{ peso: 0, repeticiones: 45, segundos: true }] };
    expect(esPendienteValida(tiempo)).toBe(true);
    expect(esPendienteValida({ ...tiempo, series: [{ peso: 0, repeticiones: 45 }] })).toBe(false);
    expect(esPendienteValida({ ...entrada(), modo: 'corporal', series: [{ peso: 0, repeticiones: 11 }] })).toBe(true);
  });
});

describe('CA-1: servicio progresionPendiente', () => {
  it('guarda, lee y quita por `nombreParaClave`', async () => {
    const mapa = await guardarProgresionPendiente('Press Banca', DECISION);
    expect(Object.keys(mapa)).toEqual(['press banca']);
    expect(mapa['press banca']).toMatchObject({ basadaEn: '2026-11-29', tipo: 'subirPeso', modo: 'carga' });
    expect(await cargarProgresionesPendientes()).toEqual(mapa);
    expect(await quitarProgresionPendiente('press banca')).toEqual({});
    expect(await guardadoCrudo()).toEqual({});
  });

  it('no modifica la decisión', async () => {
    const copia = JSON.parse(JSON.stringify(DECISION));
    await guardarProgresionPendiente('Press banca', DECISION);
    expect(DECISION).toEqual(copia);
  });

  it('rechaza pocos datos, más de 20 series y valores fuera de rango, sin escribir', async () => {
    const malas = [
      { ...DECISION, tipo: 'pocosDatos', series: [] },
      { ...DECISION, series: Array.from({ length: 21 }, () => ({ peso: 80, repeticiones: 8 })) },
      { ...DECISION, series: [{ peso: 1000.5, repeticiones: 8 }] },
      { ...DECISION, series: [{ peso: -1, repeticiones: 8 }] },
      { ...DECISION, series: [{ peso: 80, repeticiones: 0 }] },
      { ...DECISION, series: [{ peso: 80, repeticiones: 201 }] },
      { ...DECISION, modo: 'tiempo', series: [{ peso: 0, repeticiones: 3601, segundos: true }] },
      { ...DECISION, modo: 'tiempo', series: [{ peso: 0, repeticiones: 0, segundos: true }] },
      { ...DECISION, basadaEn: null },
    ];
    for (const d of malas) {
      await expect(guardarProgresionPendiente('Press banca', d)).rejects.toThrow('No se pudo guardar la sugerencia.');
    }
    expect(await AsyncStorage.getItem(STORAGE_KEY_PROGRESION_PENDIENTE)).toBeNull();
  });

  it('acepta los límites: 1000 kg, 200 repeticiones y 3600 s', async () => {
    await expect(guardarProgresionPendiente('A', { ...DECISION, series: [{ peso: 1000, repeticiones: 200 }] })).resolves.toBeTruthy();
    await expect(
      guardarProgresionPendiente('B', { ...DECISION, modo: 'tiempo', series: [{ peso: 0, repeticiones: 3600, segundos: true }] })
    ).resolves.toBeTruthy();
  });

  it('como mucho 20: quita la de `creadoEn` más antiguo', async () => {
    let t = 1000;
    jest.spyOn(Date, 'now').mockImplementation(() => (t += 1));
    for (let i = 0; i <= MAX_PENDIENTES; i += 1) await guardarProgresionPendiente(`Ejercicio ${i}`, DECISION);
    const mapa = await cargarProgresionesPendientes();
    expect(Object.keys(mapa)).toHaveLength(MAX_PENDIENTES);
    expect(mapa['ejercicio 0']).toBeUndefined();
    expect(mapa[`ejercicio ${MAX_PENDIENTES}`]).toBeTruthy();
  });

  it('dos guardados seguidos no se pisan (cola propia)', async () => {
    await Promise.all([guardarProgresionPendiente('Press banca', DECISION), guardarProgresionPendiente('Remo', DECISION)]);
    expect(Object.keys(await cargarProgresionesPendientes()).sort()).toEqual(['press banca', 'remo']);
  });

  it('dañada o con forma rara → {}; descarta las entradas mal formadas', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_PROGRESION_PENDIENTE, '{no es json');
    expect(await cargarProgresionesPendientes()).toEqual({});
    await AsyncStorage.setItem(STORAGE_KEY_PROGRESION_PENDIENTE, JSON.stringify([entrada()]));
    expect(await cargarProgresionesPendientes()).toEqual({});
    await AsyncStorage.setItem(
      STORAGE_KEY_PROGRESION_PENDIENTE,
      JSON.stringify({
        'press banca': entrada(),
        remo: entrada({ tipo: 'pocosDatos' }),
        curl: entrada({ series: [{ peso: 'mucho', repeticiones: 8 }] }),
        dominadas: null,
      })
    );
    expect(await cargarProgresionesPendientes()).toEqual({ 'press banca': entrada() });
  });

  it('nunca lanza si falla la lectura', async () => {
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('disco'));
    expect(await cargarProgresionesPendientes()).toEqual({});
  });

  it('tras «Borrar todo» una escritura en curso no escribe', async () => {
    const promesa = guardarProgresionPendiente('Press banca', DECISION);
    avanzarGeneracionDatos();
    expect(await promesa).toBeNull();
    expect(await AsyncStorage.getItem(STORAGE_KEY_PROGRESION_PENDIENTE)).toBeNull();
  });

  it('lanza si falla la escritura', async () => {
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disco lleno'));
    await expect(guardarProgresionPendiente('Press banca', DECISION)).rejects.toThrow('disco lleno');
  });

  it('la clave no entra en el respaldo', () => {
    expect(esClavePermitida(STORAGE_KEY_PROGRESION_PENDIENTE)).toBe(false);
  });
});

describe('CA-2: sugerenciaVigente', () => {
  const pendientes = { 'press banca': entrada() };
  it('vale con el mismo nombre (normalizado) y la misma fecha', () => {
    expect(sugerenciaVigente(pendientes, 'Press Banca', { fecha: '2026-11-29' })).toEqual(entrada());
  });
  it('null con otra fecha, otro nombre, sin última sesión o con series malas', () => {
    expect(sugerenciaVigente(pendientes, 'Press banca', { fecha: '2026-12-01' })).toBeNull();
    expect(sugerenciaVigente(pendientes, 'Remo', { fecha: '2026-11-29' })).toBeNull();
    expect(sugerenciaVigente(pendientes, 'Press banca', null)).toBeNull();
    expect(sugerenciaVigente({}, 'Press banca', { fecha: '2026-11-29' })).toBeNull();
    expect(sugerenciaVigente(null, 'Press banca', { fecha: '2026-11-29' })).toBeNull();
    expect(
      sugerenciaVigente({ 'press banca': entrada({ series: [{ peso: 80, repeticiones: 0 }] }) }, 'Press banca', { fecha: '2026-11-29' })
    ).toBeNull();
  });
});

describe('CA-3 y CA-13: botón en la tarjeta', () => {
  const montar = async (lista = LISTA, extra = {}) => {
    await render(
      <ModalProgresoEjercicio visible nombreEjercicio="Press banca" entrenamientos={lista} onCerrar={jest.fn()} perfil={ADULTO} {...extra} />
    );
    await vaciar();
  };
  const botonUsar = () => screen.queryByRole('button', { name: 'Usar en mi próxima sesión' });
  const botonQuitar = () => screen.queryByRole('button', { name: 'Quitar la sugerencia de tu próxima sesión' });

  it('usar → «Lista para tu próxima sesión» → quitar → vuelve el botón', async () => {
    const onSugerenciaCambiada = jest.fn();
    await montar(LISTA, { onSugerenciaCambiada });
    expect(screen.getByText(/^Próxima vez: 82,5\skg × 8, 8, 8$/)).toBeTruthy();
    expect(screen.queryByText('Lista para tu próxima sesión')).toBeNull();
    await fireEvent.press(botonUsar());
    await vaciar();
    expect(screen.getByText('Lista para tu próxima sesión')).toBeTruthy();
    expect(botonUsar()).toBeNull();
    expect((await guardadoCrudo())['press banca']).toMatchObject({ basadaEn: '2026-11-29', tipo: 'subirPeso' });
    expect(onSugerenciaCambiada).toHaveBeenCalledTimes(1);

    await fireEvent.press(botonQuitar());
    await vaciar();
    expect(botonUsar()).toBeTruthy();
    expect(screen.queryByText('Lista para tu próxima sesión')).toBeNull();
    expect(await guardadoCrudo()).toEqual({});
    expect(onSugerenciaCambiada).toHaveBeenCalledTimes(2);
  });

  it('al reabrir, el estado sale de lo guardado', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_PROGRESION_PENDIENTE, JSON.stringify({ 'press banca': entrada() }));
    await montar();
    expect(screen.getByText('Lista para tu próxima sesión')).toBeTruthy();
    expect(botonQuitar()).toBeTruthy();
    expect(botonUsar()).toBeNull();
  });

  it('una guardada con otra última sesión no cuenta: vuelve el botón', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_PROGRESION_PENDIENTE, JSON.stringify({ 'press banca': entrada({ basadaEn: '2026-11-26' }) }));
    await montar();
    expect(botonUsar()).toBeTruthy();
    expect(screen.queryByText('Lista para tu próxima sesión')).toBeNull();
  });

  it('doble toque = una escritura', async () => {
    await montar();
    // La primera escritura queda pendiente: el segundo toque llega con el botón aún en pantalla.
    let soltar;
    const espia = jest.spyOn(AsyncStorage, 'setItem');
    espia.mockClear();
    espia.mockImplementationOnce(() => new Promise((r) => (soltar = r)));
    await fireEvent.press(botonUsar());
    await vaciar();
    expect(botonUsar()).toBeTruthy();
    await fireEvent.press(botonUsar());
    await vaciar();
    await act(async () => soltar());
    await vaciar();
    expect(espia.mock.calls.filter(([k]) => k === STORAGE_KEY_PROGRESION_PENDIENTE)).toHaveLength(1);
  });

  it('un fallo al guardar avisa con mostrarAlerta y no cambia el estado', async () => {
    await montar();
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disco lleno'));
    await fireEvent.press(botonUsar());
    await vaciar();
    expect(espiaAlerta).toHaveBeenCalledWith('Error al guardar', 'disco lleno', [{ text: 'OK' }]);
    expect(botonUsar()).toBeTruthy();
    expect(screen.queryByText('Lista para tu próxima sesión')).toBeNull();
  });

  it('con pocos datos no hay botón ni línea de datos raros', async () => {
    await montar(LISTA.slice(0, 2));
    expect(screen.getByText(/^Próxima vez: 80 × 9 · 80 × 9 · 80 × 9\skg$/)).toBeTruthy();
    expect(
      screen.getByText('Una repetición más que la última vez · Con 3 sesiones te doy una sugerencia completa: llevas 2.')
    ).toBeTruthy();
    expect(botonUsar()).toBeNull();
    expect(screen.queryByText(/datos raros/)).toBeNull();
  });

  it('CA-13: con la última sesión atípica, la sugerencia sale como texto, sin botón y con la línea explicativa', async () => {
    // 200 kg cuando las demás rondan 80: la regla la descarta y se basa en el 29; Live Mode vería el 2 de diciembre.
    const lista = [...LISTA, reg('2026-12-02', x3(200))];
    const decision = decidirProgresion({ entrenamientos: lista, nombre: 'Press banca', menor: false });
    expect(decision.basadaEn).toBe('2026-11-29');
    await AsyncStorage.setItem(STORAGE_KEY_PROGRESION_PENDIENTE, JSON.stringify({ 'press banca': entrada() }));
    await montar(lista);
    expect(screen.getByText(/^Próxima vez: 82,5\skg × 8, 8, 8$/)).toBeTruthy();
    expect(screen.getByText('Tu última sesión tiene datos raros: revísala para poder usar la sugerencia')).toBeTruthy();
    expect(botonUsar()).toBeNull();
    expect(screen.queryByText('Lista para tu próxima sesión')).toBeNull();
    expect(botonQuitar()).toBeNull();
  });
});

describe('CA-9: Entrenos pasa `sugerencia` a Live Mode', () => {
  const HOY = storage.obtenerFechaLocal();
  const haceDias = (d) => {
    const f = new Date();
    return storage.obtenerFechaLocal(new Date(f.getFullYear(), f.getMonth(), f.getDate() - d));
  };
  const RUTINA = {
    id: 'r1',
    nombre: 'Pecho',
    ejercicios: [{ ejercicio: 'Press banca', grupoMuscular: 'Pecho', implemento: 'Barra', series: 3, repeticiones: 8 }],
    creadoEn: 1,
    actualizadoEn: 1,
  };
  function Entrenos({ inicial }) {
    const [lista, setLista] = useState(inicial);
    return <EntrenamientosView entrenamientos={lista} onEntrenamientosActualizados={setLista} />;
  }
  const abrirLiveMode = async ({ lista, pendientes }) => {
    await AsyncStorage.setItem(storage.STORAGE_KEY, JSON.stringify(lista));
    await AsyncStorage.setItem(STORAGE_KEY_RUTINAS, JSON.stringify([RUTINA]));
    if (pendientes) await AsyncStorage.setItem(STORAGE_KEY_PROGRESION_PENDIENTE, JSON.stringify(pendientes));
    await render(<Entrenos inicial={lista} />);
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Rutinas: abrir la lista' }));
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Empezar rutina Pecho' }));
    await vaciar();
  };
  const propsLiveMode = () => LiveModeModal.mock.calls[LiveModeModal.mock.calls.length - 1][0];

  beforeEach(() => LiveModeModal.mockClear());

  it('sin pendientes, la prop es null', async () => {
    await abrirLiveMode({ lista: [reg(haceDias(3), x3(80))] });
    expect(propsLiveMode()).toMatchObject({ visible: true, ejercicioActivo: expect.objectContaining({ nombre: 'Press banca' }) });
    expect(propsLiveMode().sugerencia).toBeNull();
  });

  it('con una pendiente vigente, Live Mode la recibe', async () => {
    const fecha = haceDias(3);
    await abrirLiveMode({ lista: [reg(fecha, x3(80))], pendientes: { 'press banca': entrada({ basadaEn: fecha }) } });
    expect(propsLiveMode().visible).toBe(true);
    expect(propsLiveMode().sugerencia).toEqual(entrada({ basadaEn: fecha }));
  });

  it('con un registro de hoy del ejercicio (otra última sesión), no', async () => {
    const fecha = haceDias(3);
    await abrirLiveMode({
      lista: [reg(fecha, x3(80)), reg(HOY, x3(80))],
      pendientes: { 'press banca': entrada({ basadaEn: fecha }) },
    });
    expect(propsLiveMode().visible).toBe(true);
    expect(propsLiveMode().sugerencia).toBeNull();
  });
});
