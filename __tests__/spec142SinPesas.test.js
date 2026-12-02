/**
 * Spec 142: métricas para quien entrena sin pesas, «PC» pasa a «Mi peso» y «Hoy toca…» va lo primero en Entrenos.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { AccessibilityInfo } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen } from '@testing-library/react-native';
import EntrenamientosView from '../src/components/EntrenamientosView';
import * as storage from '../src/services/storage';
import * as alertUtils from '../src/utils/alertUtils';
import * as sonidos from '../src/services/sonidos';
import { STORAGE_KEY_PLAN_CERO } from '../src/services/planCero';
import { entrenaSinPesas, registrosConPeso } from '../src/utils/sinPesas';
import { textoPesoSerie, textoSerie } from '../src/utils/tipoSerie';
import { resumenSeriesCorto } from '../src/components/entrenamientos/TarjetaUltimaSesion';
import { GLOSARIO } from '../src/constants/glosario';
import { usarRelojFijo } from '../test-utils/relojFijo';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);

const HOY = '2026-11-30';
const fecha = (n) => {
  const [a, m, d] = HOY.split('-').map(Number);
  return storage.obtenerFechaLocal(new Date(a, m - 1, d - n));
};

let id = 0;
const caminata = (f, minutos = 10) => ({ id: `c${(id += 1)}`, fecha: f, tipo: 'cardio', ejercicio: 'Caminar', minutos });
const corporal = (f, detalle = [{ serie: 1, peso: 0, repeticiones: 10 }]) => ({
  id: `f${(id += 1)}`,
  fecha: f,
  ejercicio: 'Flexiones',
  implemento: 'Corporal',
  series: detalle.length,
  repeticiones: detalle[0].repeticiones,
  peso: detalle[0].peso,
  seriesDetalle: detalle,
  creadoEn: id,
});
const conPesas = (f, peso = 20, extra = {}) => ({
  id: `p${(id += 1)}`,
  fecha: f,
  ejercicio: 'Press banca',
  implemento: 'Barra',
  series: 1,
  repeticiones: 8,
  peso,
  seriesDetalle: [{ serie: 1, peso, repeticiones: 8, ...extra }],
  creadoEn: id,
});

describe('entrenaSinPesas', () => {
  test('CA-1: solo caminatas y ejercicios sin peso → true', () => {
    expect(entrenaSinPesas([caminata(HOY), corporal(HOY), corporal(fecha(5))], HOY)).toBe(true);
  });
  test('CA-2: una serie de 20 kg hace 10 días → false', () => {
    expect(entrenaSinPesas([caminata(HOY), conPesas(fecha(10))], HOY)).toBe(false);
  });
  test('CA-3: sin registros en 28 días → false', () => {
    expect(entrenaSinPesas([], HOY)).toBe(false);
    expect(entrenaSinPesas([caminata(fecha(28))], HOY)).toBe(false);
  });
  test('ventana: el día 27 cuenta, el 28 no; el registro de mañana y las fechas inválidas se ignoran', () => {
    expect(entrenaSinPesas([caminata(fecha(27))], HOY)).toBe(true);
    expect(entrenaSinPesas([caminata(HOY), conPesas(fecha(27))], HOY)).toBe(false);
    expect(entrenaSinPesas([caminata(HOY), conPesas(fecha(28))], HOY)).toBe(true);
    expect(entrenaSinPesas([caminata(HOY), conPesas(fecha(-1))], HOY)).toBe(true);
    expect(entrenaSinPesas([caminata(fecha(-1))], HOY)).toBe(false);
    expect(entrenaSinPesas([caminata(HOY), conPesas('2026-02-30')], HOY)).toBe(true);
  });
  test('el lastre y el calentamiento con peso cuentan; la asistida no', () => {
    expect(entrenaSinPesas([corporal(HOY, [{ serie: 1, peso: 10, repeticiones: 8 }])], HOY)).toBe(false);
    expect(entrenaSinPesas([conPesas(HOY, 20, { tipo: 'calentamiento' })], HOY)).toBe(false);
    expect(entrenaSinPesas([corporal(HOY, [{ serie: 1, peso: 20, repeticiones: 8, asistida: true }])], HOY)).toBe(true);
  });
});

describe('«Mi peso» en lugar de «PC» (CA-5)', () => {
  test('textos de serie, historial y glosario', () => {
    expect(textoPesoSerie({ peso: 0 }, { corporal: true })).toBe('Mi peso');
    expect(textoSerie({ peso: 0, repeticiones: 12 }, { corporal: true })).toEqual({
      texto: 'Mi peso × 12',
      leido: 'Mi peso por 12',
    });
    expect(textoSerie({ peso: 10, repeticiones: 8 }, { corporal: true }).texto).toBe('Mi peso + 10 kg × 8');
    expect(resumenSeriesCorto([{ peso: 0, repeticiones: 9 }])).toBe('Mi peso × 9');
    const pc = GLOSARIO.find((g) => g.clave === 'pc');
    expect(pc.termino).toBe('Mi peso (peso corporal)');
    expect(pc.explicacion).toContain('«Mi peso + 10 kg»');
    expect(`${pc.termino} ${pc.explicacion}`).not.toMatch(/\bPC\b/);
  });
});

describe('Entrenos: métricas y orden', () => {
  const vaciar = () =>
    act(async () => {
      for (let i = 0; i < 25; i += 1) await Promise.resolve();
    });
  const montar = async (lista) => {
    await AsyncStorage.setItem(storage.STORAGE_KEY, JSON.stringify(lista));
    await render(<EntrenamientosView entrenamientos={lista} onEntrenamientosActualizados={jest.fn()} />);
    await vaciar();
  };
  /** Textos y nombres accesibles del árbol, en orden de pantalla. */
  const textoArbol = () => {
    const partes = [];
    const recorrer = (n) => {
      if (n == null) return;
      if (typeof n === 'string') return partes.push(n);
      if (Array.isArray(n)) return n.forEach(recorrer);
      if (n.props?.accessibilityLabel) partes.push(n.props.accessibilityLabel);
      (n.children ?? []).forEach(recorrer);
    };
    recorrer(screen.toJSON());
    return partes.join(' | ');
  };

  usarRelojFijo(2026, 10, 30);
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
    jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('CA-1: sin pesas se ven «Ejercicios» y «Cardio», sin Series ni Volumen', async () => {
    const lista = [caminata(HOY, 10), corporal(HOY), corporal(HOY), corporal(HOY), corporal(HOY)];
    await montar(lista);
    expect(screen.getByLabelText('Ejercicios: 4')).toBeTruthy();
    // Spec 184: «Minutos» pasa a llamarse «Cardio».
    expect(screen.getByLabelText('Cardio: 10 min')).toBeTruthy();
    expect(screen.queryByLabelText(/^Series: /)).toBeNull();
    expect(screen.queryByLabelText(/^Kilos movidos: /)).toBeNull();
  });

  test('Spec 184: sin cardio ese día, no sale «Cardio: 0 min»', async () => {
    await montar([caminata(fecha(2)), corporal(HOY), corporal(HOY)]);
    expect(screen.getByLabelText('Ejercicios: 2')).toBeTruthy();
    expect(screen.queryByLabelText(/^Cardio: \d/)).toBeNull();
    expect(screen.queryByLabelText(/^Minutos: /)).toBeNull();
  });

  test('Spec 192: con pesas, el cardio del día sale tras «Kilos movidos»; sin cardio, no', async () => {
    await montar([caminata(HOY, 20), conPesas(HOY, 50)]);
    expect(screen.getByLabelText(/^Kilos movidos: /)).toBeTruthy();
    expect(screen.getByLabelText('Cardio: 20 min')).toBeTruthy();
    await screen.rerender(<></>);
    await montar([conPesas(HOY, 50)]);
    expect(screen.queryByLabelText(/^Cardio: \d/)).toBeNull();
  });

  test('CA-2 y CA-3: con pesas en la ventana o sin registros, la vista de siempre', async () => {
    await montar([caminata(HOY), conPesas(fecha(10))]);
    expect(screen.getByLabelText(/^Series: /)).toBeTruthy();
    expect(screen.getByLabelText(/^Kilos movidos: /)).toBeTruthy();
    expect(screen.queryByLabelText(/^Minutos: /)).toBeNull();
    screen.unmount();
    await montar([]);
    expect(screen.getByLabelText('Ejercicios: 0')).toBeTruthy();
    expect(screen.getByLabelText(/^Series: /)).toBeTruthy();
  });

  test('CA-6: con un plan activo «Hoy toca…» va antes de las métricas y de «Empezar ejercicio»', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY_PLAN_CERO,
      JSON.stringify({ planId: 'cero-caminar', inicio: fecha(14), sesionesHechas: 4, ultimaFecha: fecha(2) })
    );
    await montar([]);
    const arbol = textoArbol();
    const plan = arbol.indexOf('Hoy toca');
    expect(plan).toBeGreaterThan(-1);
    expect(plan).toBeLessThan(arbol.indexOf('Ejercicios: 0'));
    expect(plan).toBeLessThan(arbol.indexOf('Empezar ejercicio'));
  });

  test('CA-6: sin plan, las métricas siguen primero', async () => {
    await montar([]);
    const arbol = textoArbol();
    expect(arbol.indexOf('Hoy toca')).toBe(-1);
    expect(arbol.indexOf('Ejercicios: 0')).toBeLessThan(arbol.indexOf('Empezar ejercicio'));
  });
});

describe('Spec 142 (revisión): día del historial con pesas', () => {
  it('registrosConPeso detecta series con peso y no cuenta asistidas ni corporales', () => {
    expect(registrosConPeso([conPesas(HOY)])).toBe(true);
    expect(registrosConPeso([corporal(HOY), caminata(HOY)])).toBe(false);
    expect(registrosConPeso([])).toBe(false);
    expect(registrosConPeso(null)).toBe(false);
  });
});
