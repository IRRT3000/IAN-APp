/**
 * Spec 310: gráficas y mapa del año que se entienden de un vistazo (CA-1 a CA-5).
 */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import { AppState, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import GraficaPeso, { ejeRedondo } from '../src/components/cambioFisico/GraficaPeso';
import MapaCalorAnual from '../src/components/heatmap/MapaCalorAnual';
import MonthBlock from '../src/components/heatmap/MonthBlock';
import TarjetaPlanRepaso, { etiquetaCuandoDeOtroDia } from '../src/components/estudio/TarjetaPlanRepaso';
import FranjaCronometro from '../src/components/inicio/FranjaCronometro';
import BarraCronometroEstudio from '../src/components/estudio/BarraCronometroEstudio';
import EstudioConCrono from '../test-utils/EstudioConCrono';
import { PALETA_CLARA, TOKENS } from '../src/theme/tokens';
import { clavePlanRepaso, __reiniciarPlanRepasoParaTests } from '../src/services/planRepaso';
import { STORAGE_KEY_MATERIAS } from '../src/services/estudioStorage';
import { OLVIDO_MS, TEXTO_AVISO_OLVIDO, TEXTO_SIGUES_ESTUDIANDO } from '../src/utils/cronometroEstudio';
import { __reiniciarCronometroEstudioParaTests } from '../src/utils/useCronometroEstudio';

jest.mock('../src/components/heatmap/MonthBlock', () => {
  const mockMonthBlock = jest.fn(() => null);
  return { __esModule: true, default: mockMonthBlock };
});
jest.mock('../src/components/EstadisticasEstudioCard', () => () => null);
jest.mock('../src/utils/alertUtils', () => ({ mostrarAlerta: jest.fn() }));

// Fondos del mapa leídos al cargar (tema oscuro) y los del tema claro.
const HEATMAP_OSCURO = TOKENS.colors.heatmap;
const plano = (s) => StyleSheet.flatten(s) || {};

describe('CA-1: gráfica de peso legible', () => {
  test('ejeRedondo: paso redondo, extremos hacia fuera y 3 marcas con la media en un múltiplo del paso', () => {
    expect(ejeRedondo(57.5, 58)).toEqual({ min: 55, max: 61, marcas: [55, 58, 61] });
    expect(ejeRedondo(78, 82)).toEqual({ min: 78, max: 82, marcas: [78, 80, 82] });
    expect(ejeRedondo(70, 80)).toEqual({ min: 70, max: 82, marcas: [70, 76, 82] });
    expect(ejeRedondo(60, 90)).toEqual({ min: 60, max: 90, marcas: [60, 75, 90] });
    [ejeRedondo(57.5, 58), ejeRedondo(70.3, 79.1), ejeRedondo(61.2, 88.7)].forEach(({ min, max, marcas }) => {
      const paso = [0.5, 1, 2, 5].find((p) => Number.isInteger(min / p) && Number.isInteger(max / p) && Number.isInteger(marcas[1] / p));
      expect(paso).toBeDefined();
      expect(marcas).toHaveLength(3);
    });
  });

  const HOY = '2026-11-28';
  const r = (fecha, pesoKg) => ({ id: fecha, fecha, pesoKg, creadoEn: 1 });
  const REGISTROS = [r('2026-11-01', 71.5), r('2026-11-10', 71), r('2026-11-20', 70.4), r('2026-11-28', 69.8)];
  const oculto = { includeHiddenElements: true };

  test('3 marcas redondas, 3 fechas, un punto por pesaje y la tendencia más fina y discontinua', async () => {
    await render(<GraficaPeso registros={REGISTROS} hoy={HOY} />);
    // Spec 312 (CA-8g): las marcas llevan « kg».
    const marcas = screen.getByTestId('eje-peso').children.map((t) => Number(String(t.props.children).replace(' kg', '').replace(',', '.')));
    expect(marcas).toHaveLength(3);
    expect(marcas[0]).toBeGreaterThan(marcas[1]);
    expect(marcas[1]).toBeGreaterThan(marcas[2]);
    marcas.forEach((m) => expect(Number.isInteger(m * 2)).toBe(true));
    // Fechas inicial, intermedia (muestra central) y final.
    ['01/11', '10/11', '28/11'].forEach((f) => expect(screen.getByText(f)).toBeTruthy());
    const puntos = screen.getAllByTestId('punto-pesaje', oculto);
    expect(puntos).toHaveLength(REGISTROS.length);
    puntos.forEach((p) => expect(p.props.r).toBeGreaterThanOrEqual(3));
    const real = screen.getByTestId('linea-peso-real', oculto).props;
    const tendencia = screen.getByTestId('linea-peso-tendencia', oculto).props;
    expect(Number(real.strokeWidth)).toBeGreaterThan(Number(tendencia.strokeWidth));
    expect(tendencia.strokeDasharray).toBeTruthy();
  });

  test('con 2 pesos no hay fecha intermedia', async () => {
    await render(<GraficaPeso registros={[r('2026-11-20', 70.4), r('2026-11-28', 69.8)]} hoy={HOY} />);
    expect(screen.getByText('20/11')).toBeTruthy();
    expect(screen.getByText('28/11')).toBeTruthy();
    expect(screen.getAllByText(/^\d{2}\/\d{2}$/)).toHaveLength(2);
  });

  test('los botones de rango tienen separación entre sí', async () => {
    await render(<GraficaPeso registros={REGISTROS} hoy={HOY} />);
    const grupo = screen.getByLabelText('Rango de la gráfica de peso');
    expect(plano(grupo.props.style).gap).toBeGreaterThanOrEqual(TOKENS.spacing.xs);
  });
});

describe('CA-2: niveles del mapa distinguibles', () => {
  // Misma fórmula que contrasteTokens.test.js (WCAG 2.2).
  const luminancia = (hex) => {
    const canales = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const lineal = canales.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * lineal[0] + 0.7152 * lineal[1] + 0.0722 * lineal[2];
  };
  const contraste = (a, b) => {
    const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
    return (l1 + 0.05) / (l2 + 0.05);
  };

  test.each([
    ['oscuro', HEATMAP_OSCURO, '#121211', '#EDEBE6'],
    ['claro', PALETA_CLARA.heatmap, '#FFFFFF', '#1A1917'],
  ])('tema %s: cada nivel contiguo ≥ 1,4:1 y los niveles 0 y 4 sin cambios', (_tema, h, nivel0, nivel4) => {
    expect(h.level0.bg).toBe(nivel0);
    expect(h.level4.bg).toBe(nivel4);
    [1, 2, 3, 4].forEach((n) => {
      expect(contraste(h[`level${n}`].bg, h[`level${n - 1}`].bg)).toBeGreaterThanOrEqual(1.4);
      expect(contraste(h[`level${n}`].text, h[`level${n}`].bg)).toBeGreaterThanOrEqual(4.5);
    });
  });
});

describe('CA-3: Tu año con pocos meses usa el tamaño grande y sin caja', () => {
  const propsDeMeses = () => MonthBlock.mock.calls.map(([p]) => p);
  beforeEach(() => MonthBlock.mockClear());

  test('con 3 meses, cada mes grande y a ancho completo', async () => {
    await render(<MapaCalorAnual resumenAnual={{ '2026-10-05': { nivel: 1 } }} year={2026} fechaHoy="2026-12-04" />);
    const props = propsDeMeses();
    expect(new Set(props.map((p) => p.monthIndex))).toEqual(new Set([9, 10, 11]));
    props.forEach((p) => {
      expect(p.tamanoGrande).toBe(true);
      expect(p.anchoCompleto).toBe(true);
    });
  });

  test('con más de 3 meses, compactos como antes', async () => {
    await render(<MapaCalorAnual resumenAnual={{ '2026-08-05': { nivel: 1 } }} year={2026} fechaHoy="2026-12-04" />);
    propsDeMeses().forEach((p) => {
      expect(p.tamanoGrande).toBe(false);
      expect(p.anchoCompleto).toBe(false);
    });
  });
});

describe('CA-4: el plan de repaso de otro día no dice «Hoy»', () => {
  const HOY_PLAN = '2026-12-05';
  const MATERIAS_PLAN = [{ id: 'm1', nombre: 'Física' }];
  const SESIONES_PLAN = [{ id: 's1', materiaId: 'm1', tema: 'Vectores', fecha: HOY_PLAN, minutos: 30 }];
  const item = (tema, cuando, extra = {}) => ({ materia: 'Física', tema, cuando, motivo: 'Para no olvidarlo.', ...extra });

  beforeEach(async () => {
    await AsyncStorage.clear();
    __reiniciarPlanRepasoParaTests();
    global.fetch = jest.fn();
  });
  afterEach(() => {
    delete global.fetch;
  });

  test('etiquetas relativas al día del plan', () => {
    expect(etiquetaCuandoDeOtroDia('hoy', '2026-12-08')).toBe('Del 8 dic');
    expect(etiquetaCuandoDeOtroDia('mañana', '2026-12-31')).toBe('Del 1 ene');
    expect(etiquetaCuandoDeOtroDia('esta semana', '2026-12-08')).toBe('Semana del 8 dic');
  });

  test('plan viejo: fechas cortas, sin «Hoy» ni «Mañana», y la invitación a pedir uno nuevo', async () => {
    const entrada = {
      fecha: '2026-12-03',
      plan: { items: [item('Uno', 'hoy', { minutos: 20 }), item('Dos', 'mañana')] },
      creadoEn: 1,
    };
    await AsyncStorage.setItem(clavePlanRepaso('2026-12-03'), JSON.stringify(entrada));
    await render(<TarjetaPlanRepaso fechaHoy={HOY_PLAN} sesiones={SESIONES_PLAN} materias={MATERIAS_PLAN} />);
    await waitFor(() => expect(screen.getByText('Física: Uno')).toBeTruthy());
    expect(screen.getByText('Del 3 dic · 20 min')).toBeTruthy();
    expect(screen.getByText('Del 4 dic')).toBeTruthy();
    expect(screen.queryByText(/^Hoy/)).toBeNull();
    expect(screen.queryByText(/^Mañana/)).toBeNull();
    expect(screen.getByText('Es de otro día: pide uno nuevo para hoy')).toBeTruthy();
    expect(screen.getByText('Volver a armar el plan')).toBeTruthy();
  });

  test('plan de hoy: «Hoy» como siempre y sin la invitación', async () => {
    const entrada = { fecha: HOY_PLAN, plan: { items: [item('Vectores', 'hoy')] }, creadoEn: 1 };
    await AsyncStorage.setItem(clavePlanRepaso(HOY_PLAN), JSON.stringify(entrada));
    await render(<TarjetaPlanRepaso fechaHoy={HOY_PLAN} sesiones={SESIONES_PLAN} materias={MATERIAS_PLAN} />);
    await waitFor(() => expect(screen.getByText('Física: Vectores')).toBeTruthy());
    expect(screen.getByText('Hoy')).toBeTruthy();
    expect(screen.queryByText('Es de otro día: pide uno nuevo para hoy')).toBeNull();
  });
});

describe('CA-5: cronómetro olvidado', () => {
  const MIN = 60000;
  const INICIO = new Date(2026, 10, 29, 9, 0, 0);
  const MATERIAS = [{ id: 'm1', nombre: 'Cálculo', categoria: 'Escuela' }];
  const estadoOriginal = AppState.currentState;
  const avanzar = async (ms) => {
    await act(async () => {
      await jest.advanceTimersByTimeAsync(ms);
    });
  };
  const boton = (nombre) => screen.getByRole('button', { name: nombre });

  beforeEach(async () => {
    jest.useFakeTimers({ now: INICIO, doNotFake: ['nextTick', 'queueMicrotask'] });
    __reiniciarCronometroEstudioParaTests();
    AppState.currentState = 'active';
    await AsyncStorage.clear();
    await AsyncStorage.setItem(STORAGE_KEY_MATERIAS, JSON.stringify(MATERIAS));
  });
  afterEach(() => {
    jest.useRealTimers();
    AppState.currentState = estadoOriginal;
  });

  const corriendo = (ms) => ({ version: 1, fechaInicio: '2026-11-29', desdeMs: INICIO.getTime() - ms, acumuladoMs: 0 });
  const enPausa = (ms) => ({ version: 1, fechaInicio: '2026-11-29', desdeMs: null, acumuladoMs: ms });
  const pintar = (estado) =>
    render(
      <>
        <FranjaCronometro estado={estado} onPausar={jest.fn()} onReanudar={jest.fn()} onAbrirEstudio={jest.fn()} />
        <BarraCronometroEstudio estado={estado} onPausar={jest.fn()} onReanudar={jest.fn()} onTerminar={jest.fn()} onDescartar={jest.fn()} />
      </>
    );

  test('más de 3 h corriendo: la franja y la barra preguntan «¿Sigues estudiando?»', async () => {
    expect(OLVIDO_MS).toBe(3 * 60 * MIN);
    await pintar(corriendo(OLVIDO_MS + MIN));
    expect(screen.getByText(TEXTO_SIGUES_ESTUDIANDO)).toBeTruthy();
    expect(screen.getByTestId('cronometro-sigues', { includeHiddenElements: true })).toBeTruthy();
  });

  test('menos de 3 h, o en pausa, no pregunta', async () => {
    await pintar(corriendo(OLVIDO_MS - MIN));
    expect(screen.queryByText(TEXTO_SIGUES_ESTUDIANDO, { includeHiddenElements: true })).toBeNull();
    await pintar(enPausa(OLVIDO_MS + MIN));
    expect(screen.queryByText(TEXTO_SIGUES_ESTUDIANDO, { includeHiddenElements: true })).toBeNull();
  });

  function Envoltorio() {
    const [sesiones, setSesiones] = useState([]);
    return (
      <EstudioConCrono
        sesionesExternas={sesiones}
        materiasExternas={MATERIAS}
        datosCargados
        onSesionesActualizadas={(f) => setSesiones((prev) => (typeof f === 'function' ? f(prev) : f))}
        onMateriasActualizadas={jest.fn()}
      />
    );
  }

  test('al terminar pasadas las 3 h, el formulario avisa sobre el campo de minutos', async () => {
    await render(<Envoltorio />);
    await avanzar(0);
    await fireEvent.press(boton('Cronómetro de estudio: iniciar'));
    await avanzar(0);
    await fireEvent.press(boton('Empezar el cronómetro'));
    await avanzar(0);
    jest.setSystemTime(INICIO.getTime() + OLVIDO_MS + 10 * MIN);
    await avanzar(1000);
    expect(screen.getByText(TEXTO_SIGUES_ESTUDIANDO, { includeHiddenElements: true })).toBeTruthy();
    await fireEvent.press(boton('Terminar y registrar la sesión'));
    await avanzar(0);
    expect(screen.getByTestId('aviso-minutos-cronometro').props.children).toBe(TEXTO_AVISO_OLVIDO);
  });

  test('al terminar antes de las 3 h, sin aviso', async () => {
    await render(<Envoltorio />);
    await avanzar(0);
    await fireEvent.press(boton('Cronómetro de estudio: iniciar'));
    await avanzar(0);
    await fireEvent.press(boton('Empezar el cronómetro'));
    await avanzar(0);
    jest.setSystemTime(INICIO.getTime() + 30 * MIN);
    await avanzar(1000);
    await fireEvent.press(boton('Terminar y registrar la sesión'));
    await avanzar(0);
    expect(screen.getByLabelText('Tema estudiado')).toBeTruthy();
    expect(screen.queryByTestId('aviso-minutos-cronometro')).toBeNull();
  });
});
