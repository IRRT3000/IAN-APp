/** Specs 230 a 233 (ronda 11). */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen, within } from '@testing-library/react-native';
import MenuBienvenida from '../src/components/MenuBienvenida';
import { STORAGE_KEY_CHECKIN } from '../src/services/checkin';
import { obtenerFechaLocal } from '../src/services/storage';
import * as storage from '../src/services/storage';
import OnboardingBienvenidaModal from '../src/components/OnboardingBienvenidaModal';
import { avanzarTiempo, pulsarEtiqueta, pulsarTexto } from '../test-utils/altaOnboarding';
import { repartirRedondeo } from '../src/utils/repartoPorcentajes';
import { estadoSueno } from '../src/utils/estadoMeta';
import { ACTIVIDADES_CARDIO, actividadCardioDeBusqueda, etiquetaActividad } from '../src/utils/cardio';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

const AHORA = new Date(2026, 11, 2, 10, 0, 0);
const PERFIL = {
  nombre: 'Paola', sexo: 'Mujer', fechaNacimiento: '2001-05-10', alturaCm: 165, pesoKgBase: 60, pesoKgActual: 60,
  fechaInicioEntreno: '2026-12-02', objetivo: 'Mantenimiento', onboardingCompletado: true,
  nivelActividad: 'sedentaria', diasEntrenoSemana: 3, metasPendientes: true,
};

describe('Spec 230: «Terminar mis metas» guarda al seguir', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.useFakeTimers({ now: AHORA, doNotFake: ['nextTick', 'queueMicrotask'] });
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });
  const abrir = async (perfilInicial) => {
    await storage.guardarPerfilCompletoUsuario(perfilInicial);
    await render(<OnboardingBienvenidaModal visible modo="metas" perfilInicial={perfilInicial} onCerrar={jest.fn()} />);
    await avanzarTiempo();
  };

  // Spec 249: pasa antes por la experiencia.
  test('CA-1: con metas pendientes guarda la actividad y suma la clave a lo ya respondido', async () => {
    await abrir({ ...PERFIL, metasRespondidas: ['diasEntrenoSemana'] });
    // Spec 249: con metas pendientes se empieza por «¿Desde cuándo entrenas?».
    // Spec 267 (CA-9): la fecha de inicio empieza vacía hasta responderla.
    await pulsarEtiqueta('Empecé hoy (Usar fecha actual)');
    await pulsarTexto('Continuar');
    await pulsarEtiqueta('Actividad Ligera');
    await pulsarTexto('Continuar');
    await avanzarTiempo();
    const perfil = await storage.cargarPerfilUsuario();
    expect(perfil.nivelActividad).toBe('ligera');
    expect([...perfil.metasRespondidas].sort()).toEqual(['diasEntrenoSemana', 'nivelActividad']);
    expect(perfil.metasPendientes).toBe(true);
    expect(screen.getByText('¿Cuántos días entrenas a la semana?')).toBeTruthy();
  });

  test('CA-3: «Recalcular» (sin metas pendientes) no guarda al seguir', async () => {
    await abrir({ ...PERFIL, metasPendientes: false });
    await pulsarEtiqueta('Actividad Ligera');
    await pulsarTexto('Continuar');
    await avanzarTiempo();
    expect((await storage.cargarPerfilUsuario()).nivelActividad).toBe('sedentaria');
  });
});

describe('Spec 231: reparto del redondeo', () => {
  test('los enteros suman el total redondeado y los null se quedan', () => {
    // Cinco áreas a 17,8 % (89 % en total): por separado serían 18 × 5 = 90.
    const r = repartirRedondeo([17.8, 17.8, 17.8, 17.8, 17.8]);
    expect(r.reduce((a, b) => a + b, 0)).toBe(89);
    expect(repartirRedondeo([33.3333, null, 33.3333, 33.3334])).toEqual([33, null, 33, 34]);
    expect(repartirRedondeo([null, null])).toEqual([null, null]);
    expect(repartirRedondeo([25, 25, 25, 25])).toEqual([25, 25, 25, 25]);
  });
});

describe('Spec 232: sueño en rango sano', () => {
  test('CA-1: el anillo de Inicio con 14 h no lleva check; con 8 h sí', async () => {
    const hoy = obtenerFechaLocal();
    for (const [horas, conCheck] of [[14, false], [8, true]]) {
      await AsyncStorage.clear();
      await AsyncStorage.setItem(STORAGE_KEY_CHECKIN, JSON.stringify({ [hoy]: { animo: 4, suenoHoras: horas } }));
      const vista = await render(
        <MenuBienvenida fechaHoy={hoy} entrenamientos={[]} resumenAnual={{}} perfilUsuario={PERFIL} datosCargados onIrAFitnessTracker={jest.fn()} onIrANutricion={jest.fn()} />
      );
      await act(async () => {});
      await act(async () => {});
      const check = within(screen.getByTestId('anillo-celda-sueno', { includeHiddenElements: true })).queryByTestId('anillo-cumplido', { includeHiddenElements: true });
      expect(Boolean(check)).toBe(conCheck);
      await vista.unmount();
    }
  });

  test('cumplida de 7 a 10 h, por encima de 10', () => {
    expect(estadoSueno(null)).toBe('en-curso');
    expect(estadoSueno(6.5)).toBe('en-curso');
    expect(estadoSueno(7)).toBe('cumplida');
    expect(estadoSueno(10)).toBe('cumplida');
    expect(estadoSueno(10.5)).toBe('por-encima');
    expect(estadoSueno(14)).toBe('por-encima');
  });
});

test('Spec 233: «Yoga o pilates» en cardio', () => {
  expect(etiquetaActividad('yoga')).toBe('Yoga o pilates');
  expect(ACTIVIDADES_CARDIO.map((a) => a.id).slice(-5)).toEqual(['yoga', 'futbol', 'baile', 'clase', 'otra']); // Spec 259: baile
  expect(actividadCardioDeBusqueda('Pilates')).toBe('yoga');
  expect(actividadCardioDeBusqueda('yoga suave')).toBe('yoga');
});
