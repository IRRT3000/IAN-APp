/** Specs 238 a 241 (ronda 13). */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { AccessibilityInfo } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen } from '@testing-library/react-native';
import EntrenamientosView from '../src/components/EntrenamientosView';
import * as storage from '../src/services/storage';
import * as alertUtils from '../src/utils/alertUtils';
import * as sonidos from '../src/services/sonidos';
import { STORAGE_KEY_PLAN_CERO } from '../src/services/planCero';
import { usarRelojFijo } from '../test-utils/relojFijo';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);

const MIN = 60 * 1000;
const leer = (r) => fs.readFileSync(path.join(__dirname, '..', r), 'utf8');

describe('Spec 238: la pausa no cuenta en la rutina', () => {
  const T = 1_800_000_000_000;
  const paso = { ejercicio: 'Sentadilla', grupoMuscular: 'Piernas', implemento: 'Barra', series: 3, repeticiones: 10 };
  const borrador = (actualizadoEn, rutina = { id: 'r1', nombre: 'Pierna', ejercicios: [paso], indice: 0, iniciadaEn: T }) => ({
    ejercicio: 'Sentadilla',
    implemento: 'Barra',
    seriesDetalle: [],
    actualizadoEn,
    rutina,
  });
  const cargarEn = async (ahora, b) => {
    await AsyncStorage.setItem(storage.STORAGE_KEY_SESION_ACTIVA_DRAFT, JSON.stringify(b));
    jest.spyOn(Date, 'now').mockReturnValue(ahora);
    return storage.cargarSesionActivaDraft();
  };
  afterEach(() => jest.restoreAllMocks());

  test('CA-1: una pausa de 240 min se descuenta', async () => {
    const r = await cargarEn(T + 242 * MIN, borrador(T + 2 * MIN));
    expect(r.rutina.iniciadaEn).toBe(T + 240 * MIN);
  });
  test('CA-2: una pausa de 10 min no cambia nada', async () => {
    const r = await cargarEn(T + 12 * MIN, borrador(T + 2 * MIN));
    expect(r.rutina.iniciadaEn).toBe(T);
  });
  test('CA-3: sin actualizadoEn válido, igual que antes', async () => {
    const r = await cargarEn(T + 242 * MIN, borrador('x'));
    expect(r.rutina.iniciadaEn).toBe(T);
  });
});

describe('Specs 239 y 240: textos', () => {
  test('239: la etiqueta del objetivo encoge, va en una línea y sin mayúsculas', () => {
    const src = leer('src/components/PanelConfiguracionLateral.jsx');
    expect(src).not.toMatch(/etiquetaObjetivo\(objetivoPasaporte\)\)\.toUpperCase/);
    expect(src).toMatch(/badgeObjetivoPasaporte: \{[^}]*flexShrink: 1[^}]*maxWidth: '45%'/);
  });
  test('240: no queda «añadida a tu día»', () => {
    expect(leer('src/components/NutricionView.jsx')).not.toMatch(/añadida a tu día/);
    expect(leer('src/components/NutricionView.jsx')).toMatch(/Añadido a tu día: \$\{plato\.nombre\}/);
  });
});

describe('Spec 241: sin «Kilos movidos» con plan sin pesas', () => {
  usarRelojFijo(2026, 10, 30);
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
    jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
  });
  afterEach(() => jest.restoreAllMocks());
  const montarConPlan = async (planId) => {
    await AsyncStorage.setItem(
      STORAGE_KEY_PLAN_CERO,
      JSON.stringify({ planId, inicio: '2026-11-30', sesionesHechas: 0, ultimaFecha: null })
    );
    await render(<EntrenamientosView entrenamientos={[]} onEntrenamientosActualizados={jest.fn()} />);
    await act(async () => {
      for (let i = 0; i < 25; i += 1) await Promise.resolve();
    });
  };
  test.each(['cero-casa', 'cero-caminar'])('CA-1: %s', async (planId) => {
    await montarConPlan(planId);
    expect(screen.getByLabelText('Ejercicios: 0')).toBeTruthy();
    expect(screen.queryByLabelText(/^Kilos movidos: /)).toBeNull();
  });
  test('con el plan de gimnasio sigue saliendo', async () => {
    await montarConPlan('cero-gimnasio');
    expect(screen.getByLabelText(/^Kilos movidos: /)).toBeTruthy();
  });
});
