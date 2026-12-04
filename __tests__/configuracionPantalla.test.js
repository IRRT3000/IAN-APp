/**
 * Spec 103 en Configuración: sección «Pantalla» (CA-6), Gemini plegada (CA-7), cierre con
 * `onRequestClose` también sin animaciones (CA-11 en Jest) y «Experiencia» (CA-12).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { AccessibilityInfo } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import PanelConfiguracionLateral from '../src/components/PanelConfiguracionLateral';
import CambioFisicoView from '../src/components/CambioFisicoView';
import * as prefPantalla from '../src/services/preferenciasPantalla';
import { fijarQuitarAnimaciones, obtenerEstadoPantalla } from '../src/utils/estadoPantalla';
import { __reiniciarMovimientoParaTests } from '../src/utils/movimiento';
import { obtenerFechaLocal } from '../src/services/storage';
import { textoSistemaReduce } from '../src/components/configuracion/SeccionPantalla';

jest.mock('../src/services/apiKeyStorage', () => ({
  ...jest.requireActual('../src/services/apiKeyStorage'),
  cargarApiKeyGemini: jest.fn(() => Promise.resolve(null)),
}));
jest.mock('../src/components/SeccionRespaldo', () => () => null);
jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const encadenable = () => new Proxy({}, { get: () => () => encadenable() });
  return {
    GestureHandlerRootView: ({ children, style }) => React.createElement(require('react-native').View, { style }, children),
    GestureDetector: ({ children }) => children,
    Gesture: { Pan: encadenable, Tap: encadenable },
  };
});

const PERFIL = {
  nombre: 'Prueba',
  sexo: 'Hombre',
  fechaNacimiento: '1996-05-10',
  alturaCm: 178,
  pesoKgBase: 80,
  fechaInicioEntreno: '2024-02-01',
  objetivo: 'Mantenimiento',
  onboardingCompletado: true,
};

const simularSistema = (reduce) => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(reduce);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation(() => ({ remove: jest.fn() }));
};

const montar = async (props = {}) => {
  const vista = await render(<PanelConfiguracionLateral visible onCerrar={jest.fn()} perfilUsuario={PERFIL} {...props} />);
  await act(async () => {});
  return vista;
};

const cabeceraGemini = (expanded) => screen.getByRole('button', { name: /^Clave de Gemini\./, expanded });

beforeEach(async () => {
  await AsyncStorage.clear();
});
afterEach(() => {
  jest.restoreAllMocks();
  __reiniciarMovimientoParaTests();
});

describe('CA-6: sección «Pantalla»', () => {
  test('Spec 251: orden: Perfil y Pantalla; Sonido, Respaldo y Datos tras «Más opciones»', async () => {
    simularSistema(false);
    await montar();
    expect(screen.queryByRole('header', { name: 'Sonido' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: /^Más opciones:/ }));
    const titulos = screen
      .getAllByRole('header')
      .map((h) => h.props.children)
      .filter((t) => typeof t === 'string');
    expect(titulos.filter((t) => ['Perfil', 'Pantalla', 'Sonido', 'Respaldo', 'Datos'].includes(t))).toEqual([
      'Perfil',
      'Pantalla',
      'Sonido',
      'Respaldo',
      'Datos',
    ]);
  });

  test('chips con aria-checked; al tocarlos se guarda y el ejemplo se escala', async () => {
    simularSistema(false);
    const guardar = jest.spyOn(prefPantalla, 'guardarTamanoTexto');
    await montar();
    expect(screen.getByLabelText('Tamaño de texto').props.accessibilityRole).toBe('radiogroup');
    const chip = (n, checked) => screen.getByRole('radio', { name: n, checked });
    expect(chip('Normal', true)).toBeTruthy();
    expect(chip('Grande', false)).toBeTruthy();
    expect(chip('Más grande', false)).toBeTruthy();
    const ejemplo = () => screen.getByText('Así se verá el texto.');
    const tamanoInicial = [ejemplo().props.style].flat().find((e) => e?.fontSize)?.fontSize;
    await fireEvent.press(chip('Más grande', false));
    await act(async () => {});
    expect(guardar).toHaveBeenCalledWith('muy_grande');
    expect(chip('Más grande', true)).toBeTruthy();
    expect(chip('Normal', false)).toBeTruthy();
    expect(ejemplo().props.style.fontSize).toBeCloseTo(tamanoInicial * 1.3);
  });

  test('el interruptor llama a guardarQuitarAnimaciones', async () => {
    simularSistema(false);
    const guardar = jest.spyOn(prefPantalla, 'guardarQuitarAnimaciones');
    await montar();
    const interruptor = screen.getByRole('switch', { name: 'Quitar animaciones' });
    expect(screen.getByRole('switch', { name: 'Quitar animaciones', checked: false })).toBeTruthy();
    expect(screen.getByText('Sin deslizamientos ni efectos al abrir, guardar o cambiar de pantalla.')).toBeTruthy();
    await act(async () => {
      await fireEvent.press(interruptor); // Spec 105c: la fila es el interruptor
    });
    expect(guardar).toHaveBeenCalledWith(true);
    expect(obtenerEstadoPantalla().quitarAnimaciones).toBe(true);
    expect(screen.getByRole('switch', { name: 'Quitar animaciones', checked: true })).toBeTruthy();
    expect(screen.queryByText(textoSistemaReduce(false))).toBeNull();
  });

  test('CA-4: con el sistema reduciendo se lee la frase y el interruptor queda como estaba', async () => {
    simularSistema(true);
    await montar();
    await act(async () => {});
    expect(screen.getByText('Tu teléfono ya pide menos movimiento, así que las animaciones están quitadas.')).toBeTruthy();
    expect(screen.getByRole('switch', { name: 'Quitar animaciones', checked: false })).toBeTruthy();
    expect(textoSistemaReduce(true)).toMatch(/^Tu navegador ya pide/);
  });
});

describe('CA-7: Gemini plegada', () => {
  test('al abrir no existe el campo; tocar la cabecera lo muestra; al reabrir vuelve plegada', async () => {
    simularSistema(false);
    const onCerrar = jest.fn();
    const vista = await montar({ onCerrar });
    expect(screen.queryByLabelText('Clave de Gemini')).toBeNull();
    expect(cabeceraGemini(false)).toBeTruthy();
    expect(screen.getByText('Sin clave')).toBeTruthy();
    expect(screen.getByText('Análisis de fotos y consejos con IA')).toBeTruthy();
    await fireEvent.press(cabeceraGemini(false));
    expect(screen.getByLabelText('Clave de Gemini')).toBeTruthy();
    expect(cabeceraGemini(true)).toBeTruthy();

    await vista.rerender(<PanelConfiguracionLateral visible={false} onCerrar={onCerrar} perfilUsuario={PERFIL} />);
    await waitFor(() => expect(onCerrar).toHaveBeenCalled());
    await vista.rerender(<PanelConfiguracionLateral visible onCerrar={onCerrar} perfilUsuario={PERFIL} />);
    await act(async () => {});
    expect(cabeceraGemini(false)).toBeTruthy();
    expect(screen.queryByLabelText('Clave de Gemini')).toBeNull();
  });

  test('con seccionInicial="gemini" empieza desplegada', async () => {
    simularSistema(false);
    await montar({ seccionInicial: 'gemini' });
    expect(cabeceraGemini(true)).toBeTruthy();
    expect(screen.getByLabelText('Clave de Gemini')).toBeTruthy();
  });
});

describe('CA-11 (Jest): onRequestClose del Modal lleva a onCerrar', () => {
  const buscarModal = (nodo) => {
    if (!nodo || typeof nodo !== 'object') return null;
    if (Array.isArray(nodo)) return nodo.map(buscarModal).find(Boolean) ?? null;
    if (nodo.type === 'Modal') return nodo;
    return buscarModal(nodo.children);
  };

  test.each([false, true])('con quitarAnimaciones = %s', async (quitar) => {
    simularSistema(false);
    fijarQuitarAnimaciones(quitar);
    const onCerrar = jest.fn();
    await montar({ onCerrar });
    const modal = buscarModal(screen.toJSON());
    await act(async () => {
      modal.props.onRequestClose();
    });
    await waitFor(() => expect(onCerrar).toHaveBeenCalledTimes(1));
  });
});

describe('CA-12: experiencia de 0 días', () => {
  test('Configuración dice «Experiencia: empiezas ahora (desde …)»', async () => {
    simularSistema(false);
    await montar({ perfilUsuario: { ...PERFIL, fechaInicioEntreno: obtenerFechaLocal() } });
    expect(screen.getByText(/^Experiencia: empiezas ahora \(desde \d{2}\/\d{2}\/\d{4}\)$/)).toBeTruthy();
    expect(screen.queryByText(/Recién iniciado/)).toBeNull();
  });

  test('con 2 años sigue «Experiencia entrenando: …»', async () => {
    simularSistema(false);
    await montar();
    expect(screen.getByText(/^Experiencia entrenando: .+ \(desde 01\/02\/2024\)$/)).toBeTruthy();
  });

  // Spec 290 (CA-8): la tarjeta pasa a la fila «Edad y experiencia» del perfil.
  test('Físico muestra la fila «Edad y experiencia» con «Empiezas»', async () => {
    simularSistema(false);
    await render(
      <CambioFisicoView
        cargado
        cambiosExternos={[]}
        entrenamientosHoy={[]}
        comidasHoy={[]}
        perfilExterno={{ ...PERFIL, fechaInicioEntreno: obtenerFechaLocal() }}
        perfilUsuario={{ ...PERFIL, fechaInicioEntreno: obtenerFechaLocal() }}
        onCambioFisicoActualizado={jest.fn()}
        onPerfilActualizado={jest.fn()}
      />
    );
    await act(async () => {});
    expect(screen.getByText('Edad y experiencia')).toBeTruthy();
    expect(screen.getByText(/^\d+ años · Empiezas$/)).toBeTruthy();
    expect(screen.queryByText('Entrenando')).toBeNull();
  });
});

describe('CA-7: abrir para Gemini desplaza la lista hasta ella', () => {
  const contenedorConLayout = (nodo) => {
    let actual = nodo;
    while (actual && typeof actual.props?.onLayout !== 'function') actual = actual.parent;
    return actual;
  };

  test.each([
    [false, true],
    [true, false],
  ])('quitarAnimaciones = %s → animated %s; Spec 307: sigue a Gemini si su Y cambia al poco', async (quitar, animado) => {
    simularSistema(false);
    fijarQuitarAnimaciones(quitar);
    const { ScrollView } = require('react-native');
    const scrollTo = jest.fn();
    jest.spyOn(ScrollView.prototype, 'scrollTo').mockImplementation(scrollTo);
    await montar({ seccionInicial: 'gemini' });
    const caja = contenedorConLayout(cabeceraGemini(true));
    await act(async () => caja.props.onLayout({ nativeEvent: { layout: { y: 640, height: 80 } } }));
    await act(async () => caja.props.onLayout({ nativeEvent: { layout: { y: 650, height: 80 } } }));
    expect(scrollTo.mock.calls).toEqual([[{ y: 640, animated: animado }], [{ y: 650, animated: animado }]]);
  });

  test('sin seccionInicial no desplaza', async () => {
    simularSistema(false);
    const { ScrollView } = require('react-native');
    // En el mock de RN scrollTo ya es un jest.fn compartido: se envuelve en uno nuevo.
    const scrollTo = jest.fn();
    jest.spyOn(ScrollView.prototype, 'scrollTo').mockImplementation(scrollTo);
    await montar();
    const caja = contenedorConLayout(cabeceraGemini(false));
    await act(async () => caja.props.onLayout({ nativeEvent: { layout: { y: 640, height: 80 } } }));
    expect(scrollTo.mock.calls).toEqual([]);
  });
});
