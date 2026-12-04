/**
 * Spec 319: color de dato en las barras de macros (CA-1 a CA-4).
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { render, screen, within } from '@testing-library/react-native';
import NutricionView from '../src/components/NutricionView';
import * as sonidos from '../src/services/sonidos';
import { STORAGE_KEY_COMIDAS, STORAGE_KEY_META_NUTRICION, obtenerFechaLocal } from '../src/services/storage';
import { TOKENS, aplicarTema } from '../src/theme/tokens';

const C = TOKENS.colors;
const OCULTOS = { includeHiddenElements: true };
const PERFIL = {
  sexo: 'Hombre',
  pesoKgActual: 80,
  alturaCm: 180,
  fechaNacimiento: '1996-01-01',
  objetivo: 'Mantenimiento',
  onboardingCompletado: true,
};
const META = { modo: 'manual', calorias: 2810, proteinas: 159, carbohidratos: 368, grasas: 78 };
const plano = (estilo) => StyleSheet.flatten(estilo) || {};
const leer = (ruta) => fs.readFileSync(path.join(process.cwd(), ruta), 'utf8');
const relleno = (barra) => plano(barra.children[0].props.style).backgroundColor;

const sembrar = async ({ calorias = 1866, proteinas = 110, carbohidratos = 128, grasas = 95 } = {}) => {
  await AsyncStorage.setItem(STORAGE_KEY_META_NUTRICION, JSON.stringify(META));
  await AsyncStorage.setItem(
    STORAGE_KEY_COMIDAS,
    JSON.stringify([
      { id: 'c1', fecha: obtenerFechaLocal(), tipo: 'Comida', nombre: 'Pollo', calorias, proteinas, carbohidratos, grasas, uriFoto: '' },
    ])
  );
};

const columnasMacros = async () => {
  const linea = await screen.findByTestId('linea-macros');
  return linea.children.filter((h) => typeof h !== 'string');
};
const barraDe = (col) => within(col).getByRole('progressbar', OCULTOS);
const barraKcal = () =>
  screen.getAllByRole('progressbar', OCULTOS).find((b) => /^Calorías:/.test(b.props.accessibilityLabel || ''));

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe('CA-1: cada macro en curso usa su tono de dato', () => {
  test('proteína, carbos y grasa', async () => {
    await sembrar({ grasas: 40 });
    await render(<NutricionView perfilUsuario={PERFIL} />);
    const columnas = await columnasMacros();
    expect(columnas.map((c) => relleno(barraDe(c)))).toEqual([C.dato.proteina, C.dato.carbohidratos, C.dato.grasa]);
    columnas.forEach((c) => expect(within(c).queryByTestId(/^check-/, OCULTOS)).toBeNull());
  });
});

describe('CA-2: al cumplir, salvia y check junto a la cifra', () => {
  test('proteína y carbos cumplidos; grasa en curso sin check', async () => {
    await sembrar({ proteinas: 170, carbohidratos: 368, grasas: 40 });
    await render(<NutricionView perfilUsuario={PERFIL} />);
    const [prot, carbs, grasa] = await columnasMacros();
    expect(relleno(barraDe(prot))).toBe(C.accent);
    expect(relleno(barraDe(carbs))).toBe(C.accent);
    expect(relleno(barraDe(grasa))).toBe(C.dato.grasa);
    const check = within(prot).getByTestId('check-proteinas', OCULTOS);
    expect(check.props.color ?? plano(check.props.style).color).toBe(C.accent);
    expect(within(carbs).getByTestId('check-carbohidratos', OCULTOS)).toBeTruthy();
    expect(within(grasa).queryByTestId('check-grasas', OCULTOS)).toBeNull();
    // La cifra sigue legible junto al check.
    expect(within(prot).getByText('170/159', OCULTOS)).toBeTruthy();
    // Oculto al lector: la columna entera va oculta y la etiqueta del grupo lleva el dato.
    expect(prot.props.importantForAccessibility).toBe('no-hide-descendants');
    expect(prot.props['aria-hidden']).toBe(true);
  });
});

describe('CA-3: pasarse sigue neutro', () => {
  test('grasa 95/78: barra llena en su tono, «+17 g» en textSecondary, sin salvia ni peligro', async () => {
    await sembrar();
    await render(<NutricionView perfilUsuario={PERFIL} />);
    const columnas = await columnasMacros();
    const grasa = columnas[2];
    const barra = barraDe(grasa);
    expect(relleno(barra)).toBe(C.dato.grasa);
    expect(barra.props['aria-valuenow']).toBe(78);
    expect(within(grasa).queryByTestId('check-grasas', OCULTOS)).toBeNull();
    const exceso = within(grasa).getByText('+17 g', OCULTOS);
    expect(plano(exceso.props.style).color).toBeUndefined();
    const contenedor = exceso.parent;
    const colores = [plano(exceso.props.style).color, plano(contenedor.props.style).color].filter(Boolean);
    expect(colores).toContain(C.textSecondary);
    expect(colores).not.toContain(C.danger);
    expect(colores).not.toContain(C.accent);
  });
});

describe('CA-4: calorías, agua e Inicio sin cambios', () => {
  test('calorías en blanco cálido en curso y salvia al cumplir', async () => {
    await sembrar();
    const vista = await render(<NutricionView perfilUsuario={PERFIL} />);
    await columnasMacros();
    expect(relleno(barraKcal())).toBe(C.accentWhite);
    await vista.unmount();
    await AsyncStorage.clear();
    await sembrar({ calorias: 2810 });
    await render(<NutricionView perfilUsuario={PERFIL} />);
    await columnasMacros();
    expect(relleno(barraKcal())).toBe(C.accent);
  });

  test('agua y anillos de Inicio no usan tonos de dato', () => {
    expect(leer('src/components/nutricion/TarjetaAgua.jsx')).not.toMatch(/dato/);
    expect(leer('src/components/base/AnilloProgreso.jsx')).not.toMatch(/dato\./);
  });
});

describe('CA-1 con tema claro', () => {
  test('los tonos salen de TOKENS.colors en render', async () => {
    const oscuros = [C.dato.proteina, C.dato.carbohidratos, C.dato.grasa];
    aplicarTema('claro');
    const claros = [C.dato.proteina, C.dato.carbohidratos, C.dato.grasa];
    expect(claros).not.toEqual(oscuros);
    await sembrar({ grasas: 40 });
    await render(<NutricionView perfilUsuario={PERFIL} />);
    const columnas = await columnasMacros();
    expect(columnas.map((c) => relleno(barraDe(c)))).toEqual(claros);
  });
});
