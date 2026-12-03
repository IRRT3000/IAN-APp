/**
 * Spec 054: pulido visual.
 * CA-1 (sin estado vacío mientras no hay datos), CA-2 (acciones de Nutrición con la clave sin
 * conocer) y CA-4 (botones +/– del onboarding de al menos 44 dp de ancho).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen } from '@testing-library/react-native';
import EntrenamientosView from '../src/components/EntrenamientosView';
import NutricionView from '../src/components/NutricionView';
import { abrirHojaAnotar } from '../test-utils/anotarComida';
import { crearRenderPasoNacimiento } from '../src/components/onboarding/renderPasoNacimiento';
import { styles as estilosOnboarding } from '../src/components/onboarding/estilos';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as sonidos from '../src/services/sonidos';
import { STORAGE_KEY_META_NUTRICION } from '../src/services/storage';
import { TOKENS } from '../src/theme/tokens';

const PERFIL = { sexo: 'Hombre', pesoKgActual: 80, alturaCm: 180, fechaNacimiento: '1996-01-01', objetivo: 'Mantenimiento' };
const VACIO_ENTRENOS = 'Aún no hay ejercicios hoy.';
const VACIO_COMIDAS = /^Aún no hay comidas hoy\./;

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
  await AsyncStorage.setItem(
    STORAGE_KEY_META_NUTRICION,
    JSON.stringify({ modo: 'manual', calorias: 2000, proteinas: 150, carbohidratos: 200, grasas: 60 })
  );
});
afterEach(() => jest.restoreAllMocks());

describe('CA-1: sin estado vacío mientras no han cargado los datos', () => {
  it('Entrenos: con cargado=false no pinta el vacío; con true, sí', async () => {
    const { rerender } = await render(<EntrenamientosView entrenamientos={[]} diasConActividad={[]} cargado={false} />);
    await act(async () => {});
    expect(screen.queryByText(VACIO_ENTRENOS)).toBeNull();

    await rerender(<EntrenamientosView entrenamientos={[]} diasConActividad={[]} cargado />);
    await act(async () => {});
    expect(screen.getByText(VACIO_ENTRENOS)).toBeTruthy();
  });

  it('Nutrición: con cargado=false no pinta el vacío; con true, sí', async () => {
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue('clave-ficticia-de-prueba');
    const { rerender } = await render(<NutricionView comidasExternas={[]} perfilUsuario={PERFIL} cargado={false} />);
    await act(async () => {});
    expect(screen.queryByText(VACIO_COMIDAS)).toBeNull();

    await rerender(<NutricionView comidasExternas={[]} perfilUsuario={PERFIL} cargado />);
    await act(async () => {});
    expect(screen.getByText(VACIO_COMIDAS)).toBeTruthy();
  });
});

describe('CA-2: Nutrición con la clave aún sin conocer', () => {
  // Spec 293 (CA-7): Foto y Galería viven en la hoja «Anotar comida»; sin saber aún si hay clave, la hoja solo ofrece
  // «Añadir comida a mano» (ya no hay botones en la pantalla ni hueco reservado para ellos).
  it('la hoja no pinta Foto ni Galería; «Añadir comida a mano» sí, y aparecen al conocer la clave', async () => {
    let resolverClave;
    jest
      .spyOn(apiKeyStorage, 'cargarApiKeyGemini')
      .mockImplementation(() => new Promise((resolve) => (resolverClave = resolve)));
    await render(<NutricionView comidasExternas={[]} perfilUsuario={PERFIL} />);
    await act(async () => {});
    await abrirHojaAnotar();

    expect(screen.queryByRole('button', { name: 'Foto de la comida: escanear con la cámara' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Galería: elegir foto de comida' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Manual: registrar comida a mano, sin foto' })).toBeTruthy();
    expect(screen.getByText('Añadir comida a mano')).toBeTruthy();

    await act(async () => {
      resolverClave('clave-ficticia-de-prueba');
    });
    expect(screen.getByRole('button', { name: 'Foto de la comida: escanear con la cámara' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Galería: elegir foto de comida' })).toBeTruthy();
  });
});

describe('CA-4: botones +/– de la fecha del onboarding', () => {
  it('miden al menos 44 dp de ancho y la columna no los encoge', async () => {
    const ctx = {
      ajustarAnioNacimiento: jest.fn(),
      ajustarDiaNacimiento: jest.fn(),
      ajustarMesNacimiento: jest.fn(),
      anioNac: 1996,
      bloque1AnimStyle: {},
      bloque2AnimStyle: {},
      diaSeguro: 1,
      diaNac: 1, // Spec 095: el día se teclea (valor crudo)
      edadBadgeAnimStyle: {},
      edadCalculada: 30,
      fechaNacimientoYYYYMMDD: '1996-01-01',
      mesNac: 1,
    };
    const renderPaso = crearRenderPasoNacimiento(ctx);
    await render(renderPaso());

    const minimo = TOKENS.touchTarget.minSize;
    expect(minimo).toBeGreaterThanOrEqual(44);
    ['Aumentar día', 'Disminuir día', 'Aumentar mes', 'Disminuir mes'].forEach((etiqueta) => {
      const boton = screen.getByRole('button', { name: etiqueta });
      const interior = StyleSheet.flatten(boton.children[0].props.style);
      expect(interior.minWidth).toBeGreaterThanOrEqual(minimo);
      expect(interior.minHeight).toBeGreaterThanOrEqual(minimo);
    });
    // La causa del ancho estrecho era la columna: con 'center' el Pressable se encogía al icono.
    expect(StyleSheet.flatten(estilosOnboarding.dateSpinnerColumn).alignItems).toBe('stretch');
  });
});
