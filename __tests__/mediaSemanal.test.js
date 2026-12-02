/**
 * Spec 061, CA-2: línea «Media de esta semana» en la tarjeta de calorías de Nutrición.
 * Hoy se fija en el miércoles 2026-11-25: la tira (últimos 7 días, del 19 al 25) incluye
 * días de la semana anterior (del lunes 16 al domingo 22).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen } from '@testing-library/react-native';
import NutricionView from '../src/components/NutricionView';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as sonidos from '../src/services/sonidos';
import { STORAGE_KEY_COMIDAS, STORAGE_KEY_META_NUTRICION } from '../src/services/storage';
import { pulsarDiaEnTira } from '../test-utils/tiraSemana';

const PERFIL = { sexo: 'Hombre', pesoKgActual: 80, alturaCm: 180, fechaNacimiento: '1996-01-01', objetivo: 'Mantenimiento' };
const comida = (id, fecha, calorias, proteinas) => ({
  id,
  fecha,
  tipo: 'Comida',
  nombre: `Plato ${id}`,
  calorias,
  proteinas,
  carbohidratos: 0,
  grasas: 0,
  uriFoto: '',
});

const sembrar = (comidas) => AsyncStorage.setItem(STORAGE_KEY_COMIDAS, JSON.stringify(comidas));
const montar = async () => {
  await render(<NutricionView perfilUsuario={PERFIL} />);
  await act(async () => {});
};
const elegirDia = async (fecha) => {
  // Spec 141: la tira va de lunes a domingo; un día de la semana anterior se alcanza con «Semana anterior».
  await pulsarDiaEnTira(fecha);
  await act(async () => {});
};

beforeEach(async () => {
  // Solo se finge la fecha; los temporizadores siguen siendo reales.
  jest.useFakeTimers({
    doNotFake: [
      'nextTick',
      'setImmediate',
      'clearImmediate',
      'setTimeout',
      'clearTimeout',
      'setInterval',
      'clearInterval',
      'queueMicrotask',
      'requestAnimationFrame',
      'cancelAnimationFrame',
      'requestIdleCallback',
      'cancelIdleCallback',
      'hrtime',
      'performance',
    ],
  });
  jest.setSystemTime(new Date(2026, 10, 25, 12, 0, 0));
  await AsyncStorage.clear();
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
  jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(null);
  await AsyncStorage.setItem(
    STORAGE_KEY_META_NUTRICION,
    JSON.stringify({ modo: 'manual', calorias: 2000, proteinas: 150, carbohidratos: 200, grasas: 60 })
  );
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('CA-2: media semanal en Nutrición', () => {
  it('con comidas en 2 días de esta semana muestra la media correcta', async () => {
    await sembrar([
      comida('a', '2026-11-23', 1800, 120),
      comida('b', '2026-11-24', 2100, 100),
      comida('c', '2026-11-24', 300, 20),
      comida('d', '2026-11-25', 300, 20), // Spec 258: hoy va a medias y no cuenta
      comida('x', '2026-11-22', 9000, 900), // domingo de la semana anterior: no cuenta
    ]);
    await montar();
    expect(
      screen.getByText('Media de esta semana: 2100 kcal y 120 g de proteína (2 días completos)')
    ).toBeTruthy();
  });

  it('con 1 día registrado no aparece', async () => {
    await sembrar([comida('a', '2026-11-25', 1800, 120), comida('x', '2026-11-20', 2000, 100)]);
    await montar();
    expect(screen.queryByText(/^Media de (esta|esa) semana/)).toBeNull();
  });

  it('en un día de la semana anterior dice «Media de esa semana» y usa la suya', async () => {
    await sembrar([
      comida('a', '2026-11-19', 1500, 90),
      comida('b', '2026-11-16', 2500, 130),
      comida('c', '2026-11-24', 9000, 900),
      comida('d', '2026-11-25', 9000, 900),
    ]);
    await montar();
    await elegirDia('2026-11-20');
    expect(
      screen.getByText('Media de esa semana: 2000 kcal y 110 g de proteína (2 días completos)')
    ).toBeTruthy();
    expect(screen.queryByText(/^Media de esta semana/)).toBeNull();
  });
});
