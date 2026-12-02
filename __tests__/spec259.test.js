/** Spec 259: «Baile o zumba» en cardio y kcal estimadas en la tarjeta. */
import '../test-utils/setupComponentes';
import React from 'react';
import { render, screen } from '@testing-library/react-native';
import TarjetaCardio from '../src/components/entrenamientos/TarjetaCardio';
import EntrenamientosView from '../src/components/EntrenamientosView';
import { obtenerFechaLocal } from '../src/utils/dateUtilsLocal';
import {
  ACTIVIDADES_CARDIO,
  actividadCardioDeBusqueda,
  etiquetaActividad,
  formularioCardioInicial,
  kcalCardio,
  validarCardio,
} from '../src/utils/cardio';

// Dobles como en cardioUI.test.js: la vista monta sin catálogo, miniaturas ni Live Mode.
jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/components/heatmap/MonthBlock', () => () => null);
jest.mock('../src/components/LiveModeModal', () => () => null);
jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  cargarSesionActivaDraft: jest.fn(() => Promise.resolve(null)),
  cargarCatalogoPersonalizado: jest.fn(() => Promise.resolve([])),
}));

describe('CA-1: actividad «Baile o zumba»', () => {
  test('va antes de «clase», que cambia de nombre', () => {
    const ids = ACTIVIDADES_CARDIO.map((a) => a.id);
    expect(ids.indexOf('baile')).toBe(ids.indexOf('clase') - 1);
    expect(etiquetaActividad('baile')).toBe('Baile o zumba');
    expect(etiquetaActividad('clase')).toBe('Clase (spinning, aeróbicos)');
  });
  test('«zumba» y «baile» la encuentran', () => {
    for (const b of ['zumba', 'Zumba', 'baile', 'Bailar', 'danza']) expect(actividadCardioDeBusqueda(b)).toBe('baile');
    expect(actividadCardioDeBusqueda('spinning')).toBe('clase');
  });
  test('se valida y un registro antiguo con «clase» sigue funcionando', () => {
    expect(validarCardio({ actividad: 'baile', minutosTexto: '45' })).toEqual({
      valido: true,
      datos: { actividad: 'baile', ejercicio: 'Baile o zumba', minutos: 45, distanciaKm: null },
    });
    const viejo = { tipo: 'cardio', actividad: 'clase', ejercicio: 'Clase dirigida', minutos: 30 };
    expect(formularioCardioInicial(viejo).actividad).toBe('clase');
    expect(kcalCardio(viejo, 70)).toBe(230);
  });
});

describe('CA-2: kcalCardio', () => {
  test('MET × peso × horas, redondeado a 10', () => {
    // 6,5 × 76 × 1 = 494 → 490
    expect(kcalCardio({ actividad: 'baile', minutos: 60 }, 76)).toBe(490);
    // 3,5 × 80 × 0,5 = 140
    expect(kcalCardio({ actividad: 'caminar', minutos: 30 }, 80)).toBe(140);
    // 9,8 × 70 × 0,75 = 514,5 → 510
    expect(kcalCardio({ actividad: 'correr', minutos: 45 }, 70)).toBe(510);
    expect(kcalCardio({ actividad: 'otra', minutos: 60 }, 60)).toBe(300);
  });
  test('sin peso válido o sin minutos, null', () => {
    expect(kcalCardio({ actividad: 'baile', minutos: 60 }, null)).toBeNull();
    expect(kcalCardio({ actividad: 'baile', minutos: 60 }, 29)).toBeNull();
    expect(kcalCardio({ actividad: 'baile', minutos: 60 }, 301)).toBeNull();
    expect(kcalCardio({ actividad: 'baile', minutos: 0 }, 70)).toBeNull();
    expect(kcalCardio({ actividad: 'baile' }, 70)).toBeNull();
  });
});

describe('CA-3: tarjeta con kcal estimadas', () => {
  const item = { id: 1, tipo: 'cardio', actividad: 'baile', ejercicio: 'Baile o zumba', minutos: 60 };
  test('con peso muestra «unas N kcal» y lo dice al lector de pantalla', async () => {
    await render(<TarjetaCardio item={item} pesoKg={76} onEditar={jest.fn()} onBorrar={jest.fn()} />);
    expect(screen.getByText('Cardio · unas 490 kcal')).toBeTruthy();
    expect(screen.getByLabelText('Cardio, unas 490 kilocalorías estimadas')).toBeTruthy();
  });
  test('sin peso no muestra estimación', async () => {
    await render(<TarjetaCardio item={item} onEditar={jest.fn()} onBorrar={jest.fn()} />);
    expect(screen.getByText('Cardio')).toBeTruthy();
    expect(screen.queryByText(/kcal/)).toBeNull();
  });
});

describe('CA-3: la vista solo estima con perfil completo (Spec 093: sin peso inventado)', () => {
  const cardio = { id: 'c1', tipo: 'cardio', actividad: 'baile', ejercicio: 'Baile o zumba', minutos: 60, fecha: obtenerFechaLocal() };
  const COMPLETO = { onboardingCompletado: true, alturaCm: 158, pesoKgActual: 76 };
  test('con perfil completo, la tarjeta muestra la estimación', async () => {
    await render(<EntrenamientosView entrenamientos={[cardio]} perfilUsuario={COMPLETO} onEntrenamientosActualizados={jest.fn()} />);
    expect(await screen.findByText('Cardio · unas 490\u00A0kcal')).toBeTruthy();
  });
  test('sin perfil completo (perfil por defecto de 74 kg), no hay estimación', async () => {
    const porDefecto = { onboardingCompletado: false, alturaCm: 182, pesoKgBase: 74 };
    await render(<EntrenamientosView entrenamientos={[cardio]} perfilUsuario={porDefecto} onEntrenamientosActualizados={jest.fn()} />);
    expect(await screen.findByText('Baile o zumba · 60 min')).toBeTruthy();
    expect(screen.queryByText(/kcal/)).toBeNull();
  });
});
