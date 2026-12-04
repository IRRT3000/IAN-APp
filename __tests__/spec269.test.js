/**
 * Spec 269: Estudio pulido. Cronómetro con materia (CA-1 a CA-3), plan de repaso que se queda (CA-4, CA-5),
 * prompt, esquema y minutos (CA-6 a CA-8) y barras compactas en la web con poco alto (CA-9, CA-10).
 * Gemini simulado: `global.fetch` no debe llamarse.
 */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import EstudioConCrono from '../test-utils/EstudioConCrono';
import { STORAGE_KEY_MATERIAS } from '../src/services/estudioStorage';
import { CLAVE_CRONOMETRO_ESTUDIO } from '../src/services/cronometroEstudioStorage';
import { iniciarCronometro, leerEstadoCronometro, ultimaMateriaUsada } from '../src/utils/cronometroEstudio';
import { __reiniciarCronometroEstudioParaTests } from '../src/utils/useCronometroEstudio';
import {
  ESQUEMA_PLAN_REPASO,
  construirPromptPlanRepaso,
  contextoRepaso,
  esPlanRepasoValido,
  validarPlanRepaso,
} from '../src/utils/planRepaso';
import { clavePlanRepaso, __reiniciarPlanRepasoParaTests } from '../src/services/planRepaso';
import TarjetaPlanRepaso from '../src/components/estudio/TarjetaPlanRepaso';
import * as barraPestanas from '../src/utils/barraPestanas';
import BarraNavegacionInferior from '../src/components/BarraNavegacionInferior';

jest.mock('../src/components/GestionMateriasModal', () => () => null);
jest.mock('../src/components/DetalleSesionEstudioModal', () => () => null);
jest.mock('../src/components/EstadisticasEstudioCard', () => () => null);
jest.mock('../src/utils/alertUtils', () => ({ mostrarAlerta: jest.fn() }));

const MATERIAS = [
  { id: 'm1', nombre: 'Cálculo', categoria: 'Escuela' },
  { id: 'm2', nombre: 'Bioquímica', categoria: 'Escuela' },
];
const INICIO = new Date(2026, 11, 3, 10, 0, 0);
const HOY = '2026-12-03';

describe('CA-1 a CA-3: cronómetro con materia', () => {
  let estadoOriginal;
  beforeEach(async () => {
    jest.useFakeTimers({ now: INICIO, doNotFake: ['nextTick', 'queueMicrotask'] });
    __reiniciarCronometroEstudioParaTests();
    estadoOriginal = AppState.currentState;
    AppState.currentState = 'active';
    jest.spyOn(AppState, 'addEventListener').mockImplementation(() => ({ remove: jest.fn() }));
    await AsyncStorage.clear();
    await AsyncStorage.setItem(STORAGE_KEY_MATERIAS, JSON.stringify(MATERIAS));
  });
  afterEach(() => {
    jest.useRealTimers();
    AppState.currentState = estadoOriginal;
    AppState.addEventListener.mockRestore?.();
  });

  const SESIONES = [
    { id: 's1', materiaId: 'm1', tema: 'Límites', fecha: '2026-12-01', minutos: 30, creadaEn: 1 },
    { id: 's2', materiaId: 'm2', tema: 'Krebs', fecha: '2026-12-02', minutos: 30, creadaEn: 2 },
  ];

  function Envoltorio({ materias = MATERIAS, sesionesIniciales = SESIONES }) {
    const [sesiones, setSesiones] = useState(sesionesIniciales);
    return (
      <EstudioConCrono
        sesionesExternas={sesiones}
        materiasExternas={materias}
        datosCargados
        onSesionesActualizadas={(f) => setSesiones((prev) => (typeof f === 'function' ? f(prev) : f))}
        onMateriasActualizadas={jest.fn()}
      />
    );
  }
  const avanzar = async (ms = 0) => {
    await act(async () => {
      await jest.advanceTimersByTimeAsync(ms);
    });
  };
  const leerClave = async () => {
    const crudo = await AsyncStorage.getItem(CLAVE_CRONOMETRO_ESTUDIO);
    return crudo === null ? null : JSON.parse(crudo);
  };
  const boton = (nombre) => screen.getByRole('button', { name: nombre });
  const tocarCronometro = async () => {
    await fireEvent.press(boton('Cronómetro de estudio: iniciar'));
    await avanzar();
  };

  test('CA-1: abre la hoja con la materia de la sesión más reciente marcada y no escribe la clave', async () => {
    await render(<Envoltorio />);
    await avanzar();
    await tocarCronometro();
    expect(screen.getByText('¿Qué vas a estudiar?')).toBeTruthy();
    expect(screen.getByLabelText('Materia').props.accessibilityRole).toBe('radiogroup');
    expect(screen.getByRole('radio', { name: 'Bioquímica' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Cálculo' })).not.toBeChecked();
    expect(await leerClave()).toBeNull();
  });

  test('CA-1: «Empezar» arranca con la materia elegida', async () => {
    await render(<Envoltorio />);
    await avanzar();
    await tocarCronometro();
    await fireEvent.press(screen.getByRole('radio', { name: 'Cálculo' }));
    await fireEvent.press(boton('Empezar el cronómetro'));
    await avanzar();
    expect(await leerClave()).toEqual(expect.objectContaining({ materiaId: 'm1', acumuladoMs: 0 }));
    expect(screen.getByRole('button', { name: 'Pausar cronómetro' })).toBeTruthy();
  });

  test('CA-1: «Cancelar» cierra sin arrancar y sin escribir la clave', async () => {
    await render(<Envoltorio />);
    await avanzar();
    await tocarCronometro();
    await fireEvent.press(boton('Cancelar'));
    await avanzar();
    expect(screen.queryByText('¿Qué vas a estudiar?')).toBeNull();
    expect(await leerClave()).toBeNull();
    expect(boton('Cronómetro de estudio: iniciar')).toBeTruthy();
  });

  test('CA-2: sin materias activas arranca al momento, sin hoja', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_MATERIAS, JSON.stringify([]));
    await render(<Envoltorio materias={[]} sesionesIniciales={[]} />);
    await avanzar();
    await tocarCronometro();
    expect(screen.queryByText('¿Qué vas a estudiar?')).toBeNull();
    const clave = await leerClave();
    expect(clave).toEqual(expect.objectContaining({ version: 1, acumuladoMs: 0 }));
    expect(clave).not.toHaveProperty('materiaId');
  });

  test('CA-3: «Terminar» abre «Nueva sesión» con la materia del cronómetro', async () => {
    await render(<Envoltorio />);
    await avanzar();
    await tocarCronometro();
    await fireEvent.press(screen.getByRole('radio', { name: 'Cálculo' }));
    await fireEvent.press(boton('Empezar el cronómetro'));
    await avanzar(20 * 60000);
    await fireEvent.press(boton('Terminar y registrar la sesión'));
    await avanzar();
    expect(screen.getByRole('radio', { name: 'Materia Cálculo' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Materia Bioquímica' })).not.toBeChecked();
  });

  test('CA-3: si la materia ya no está activa, «Nueva sesión» sale con la primera activa', async () => {
    const r = await render(<Envoltorio />);
    await avanzar();
    await tocarCronometro();
    await fireEvent.press(boton('Empezar el cronómetro'));
    await avanzar(60000);
    const archivada = [MATERIAS[0], { ...MATERIAS[1], archivada: true }];
    await AsyncStorage.setItem(STORAGE_KEY_MATERIAS, JSON.stringify(archivada));
    await r.rerender(<Envoltorio materias={archivada} />);
    await avanzar();
    await fireEvent.press(boton('Terminar y registrar la sesión'));
    await avanzar();
    expect(screen.getByRole('radio', { name: 'Materia Cálculo' })).toBeChecked();
    expect(screen.queryByRole('radio', { name: 'Materia Bioquímica' })).toBeNull();
  });
});

describe('CA-1 y CA-3: lógica pura', () => {
  test('ultimaMateriaUsada: fecha y luego creadaEn; si ninguna es activa, la primera', () => {
    const materias = [{ id: 'a' }, { id: 'b' }];
    expect(
      ultimaMateriaUsada(
        [
          { materiaId: 'a', fecha: '2026-12-02', creadaEn: 5 },
          { materiaId: 'b', fecha: '2026-12-02', creadaEn: 9 },
          { materiaId: 'a', fecha: '2026-11-30', creadaEn: 99 },
        ],
        materias
      )
    ).toBe('b');
    expect(ultimaMateriaUsada([{ materiaId: 'x', fecha: '2026-12-03', creadaEn: 1 }], materias)).toBe('a');
    expect(ultimaMateriaUsada([], [])).toBeNull();
  });

  test('iniciarCronometro sin materia es igual al de siempre', () => {
    expect(iniciarCronometro(INICIO.getTime())).not.toHaveProperty('materiaId');
    expect(iniciarCronometro(INICIO.getTime(), 'm1').materiaId).toBe('m1');
  });

  test('leerEstadoCronometro conserva o quita materiaId sin invalidar el estado', () => {
    const base = { version: 1, fechaInicio: HOY, desdeMs: null, acumuladoMs: 1000 };
    const ahora = INICIO.getTime();
    expect(leerEstadoCronometro({ ...base, materiaId: 'm1' }, HOY, ahora).materiaId).toBe('m1');
    expect(leerEstadoCronometro({ ...base, materiaId: 'x'.repeat(64) }, HOY, ahora).materiaId).toHaveLength(64);
    const largo = leerEstadoCronometro({ ...base, materiaId: 'x'.repeat(65) }, HOY, ahora);
    expect(largo).not.toBeNull();
    expect(largo).not.toHaveProperty('materiaId');
    expect(leerEstadoCronometro({ ...base, materiaId: 7 }, HOY, ahora)).not.toHaveProperty('materiaId');
    expect(leerEstadoCronometro({ ...base, materiaId: '' }, HOY, ahora)).not.toHaveProperty('materiaId');
    expect(leerEstadoCronometro(base, HOY, ahora)).toEqual(base);
  });
});

describe('CA-4 y CA-5: el plan se queda', () => {
  const HOY_PLAN = '2026-12-05';
  const MATERIAS_PLAN = [{ id: 'm1', nombre: 'Física' }];
  const SESIONES_PLAN = [{ id: 's1', materiaId: 'm1', tema: 'Vectores', fecha: HOY_PLAN, minutos: 30 }];
  const entrada = (fecha, tema, extra = {}) => ({
    fecha,
    plan: { items: [{ materia: 'Física', tema, cuando: 'hoy', motivo: 'Para no olvidarlo.', ...extra }] },
    creadoEn: 1,
    firma: 'otra-firma',
  });
  const vaciar = async () => {
    await act(async () => {});
    await act(async () => {});
  };

  beforeEach(async () => {
    await AsyncStorage.clear();
    __reiniciarPlanRepasoParaTests();
    global.fetch = jest.fn();
  });
  afterEach(() => {
    delete global.fetch;
  });

  test('sin plan de hoy muestra el más reciente (no el futuro), con su fecha y sin la nota', async () => {
    await AsyncStorage.setItem(clavePlanRepaso('2026-12-01'), JSON.stringify(entrada('2026-12-01', 'Uno')));
    await AsyncStorage.setItem(clavePlanRepaso('2026-12-03'), JSON.stringify(entrada('2026-12-03', 'Tres', { minutos: 20 })));
    await AsyncStorage.setItem(clavePlanRepaso('2026-12-06'), JSON.stringify(entrada('2026-12-06', 'Seis')));
    await render(<TarjetaPlanRepaso fechaHoy={HOY_PLAN} sesiones={SESIONES_PLAN} materias={MATERIAS_PLAN} />);
    await vaciar();
    await waitFor(() => expect(screen.getByText('Física: Tres')).toBeTruthy());
    expect(screen.getByText('Plan del 3 de diciembre')).toBeTruthy();
    expect(screen.queryByText('Física: Seis')).toBeNull();
    expect(screen.queryByText('Registraste sesiones después de este plan.')).toBeNull();
    expect(screen.getByText('Del 3 dic · 20 min')).toBeTruthy(); // Spec 310 (CA-4): un plan viejo no dice «Hoy».
    expect(screen.getByText('Volver a armar el plan')).toBeTruthy();
    expect(global.fetch).not.toHaveBeenCalled();
    expect((await AsyncStorage.getAllKeys()).filter((k) => k.includes(HOY_PLAN))).toEqual([]);
  });

  test('con plan de hoy se ve como antes: sin «Plan del», con la nota si cambió, y «Hoy» sin minutos', async () => {
    await AsyncStorage.setItem(clavePlanRepaso(HOY_PLAN), JSON.stringify(entrada(HOY_PLAN, 'Vectores')));
    await render(<TarjetaPlanRepaso fechaHoy={HOY_PLAN} sesiones={SESIONES_PLAN} materias={MATERIAS_PLAN} />);
    await vaciar();
    await waitFor(() => expect(screen.getByText('Física: Vectores')).toBeTruthy());
    expect(screen.queryByText(/^Plan del/)).toBeNull();
    expect(screen.getByText('Registraste sesiones después de este plan.')).toBeTruthy();
    expect(screen.getByText('Hoy')).toBeTruthy();
  });
});

describe('CA-6 a CA-8: prompt, esquema y minutos', () => {
  const sesiones = [
    { materiaId: 'b', tema: 'Krebs 2.ª parte', fecha: HOY, minutos: 40 },
    { materiaId: 'b', tema: 'Krebs 1.ª parte', fecha: '2026-12-01', minutos: 40 },
    { materiaId: 'a', tema: 'Límites', fecha: '2026-12-02', minutos: 30 },
  ];
  const materias = [{ id: 'a', nombre: 'Cálculo' }, { id: 'b', nombre: 'Bioquímica' }];

  test('CA-6 y CA-7: días en palabras y regla de partes del mismo tema', () => {
    const prompt = construirPromptPlanRepaso(contextoRepaso(sesiones, HOY, materias));
    expect(prompt).toContain('estudiado hoy');
    expect(prompt).toContain('estudiado ayer');
    expect(prompt).toContain('estudiado hace 2 días');
    expect(prompt).not.toMatch(/hace 0/);
    expect(prompt).not.toContain('último repaso');
    expect(prompt).toContain('«Krebs 1.ª parte» y «Krebs 2.ª parte»');
    expect(prompt).toContain('un único elemento, con el nombre exacto de la parte más reciente');
    expect(prompt).toContain('"minutos": minutos sugeridos para repasar ese tema, entero de 5 a 120');
  });

  test('CA-8: el esquema pide minutos enteros', () => {
    const item = ESQUEMA_PLAN_REPASO.properties.items.items;
    expect(item.properties.minutos).toEqual({ type: 'INTEGER' });
    expect(item.required).toContain('minutos');
    expect(item.propertyOrdering).toEqual(['materia', 'tema', 'cuando', 'minutos', 'motivo']);
  });

  test('CA-8: el validador conserva minutos en rango y quita el resto sin descartar el elemento', () => {
    const temas = [
      { materia: 'Cálculo', tema: 'A' },
      { materia: 'Cálculo', tema: 'B' },
      { materia: 'Cálculo', tema: 'C' },
      { materia: 'Cálculo', tema: 'D' },
    ];
    const item = (tema, minutos) => ({ materia: 'Cálculo', tema, cuando: 'hoy', motivo: 'Repásalo.', minutos });
    const r = validarPlanRepaso({ items: [item('A', 20), item('B', 0), item('C', 121), item('D', 2.5)] }, temas);
    expect(r.items).toHaveLength(4);
    expect(r.items[0].minutos).toBe(20);
    r.items.slice(1).forEach((i) => expect(i).not.toHaveProperty('minutos'));
  });

  test('CA-8: esPlanRepasoValido acepta planes sin minutos y rechaza minutos fuera de rango', () => {
    const entrada = (extra) => ({
      fecha: HOY,
      creadoEn: 1,
      plan: { items: [{ materia: 'Cálculo', tema: 'A', cuando: 'hoy', motivo: 'Repásalo.', ...extra }] },
    });
    expect(esPlanRepasoValido(entrada({}))).toBe(true);
    expect(esPlanRepasoValido(entrada({ minutos: 5 }))).toBe(true);
    expect(esPlanRepasoValido(entrada({ minutos: 120 }))).toBe(true);
    expect(esPlanRepasoValido(entrada({ minutos: 4 }))).toBe(false);
    expect(esPlanRepasoValido(entrada({ minutos: 121 }))).toBe(false);
    expect(esPlanRepasoValido(entrada({ minutos: 20.5 }))).toBe(false);
  });
});

describe('CA-9 y CA-10: barras con poco alto en la web', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('esVentanaBaja solo en la web y con menos de 500 px de alto', () => {
    expect(barraPestanas.esVentanaBaja({ alto: 390, web: true })).toBe(true);
    expect(barraPestanas.esVentanaBaja({ alto: 844, web: true })).toBe(false);
    expect(barraPestanas.esVentanaBaja({ alto: 390, web: false })).toBe(false);
    expect(barraPestanas.esVentanaBaja({ alto: 0, web: true })).toBe(false);
  });

  test('altos de la barra de pestañas y padding de las barras fijas', () => {
    expect(barraPestanas.altoBarraPestanas(0, true)).toBe(52);
    expect(barraPestanas.altoBarraPestanas(0)).toBe(64);
    expect(barraPestanas.paddingBarraAccion(true)).toBe(4);
    expect(barraPestanas.paddingBarraAccion()).toBe(16);
  });

  test('con ventana baja las pestañas no pintan la etiqueta y conservan el nombre', async () => {
    jest.spyOn(barraPestanas, 'useVentanaBaja').mockReturnValue(true);
    await render(<BarraNavegacionInferior vistaActiva="estudio" onCambiarVista={jest.fn()} />);
    ['Inicio', 'Entrenos', 'Nutrición', 'Físico', 'Estudio'].forEach((n) => {
      expect(screen.getByRole('tab', { name: n })).toBeTruthy();
      expect(screen.queryByText(n)).toBeNull();
    });
  });

  test('sin ventana baja las etiquetas siguen', async () => {
    jest.spyOn(barraPestanas, 'useVentanaBaja').mockReturnValue(false);
    await render(<BarraNavegacionInferior vistaActiva="estudio" onCambiarVista={jest.fn()} />);
    expect(screen.getByText('Estudio')).toBeTruthy();
  });
});
