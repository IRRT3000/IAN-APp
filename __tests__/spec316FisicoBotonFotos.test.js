/**
 * Spec 316: Físico, botón claro para añadir fotos. Sin fotos, botón secundario «Añadir tu primera foto» con su
 * ayuda (CA-1); con fotos, la casilla «Nuevas» sin borde discontinuo y con cámara (CA-2); ninguno es primario
 * (CA-3); misma accesibilidad que la Spec 290 CA-6 (CA-4) y lista de cajas al día (CA-5).
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import CambioFisicoView from '../src/components/CambioFisicoView';
import { styles } from '../src/components/cambioFisico/estilos';
import { TOKENS } from '../src/theme/tokens';
import * as alertUtils from '../src/utils/alertUtils';
import { obtenerFechaLocal } from '../src/utils/dateUtilsLocal';
import permitidas from './fixtures/cajasPermitidas.json';

const PERFIL = {
  nombre: 'Prueba',
  sexo: 'Hombre',
  fechaNacimiento: '1996-05-10',
  alturaCm: 178,
  pesoKgBase: 80,
  fechaInicioEntreno: '2024-02-01',
  objetivo: 'Recomposición',
  onboardingCompletado: true,
};
const HOY = obtenerFechaLocal();
const chequeo = (id) => ({
  id,
  fecha: HOY,
  hora12h: '08:00',
  momentoDia: 'En ayunas',
  pesoKg: 80,
  urisFotos: [`file:///${id}-a.jpg`],
  cantidadFotos: 1,
  resumenSimple: `Resumen ${id}.`,
  veredicto: 7,
  puntosClave: [],
  comparacionAnterior: null,
});
// Nombres de los iconos Feather bajo un nodo: en el test se pintan como <Text> con el glifo de la fuente.
const GLIFOS = Object.fromEntries(Object.entries(Feather.glyphMap).map(([nombre, codigo]) => [String.fromCodePoint(codigo), nombre]));
const nombresIconos = (raiz) => {
  const nombres = [];
  const recorrer = (n) => {
    (n.children ?? []).forEach((h) => {
      if (typeof h === 'string' && n.type === 'Text' && GLIFOS[h]) nombres.push(GLIFOS[h]);
      else if (typeof h === 'object' && h) recorrer(h);
    });
  };
  recorrer(raiz);
  return nombres;
};

const montarVista = async (registros) => {
  await render(
    <CambioFisicoView
      cambiosExternos={registros}
      perfilExterno={PERFIL}
      perfilUsuario={PERFIL}
      onCambioFisicoActualizado={jest.fn()}
      onPerfilActualizado={jest.fn()}
    />
  );
  await act(async () => {});
};

beforeEach(async () => {
  await AsyncStorage.clear();
});
afterEach(() => jest.restoreAllMocks());

describe('CA-1 y CA-4: sin fotos, botón «Añadir tu primera foto»', () => {
  test('muestra el texto, la ayuda y el icono cámara, sin la tira vacía ni la casilla', async () => {
    await montarVista([]);
    expect(screen.getByText('Añadir tu primera foto')).toBeTruthy();
    expect(screen.getByText('Compárala con la de cada mes')).toBeTruthy();
    expect(screen.queryByText('Nuevas')).toBeNull();
    expect(nombresIconos(screen.getByRole('button', { name: 'Nuevas fotos de progreso' }))).toEqual(['camera']);
  });

  test('rol button con la etiqueta «Nuevas fotos de progreso» y la misma acción (Cámara o Galería)', async () => {
    const alerta = jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
    await montarVista([]);
    const boton = screen.getByRole('button', { name: 'Nuevas fotos de progreso' });
    expect(boton).not.toBeDisabled();
    await fireEvent.press(boton);
    expect(alerta).toHaveBeenCalledWith('Nuevas fotos', '', expect.any(Array));
    expect(alerta.mock.calls[0][2].map((b) => b.text)).toEqual(['Cámara', 'Galería', 'Cancelar']);
  });

  test('el estilo de ayuda usa caption y texto secundario', () => {
    const ayuda = StyleSheet.flatten(styles.textoAyudaFotos);
    expect(ayuda.color).toBe(TOKENS.colors.textSecondary);
    expect(ayuda.fontSize).toBe(TOKENS.typography.caption.fontSize);
    expect(ayuda.marginTop).toBe(TOKENS.spacing.xs);
  });
});

describe('CA-2 y CA-4: con fotos, la casilla «Nuevas»', () => {
  test('se mantiene la tira con «Nuevas», icono cámara y sin botón «Añadir tu primera foto»', async () => {
    await montarVista([chequeo('a')]);
    expect(screen.getByText('Nuevas')).toBeTruthy();
    expect(screen.queryByText('Añadir tu primera foto')).toBeNull();
    expect(screen.getByRole('button', { name: 'Nuevas fotos de progreso' })).toBeTruthy();
    expect(screen.getAllByLabelText(/^Fotos del /)).toHaveLength(1);
    expect(nombresIconos(screen.getByRole('button', { name: 'Nuevas fotos de progreso' }))).toEqual(['camera']);
  });

  test('fondo surfaceInteractive, sin borde y con área táctil de 44 pt o más', () => {
    const casilla = StyleSheet.flatten(styles.casillaNuevas);
    expect(casilla.backgroundColor).toBe(TOKENS.colors.surfaceInteractive);
    expect(casilla.borderStyle).toBeUndefined();
    expect(casilla.borderWidth).toBeUndefined();
    expect(casilla.borderColor).toBeUndefined();
    expect(casilla.width).toBeGreaterThanOrEqual(TOKENS.touchTarget.minSize);
    expect(casilla.height).toBeGreaterThanOrEqual(TOKENS.touchTarget.minSize);
  });
});

describe('CA-3: ninguno es primario', () => {
  test('el código usa la variante secundaria y la casilla no lleva el acento', () => {
    const fuente = fs.readFileSync(path.resolve('src', 'components', 'cambioFisico', 'renderCabeceraLista.js'), 'utf8');
    const bloque = fuente.slice(fuente.indexOf('texto="Añadir tu primera foto"') - 200, fuente.indexOf('texto="Añadir tu primera foto"'));
    expect(bloque).toMatch(/variante="secundario"/);
    expect(StyleSheet.flatten(styles.casillaNuevas).backgroundColor).not.toBe(TOKENS.colors.accent);
  });
});

describe('CA-5: lista de cajas permitidas', () => {
  test('casillaNuevas ya no es discontinuo y figura como control', () => {
    const clave = 'src/components/cambioFisico/estilosParte3.js:casillaNuevas';
    expect(permitidas.discontinuos[clave]).toBeUndefined();
    expect(permitidas.cajas[clave]).toMatch(/^control/);
  });
});
