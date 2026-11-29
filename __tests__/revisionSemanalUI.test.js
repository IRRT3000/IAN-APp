/** Spec 089, CA-3: sección «Revisión semanal» de Nutrición. */
import '../test-utils/setupComponentes';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import TarjetaRevisionSemanal from '../src/components/nutricion/TarjetaRevisionSemanal';
import * as storage from '../src/services/storage';
import { mostrarAlerta } from '../src/utils/alertUtils';
import { sumarDias } from '../src/utils/tendenciaPeso';

jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  cargarCambiosFisicos: jest.fn(),
  guardarMetaNutricion: jest.fn(),
}));
jest.mock('../src/utils/alertUtils', () => ({
  ...jest.requireActual('../src/utils/alertUtils'),
  mostrarAlerta: jest.fn(),
}));

const HOY = '2026-12-01';
const d = (n) => sumarDias(HOY, -n);
const PESOS = [21, 16, 11, 6, 1].map((n, i) => ({ fecha: d(n), pesoKg: 80 - 0.2 * i, creadoEn: i }));
const COMIDAS = Array.from({ length: 20 }, (_, i) => ({ fecha: d(21 - i), calorias: 2000 }));
const PERFIL = {
  onboardingCompletado: true,
  alturaCm: 180,
  pesoKgActual: 80,
  sexo: 'Hombre',
  fechaNacimiento: '1995-01-01',
  objetivo: 'Mantenimiento',
  preferenciaProteina: 'normal',
};
const BOTON = 'Usar 2310 kcal como meta';

const montar = (props = {}) =>
  render(
    <TarjetaRevisionSemanal
      comidas={COMIDAS}
      perfil={PERFIL}
      metaActiva={{ calorias: 2100 }}
      fechaHoy={HOY}
      onMetaGuardada={jest.fn()}
      {...props}
    />
  );

beforeEach(() => {
  jest.clearAllMocks();
  storage.cargarCambiosFisicos.mockResolvedValue(PESOS);
  storage.guardarMetaNutricion.mockImplementation(async (m) => m);
});

it('con datos muestra el gasto, el detalle y el botón; pulsar guarda la meta manual', async () => {
  const onMetaGuardada = jest.fn();
  await montar({ onMetaGuardada });
  expect(await screen.findByText('Tu gasto real estimado: 2310 kcal al día')).toBeTruthy();
  expect(screen.getByText('En 20 días comiste 2000 kcal de media y tu peso bajó 0,8 kg.')).toBeTruthy();
  expect(screen.getByText(/Pasará a ser tu meta propia/)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: BOTON }));
  expect(storage.guardarMetaNutricion).toHaveBeenCalledWith(
    expect.objectContaining({ modo: 'manual', calorias: 2310, proteinas: 128, grasas: 64 })
  );
  expect(onMetaGuardada).toHaveBeenCalledWith(expect.objectContaining({ calorias: 2310 }));
});

it('doble toque guarda una sola vez', async () => {
  let resolver;
  storage.guardarMetaNutricion.mockImplementation(() => new Promise((r) => (resolver = r)));
  await montar();
  const boton = await screen.findByRole('button', { name: BOTON });
  await fireEvent.press(boton);
  await fireEvent.press(boton);
  await act(async () => resolver({ modo: 'manual', calorias: 2310 }));
  expect(storage.guardarMetaNutricion).toHaveBeenCalledTimes(1);
});

it('si falla al guardar, avisa y no llama al padre', async () => {
  storage.guardarMetaNutricion.mockRejectedValue(new Error('x'));
  const onMetaGuardada = jest.fn();
  await montar({ onMetaGuardada });
  await fireEvent.press(await screen.findByRole('button', { name: BOTON }));
  expect(mostrarAlerta).toHaveBeenCalledWith('No se pudo guardar la meta', expect.any(String));
  expect(onMetaGuardada).not.toHaveBeenCalled();
});

it('meta ya cercana: sin botón y con el aviso', async () => {
  await montar({ metaActiva: { calorias: 2300 } });
  expect(await screen.findByText('Tu meta ya encaja con tu gasto real.')).toBeTruthy();
  expect(screen.queryByRole('button', { name: /como meta/ })).toBeNull();
});

it('sin perfil completo: solo el gasto, sin botón ni aviso', async () => {
  await montar({ perfil: { ...PERFIL, onboardingCompletado: false } });
  expect(await screen.findByText('Tu gasto real estimado: 2310 kcal al día')).toBeTruthy();
  expect(screen.queryByRole('button', { name: /como meta/ })).toBeNull();
  expect(screen.queryByText('Tu meta ya encaja con tu gasto real.')).toBeNull();
});

it('sin datos: dice lo que falta', async () => {
  storage.cargarCambiosFisicos.mockResolvedValue([]);
  await montar();
  expect(await screen.findByText(/registra tu peso al menos 4 veces/)).toBeTruthy();
  expect(screen.getByText('Funciona mejor si registras todo lo que comes.')).toBeTruthy();
});
