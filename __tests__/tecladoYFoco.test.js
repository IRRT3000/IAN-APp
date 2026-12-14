/**
 * Spec 105c: teclado, foco a la vista y objetivos táctiles (CA-c1 a CA-c4).
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import EncabezadoSeccion from '../src/components/base/EncabezadoSeccion';
import InterruptorFila from '../src/components/base/InterruptorFila';
import Chip from '../src/components/base/Chip';
import TarjetaMotivacion from '../src/components/TarjetaMotivacion';
import MenuBienvenida from '../src/components/MenuBienvenida';
import EntrenamientosView from '../src/components/EntrenamientosView';
import NutricionView from '../src/components/NutricionView';
import CambioFisicoView from '../src/components/CambioFisicoView';
import EstudioConCrono from '../test-utils/EstudioConCrono';
import { ALTO_BARRA_REGISTRAR } from '../src/components/inicio/BotonRegistrar';
import { ALTO_BARRA_ACCION_FIJA, altoBarraPestanas, estiloScrollFocoWeb } from '../src/utils/barraPestanas';
import { resumenSemanaEntrenos } from '../src/utils/motivacionEntrenos';
import { PERFIL_USUARIO_BASE, obtenerFechaLocal } from '../src/services/storage';
import { TOKENS } from '../src/theme/tokens';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

// setupComponentes simula insets con bottom = 34.
const INSET_INFERIOR = 34;
const HOY = obtenerFechaLocal();
const OS_ORIGINAL = Platform.OS;

beforeEach(async () => {
  await AsyncStorage.clear();
});
afterEach(() => {
  Platform.OS = OS_ORIGINAL;
});

/** Todos los archivos .js/.jsx de una carpeta, recursivo. */
const archivos = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const ruta = path.join(dir, d.name);
    if (d.isDirectory()) return archivos(ruta);
    return /\.jsx?$/.test(d.name) ? [ruta] : [];
  });
const FUENTES = archivos(path.resolve('src/components')).map((ruta) => ({ ruta, texto: fs.readFileSync(ruta, 'utf8') }));

describe('CA-c1: «Ver año» y los enlaces son botones', () => {
  test('EncabezadoSeccion con acción renderiza un botón', async () => {
    const onPress = jest.fn();
    await render(<EncabezadoSeccion etiqueta="Tu año" accion={{ texto: 'Ver año', onPress }} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Ver año' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('ningún componente usa el rol link', () => {
    const conLink = FUENTES.filter(({ texto }) => /accessibilityRole(=|:\s*)["']link["']/.test(texto)).map((f) => f.ruta);
    expect(conLink).toEqual([]);
  });

  test('los dos enlaces de Configuración avisan de que se abren en el navegador', () => {
    const panel = fs.readFileSync(path.resolve('src/components/PanelConfiguracionLateral.jsx'), 'utf8');
    expect(panel).toContain('accessibilityLabel="Obtener clave gratis en Google AI Studio, se abre en el navegador"');
    expect(panel).toContain('accessibilityLabel="Ilustraciones: Exercise data by RepDB, repdb.co, se abre en el navegador"');
  });
});

describe('CA-c2: el foco por Tab no queda bajo las barras fijas (web)', () => {
  test('estiloScrollFocoWeb solo existe en la web', () => {
    Platform.OS = 'web';
    expect(estiloScrollFocoWeb(120)).toEqual({ scrollPaddingBottom: 120 });
    Platform.OS = 'android';
    expect(estiloScrollFocoWeb(120)).toBeNull();
  });

  const barra = altoBarraPestanas(INSET_INFERIOR);
  const VISTAS = [
    {
      nombre: 'Inicio',
      testID: 'scroll-inicio',
      alto: barra + ALTO_BARRA_REGISTRAR,
      elemento: () => (
        <MenuBienvenida
          fechaHoy={HOY}
          entrenamientos={[]}
          resumenAnual={{}}
          perfilUsuario={{ ...PERFIL_USUARIO_BASE, onboardingCompletado: true }}
          onIrAFitnessTracker={jest.fn()}
          onIrANutricion={jest.fn()}
          onRegistrar={jest.fn()}
        />
      ),
    },
    { nombre: 'Entrenos', testID: 'lista-entrenos', alto: barra, elemento: () => <EntrenamientosView entrenamientos={[]} /> },
    {
      nombre: 'Nutrición',
      testID: 'lista-nutricion',
      // Spec 293 (CA-7): Nutrición tiene ahora la barra fija «Anotar comida», como Físico.
      alto: barra + ALTO_BARRA_ACCION_FIJA,
      elemento: () => <NutricionView comidasExternas={[]} perfilUsuario={{ ...PERFIL_USUARIO_BASE }} />,
    },
    {
      nombre: 'Estudio',
      testID: 'lista-estudio',
      alto: barra + ALTO_BARRA_ACCION_FIJA,
      elemento: () => (
        <EstudioConCrono
          sesionesExternas={[]}
          materiasExternas={[{ id: 'm1', nombre: 'Historia', categoria: 'Escuela' }]}
          datosCargados
          onSesionesActualizadas={jest.fn()}
          onMateriasActualizadas={jest.fn()}
        />
      ),
    },
  ];

  test.each(VISTAS)('$nombre: scrollPaddingBottom en la web y nada en nativo', async ({ testID, alto, elemento }) => {
    Platform.OS = 'web';
    const { unmount } = await render(elemento());
    await act(async () => {});
    expect(StyleSheet.flatten(screen.getByTestId(testID).props.style)?.scrollPaddingBottom).toBe(alto);
    await unmount();
    Platform.OS = 'android';
    await render(elemento());
    await act(async () => {});
    expect(StyleSheet.flatten(screen.getByTestId(testID).props.style)?.scrollPaddingBottom).toBeUndefined();
  });

  test('Físico: scrollPaddingBottom en la web y nada en nativo', async () => {
    const historial = [{ id: 'p1', fecha: HOY, soloPeso: true, pesoKg: 70, urisFotos: [], cantidadFotos: 0 }];
    const paddingFoco = () => StyleSheet.flatten(screen.getByTestId('lista-fisico').props.style)?.scrollPaddingBottom;

    Platform.OS = 'web';
    const { rerender, unmount } = await render(<CambioFisicoView cambiosExternos={historial} />);
    expect(screen.getByTestId('barra-anotar-peso')).toBeTruthy();
    expect(paddingFoco()).toBe(barra + ALTO_BARRA_ACCION_FIJA);

    await rerender(<CambioFisicoView cambiosExternos={[]} />);
    expect(screen.getByTestId('guia-vacio-fisico')).toBeTruthy();
    expect(screen.queryByTestId('barra-anotar-peso')).toBeNull();
    expect(paddingFoco()).toBe(barra);

    await unmount();
    Platform.OS = 'android';
    await render(<CambioFisicoView cambiosExternos={historial} />);
    expect(paddingFoco()).toBeUndefined();
  });
});

describe('CA-c3: InterruptorFila', () => {
  const montar = async (valor = false) => {
    const onCambiar = jest.fn();
    await render(
      <InterruptorFila
        testID="fila"
        icono="volume-2"
        titulo="Sonidos de la interfaz"
        descripcion="Sonidos breves al guardar."
        valor={valor}
        onCambiar={onCambiar}
      />
    );
    return onCambiar;
  };

  test('web: un solo elemento con rol switch (el control), con su valor; la fila lo cambia una vez', async () => {
    Platform.OS = 'web';
    const onCambiar = await montar(true);
    const switches = screen.getAllByRole('switch');
    expect(switches).toHaveLength(1);
    expect(switches[0].props.value).toBe(true);
    expect(switches[0].props.accessibilityRole ?? 'switch').toBe('switch');
    // La fila no es una parada de Tab (RNW pone tabIndex 0 a todo Pressable si no se le da otro).
    expect(screen.getByTestId('fila').props.tabIndex).toBe(-1);
    await fireEvent.press(screen.getByTestId('fila'));
    expect(onCambiar).toHaveBeenCalledTimes(1);
    expect(onCambiar).toHaveBeenCalledWith(false);
  });

  test('web: el control cambia una sola vez y Enter también lo cambia', async () => {
    Platform.OS = 'web';
    const onCambiar = await montar(false);
    const control = screen.getByRole('switch');
    await fireEvent(control, 'valueChange', true);
    expect(onCambiar).toHaveBeenCalledTimes(1);
    expect(onCambiar).toHaveBeenLastCalledWith(true);
    const preventDefault = jest.fn();
    await fireEvent(control, 'keyDown', { key: 'Enter', preventDefault });
    expect(onCambiar).toHaveBeenCalledTimes(2);
    expect(preventDefault).toHaveBeenCalled();
    await fireEvent(control, 'keyDown', { key: 'a', preventDefault: jest.fn() });
    expect(onCambiar).toHaveBeenCalledTimes(2);
  });

  test('el Switch está dentro de una vista sin toques (la fila recibe el toque)', async () => {
    Platform.OS = 'web';
    await montar(false);
    let nodo = screen.getByRole('switch').parent;
    while (nodo && nodo.props?.pointerEvents === undefined) nodo = nodo.parent;
    expect(nodo?.props.pointerEvents).toBe('none');
  });

  test('nativo: la fila es el switch accesible, con el nombre del título y 44 de alto', async () => {
    Platform.OS = 'android';
    const onCambiar = await montar(true);
    const switches = screen.getAllByRole('switch');
    expect(switches).toHaveLength(1);
    expect(screen.getByRole('switch', { name: 'Sonidos de la interfaz', checked: true })).toBeTruthy();
    const fila = screen.getByTestId('fila');
    expect(StyleSheet.flatten(fila.props.style).minHeight).toBeGreaterThanOrEqual(44);
    await fireEvent.press(switches[0]);
    expect(onCambiar).toHaveBeenCalledTimes(1);
  });

  test('ningún Switch de src/components recibe accessibilityRole ni aria-checked', () => {
    const malos = FUENTES.filter(({ texto }) => /<Switch\b[^>]*?(accessibilityRole|aria-checked)/s.test(texto)).map((f) => f.ruta);
    expect(malos).toEqual([]);
  });
});

describe('CA-c4: objetivos táctiles de 44', () => {
  test('el Chip base mide al menos 44 de alto', async () => {
    await render(<Chip etiqueta="Volumen" onPress={jest.fn()} />);
    const estilo = screen.getByRole('radio', { name: 'Volumen' }).props.style;
    const plano = StyleSheet.flatten(typeof estilo === 'function' ? estilo({ pressed: false }) : estilo);
    expect(plano.minHeight).toBe(TOKENS.touchTarget.minSize);
  });

  test('«Cambiar meta» mide al menos 44 × 44', async () => {
    await render(
      <TarjetaMotivacion semana={resumenSemanaEntrenos([], HOY, 3)} meta={3} cargado cambiarMeta={jest.fn()} />
    );
    const plano = StyleSheet.flatten(screen.getByRole('button', { name: 'Cambiar meta semanal' }).props.style);
    expect(plano.minHeight).toBeGreaterThanOrEqual(44);
    expect(plano.minWidth).toBeGreaterThanOrEqual(44);
  });
});
