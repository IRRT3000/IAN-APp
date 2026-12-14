/**
 * Spec 311: Android, última milla (CA-1 a CA-5).
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { FlatList, Keyboard, Platform, StyleSheet } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import AnillosDelDia from '../src/components/inicio/AnillosDelDia';
import BarraNavegacionInferior from '../src/components/BarraNavegacionInferior';
import CambioFisicoView from '../src/components/CambioFisicoView';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as alertUtils from '../src/utils/alertUtils';
import { TOKENS } from '../src/theme/tokens';

jest.mock('../src/utils/useFechaHoy', () => {
  const real = jest.requireActual('../src/utils/useFechaHoy');
  const { obtenerFechaLocal } = jest.requireActual('../src/utils/dateUtilsLocal');
  return { ...real, useFechaHoy: () => obtenerFechaLocal() };
});

const leer = (relativo) => fs.readFileSync(path.resolve(relativo), 'utf8');
const plano = (estilo) => StyleSheet.flatten(estilo) || {};

describe('CA-1: cifra y meta del anillo en un solo Text', () => {
  const anillos = [
    { clave: 'calorias', etiqueta: 'Calorías', icono: 'pie-chart', valor: 0, meta: 2030, cifra: '0', metaTexto: '/ 2030', etiquetaAccesible: 'Calorías' },
  ];

  test('la meta es un Text anidado dentro del Text de la cifra, precedida de un espacio', async () => {
    await render(<AnillosDelDia anillos={anillos} />);
    const meta = screen.getByText('/ 2030');
    expect(meta.props.children).toEqual([' ', '/ 2030']);
    expect(meta.parent.type).toBe('Text');
    expect(plano(meta.parent.props.style).textAlign).toBe('center');
    expect(screen.getByRole('button', { name: 'Calorías' })).toBeTruthy();
    expect(leer('src/components/inicio/AnillosDelDia.jsx')).not.toMatch(/filaCifra/);
  });
});

describe('CA-2: borde del nombre del plato en un View', () => {
  test('el View con borde envuelve al TextInput, que no lleva borde', () => {
    const codigo = leer('src/components/ModalComidaManual.jsx');
    expect(codigo).toMatch(/<View style=\{\[styles\.inputSimple, propios\.campoNombre, propios\.marcoNombre\]\}>\s*<TextInput\s+accessibilityLabel="Nombre del plato, obligatorio"\s+style=\{propios\.textoNombre\}/);
    expect(codigo).toMatch(/marcoNombre: \{ justifyContent: 'center', paddingHorizontal: 0 \}/);
    expect(codigo).toMatch(/textoNombre: \{[^}]*paddingHorizontal: TOKENS\.spacing\.sm \+ 4,[^}]*\}/);
    expect(codigo).not.toMatch(/textoNombre: \{[^}]*border/);
  });
});

describe('CA-3: la barra de pestañas no sube sobre el teclado en Android', () => {
  const original = Platform.OS;
  let oyentes;
  let quitados;
  beforeEach(() => {
    oyentes = {};
    quitados = 0;
    jest.spyOn(Keyboard, 'addListener').mockImplementation((evento, fn) => {
      oyentes[evento] = fn;
      return { remove: () => { quitados += 1; } };
    });
  });
  afterEach(() => {
    Platform.OS = original;
    Keyboard.addListener.mockRestore();
  });

  test('en Android se oculta con el teclado abierto y vuelve al cerrarlo; limpia los oyentes', async () => {
    Platform.OS = 'android';
    const { unmount } = await render(<BarraNavegacionInferior vistaActiva="bienvenida" onCambiarVista={jest.fn()} />);
    expect(screen.getByText('Inicio')).toBeTruthy();
    await act(async () => oyentes.keyboardDidShow());
    expect(screen.queryByText('Inicio')).toBeNull();
    await act(async () => oyentes.keyboardDidHide());
    expect(screen.getByText('Inicio')).toBeTruthy();
    await unmount();
    expect(quitados).toBe(2);
  });

  test('en iOS no escucha al teclado', async () => {
    Platform.OS = 'ios';
    await render(<BarraNavegacionInferior vistaActiva="bienvenida" onCambiarVista={jest.fn()} />);
    expect(Keyboard.addListener).not.toHaveBeenCalled();
    expect(screen.getByText('Inicio')).toBeTruthy();
  });
});

describe('CA-4: la lista de Físico baja hasta la bandeja de fotos', () => {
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
  const avanzar = async () => {
    await act(async () => {
      await jest.runOnlyPendingTimersAsync();
    });
  };
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 10, 23, 10, 0, 0), doNotFake: ['nextTick', 'queueMicrotask'] });
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue('clave-de-prueba');
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  test('al elegir la primera foto desplaza a la posición medida (sección + bandeja − margen), una sola vez', async () => {
    const desplazar = jest.spyOn(FlatList.prototype, 'scrollToOffset').mockImplementation(() => {});
    ImagePicker.launchImageLibraryAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file:///cache/nueva.jpg', base64: 'QUJD', width: 100, height: 100 }],
    });
    const { unmount } = await render(
      <CambioFisicoView cambiosExternos={[]} entrenamientosHoy={[]} comidasHoy={[]} perfilExterno={PERFIL} perfilUsuario={PERFIL} />
    );
    await avanzar();
    fireEvent(screen.getByText('Fotos'), 'layout', { nativeEvent: { layout: { x: 0, y: 300, width: 360, height: 200 } } });
    const alerta = jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
    await fireEvent.press(screen.getByRole('button', { name: 'Nuevas fotos de progreso' }));
    await act(async () => alerta.mock.calls[0][2].find((b) => b.text === 'Galería').onPress());
    await avanzar();
    const contador = screen.getByText(/1\/10 fotos/);
    fireEvent(contador, 'layout', { nativeEvent: { layout: { x: 0, y: 150, width: 360, height: 220 } } });
    await avanzar();
    const margen = TOKENS.touchTarget.barHeight + TOKENS.spacing.md;
    expect(desplazar).toHaveBeenCalledTimes(1);
    expect(desplazar).toHaveBeenCalledWith({ offset: 300 + 150 - margen, animated: true });
    // Un cambio de tamaño de la bandeja ya montada no vuelve a desplazar.
    fireEvent(contador, 'layout', { nativeEvent: { layout: { x: 0, y: 150, width: 360, height: 300 } } });
    await avanzar();
    expect(desplazar).toHaveBeenCalledTimes(1);
    unmount();
  });
});

describe('CA-5: detalles', () => {
  test('(a) el botón de la báscula dice «Analizar con IA»; y su nombre accesible empieza por ese texto (WCAG 2.5.3)', () => {
    const codigo = leer('src/components/cambioFisico/renderModalBascula.js');
    expect(codigo).toMatch(/texto="Analizar con IA"\s+etiquetaAccesible="Analizar con IA"/);
    expect(codigo).toMatch(/accessibilityLabel="Analizar con IA"/);
    expect(codigo).not.toMatch(/>\s*Analizar con Gemini\s*</);
    expect(codigo).not.toMatch(/Analizar con Gemini"/);
  });

  test('(b) la maqueta de Entrenos alinea las métricas arriba y pone la etiqueta antes del valor', () => {
    const entrenos = leer('src/components/EntrenamientosView.jsx');
    expect(entrenos).toMatch(/style=\{\[styles\.filaMetricas, styles\.filaMetricasArriba\]\}/);
    expect(entrenos).toMatch(/filaMetricasArriba: \{ alignItems: 'flex-start' \}/);
    expect(entrenos).toMatch(/numberOfLines=\{lineasEtiqueta\}[^>]*>\s*\{etiqueta\}\s*<\/Text>\s*<View style=\{styles\.filaValorMetrica\}/);
  });
});
