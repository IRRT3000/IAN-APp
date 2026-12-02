/**
 * Spec 252: modo claro opcional.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { reloadAppAsync } from 'expo';
import { PALETA_CLARA, TOKENS } from '../src/theme/tokens';
import { leerPreferenciaTema, resolverTema } from '../src/services/preferenciaTema';
import { CLAVE_PREFERENCIAS } from '../src/services/sonidos';
import SeccionPantalla from '../src/components/configuracion/SeccionPantalla';

jest.mock('expo', () => ({ ...jest.requireActual('expo'), reloadAppAsync: jest.fn(() => Promise.resolve()) }));

const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contraste = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => m - n);
  return (y + 0.05) / (x + 0.05);
};
const claves = (o, pre = '') =>
  Object.keys(o).flatMap((k) => (typeof o[k] === 'object' ? claves(o[k], `${pre}${k}.`) : [`${pre}${k}`])).sort();

describe('CA-1: paleta clara', () => {
  test('mismas claves que la oscura', () => {
    expect(claves(PALETA_CLARA)).toEqual(claves(TOKENS.colors));
  });
  test('textos ≥ 4,5:1 y borderControl ≥ 3:1 sobre los fondos', () => {
    const fondos = ['canvas', 'surface', 'surfaceElevated'].map((k) => PALETA_CLARA[k]);
    fondos.forEach((f) => {
      ['textPrimary', 'textSecondary', 'textMuted', 'accent', 'danger'].forEach((t) =>
        expect(contraste(PALETA_CLARA[t], f)).toBeGreaterThanOrEqual(4.5)
      );
      expect(contraste(PALETA_CLARA.borderControl, f)).toBeGreaterThanOrEqual(3);
    });
    expect(contraste(PALETA_CLARA.onAccent, PALETA_CLARA.accent)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(PALETA_CLARA.textInverse, PALETA_CLARA.accentWhite)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('CA-2 y CA-3: resolverTema', () => {
  test('sin preferencia sigue al sistema; oscuro si no se sabe', () => {
    expect(resolverTema('sistema', 'light')).toBe('claro');
    expect(resolverTema('sistema', 'dark')).toBe('oscuro');
    expect(resolverTema(undefined, null)).toBe('oscuro');
    expect(resolverTema('basura', 'light')).toBe('claro');
  });
  test('la elección gana al sistema', () => {
    expect(resolverTema('oscuro', 'light')).toBe('oscuro');
    expect(resolverTema('claro', 'dark')).toBe('claro');
  });
});

test('CA-4: aplicarTema cambia colors (mismo objeto) y los alias de typography', () => {
  jest.isolateModules(() => {
    const t = require('../src/theme/tokens');
    const colores = t.TOKENS.colors;
    expect(t.temaActivo()).toBe('oscuro');
    t.aplicarTema('claro');
    expect(t.TOKENS.colors).toBe(colores);
    expect(colores.canvas).toBe(t.PALETA_CLARA.canvas);
    expect(colores.heatmap.level4.bg).toBe(t.PALETA_CLARA.heatmap.level4.bg);
    expect(t.TOKENS.typography.hero.color).toBe(t.PALETA_CLARA.textPrimary);
    expect(t.TOKENS.typography.subtitle.color).toBe(t.PALETA_CLARA.textSecondary);
    expect(t.temaActivo()).toBe('claro');
  });
  expect(TOKENS.colors.canvas).toBe('#000000');
});

test('CA-5: «Tema» guarda la elección conservando el resto y reabre la app', async () => {
  await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ hapticos: false }));
  await render(<SeccionPantalla />);
  await act(async () => {});
  expect(screen.getByLabelText('Tema')).toBeTruthy();
  ['Como el sistema', 'Oscuro', 'Claro'].forEach((t) => expect(screen.getByText(t)).toBeTruthy());
  await act(async () => {
    await fireEvent.press(screen.getByText('Claro'));
  });
  expect(await leerPreferenciaTema()).toBe('claro');
  expect(JSON.parse(await AsyncStorage.getItem(CLAVE_PREFERENCIAS)).hapticos).toBe(false);
  expect(reloadAppAsync).toHaveBeenCalledTimes(1);
});
