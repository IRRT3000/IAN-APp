/**
 * Spec 145: ocultar las pestañas que no usas (CA-1 a CA-7). Servicio, respaldo, barra filtrada, Configuración,
 * vuelta a Inicio al ocultar la pestaña actual y acceso desde Inicio sin rebote.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import {
  cargarPestanasOcultas,
  guardarPestanasOcultas,
  recargarPestanas,
  sanearPestanasOcultas,
} from '../src/services/preferenciaPestanas';
import { CLAVE_PREFERENCIAS } from '../src/services/sonidos';
import { restaurarRespaldo, validarRespaldo } from '../src/services/respaldo';
import { borrarTodosLosDatos } from '../src/services/borrarTodo';
import { guardarPerfilCompletoUsuario } from '../src/services/storage';
import BarraNavegacionInferior from '../src/components/BarraNavegacionInferior';
import SeccionPantalla, { NOTA_PESTANAS } from '../src/components/configuracion/SeccionPantalla';
import { SIN_OCULTAS, usePestanasOcultas } from '../src/utils/usePestanasOcultas';

const mockRespaldo = { props: null };
jest.mock('../src/components/SeccionRespaldo', () => (props) => {
  mockRespaldo.props = props;
  return null;
});
jest.mock('../src/components/heatmap/MonthBlock', () => () => null);
jest.mock('../src/services/apiKeyStorage', () => ({
  ...jest.requireActual('../src/services/apiKeyStorage'),
  cargarApiKeyGemini: jest.fn(() => Promise.resolve(null)),
  eliminarApiKeyGemini: jest.fn(() => Promise.resolve(true)),
}));
jest.mock('react-native-gesture-handler', () => {
  const R = require('react');
  const encadenable = () => new Proxy({}, { get: () => () => encadenable() });
  return {
    GestureHandlerRootView: ({ children, style }) => R.createElement(require('react-native').View, { style }, children),
    GestureDetector: ({ children }) => children,
    Gesture: { Pan: encadenable, Tap: encadenable },
  };
});

const BASE_RESPALDO = { app: 'mi-fitness-app', version: 1, creado: '2026-11-30 18:00', plataforma: 'android', fotos: [] };
const PERFIL = {
  nombre: 'Ana',
  sexo: 'Mujer',
  fechaNacimiento: '1996-05-10',
  fechaInicioEntreno: '2024-02-01',
  alturaCm: 165,
  pesoKgBase: 60,
  pesoKgActual: 60,
  objetivo: 'Mantenimiento',
  onboardingCompletado: true,
};

const esperar = (ms = 20) =>
  act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
const nombresPestanas = () =>
  screen.getAllByRole('tab').map((t) => (t.props.accessibilityLabel || '').split(',')[0]);
const pestana = (nombre) =>
  screen.getAllByRole('tab').find((t) => (t.props.accessibilityLabel || '').split(',')[0] === nombre);
const seleccionada = (t) => Boolean(t.props.accessibilityState?.selected ?? t.props['aria-selected']);

// La barra con el hook, como la monta App.
function ArnesBarra({ vista = 'bienvenida' }) {
  const ocultas = usePestanasOcultas();
  return <BarraNavegacionInferior vistaActiva={vista} onCambiarVista={jest.fn()} ocultas={ocultas} />;
}

beforeEach(async () => {
  await AsyncStorage.clear();
  await recargarPestanas();
});

describe('servicio y respaldo (CA-1, CA-6)', () => {
  test('por defecto no hay ocultas y el saneo deja solo ids válidos, sin repetidos y en orden', async () => {
    expect(await cargarPestanasOcultas()).toEqual([]);
    expect(sanearPestanasOcultas(null)).toEqual([]);
    expect(sanearPestanasOcultas('estudio')).toEqual([]);
    expect(sanearPestanasOcultas(['estudio', 'bienvenida', 'x', 'tracker', 'estudio'])).toEqual(['tracker', 'estudio']);
  });

  test('guardar conserva el resto de preferencias y sobrevive a reabrir la app', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ sonidos: true }));
    await guardarPestanasOcultas(['estudio', 'fisico']);
    expect(JSON.parse(await AsyncStorage.getItem(CLAVE_PREFERENCIAS))).toEqual({
      sonidos: true,
      pestanasOcultas: ['fisico', 'estudio'],
    });
    expect(await recargarPestanas()).toEqual(['fisico', 'estudio']);
  });

  test('si falla la escritura, la lista queda en la sesión y guardar lanza', async () => {
    AsyncStorage.setItem.mockRejectedValueOnce(new Error('disco'));
    await expect(guardarPestanasOcultas(['estudio'])).rejects.toThrow('disco');
    expect(await cargarPestanasOcultas()).toEqual(['estudio']);
  });

  test('restaurar un respaldo sanea pestanasOcultas', async () => {
    const v = validarRespaldo({
      ...BASE_RESPALDO,
      datos: { [CLAVE_PREFERENCIAS]: JSON.stringify({ sonidos: true, pestanasOcultas: ['estudio', 'nada', 'estudio'] }) },
    });
    expect(v.ok).toBe(true);
    await restaurarRespaldo(v);
    expect(JSON.parse(await AsyncStorage.getItem(CLAVE_PREFERENCIAS))).toEqual({
      sonidos: true,
      pestanasOcultas: ['estudio'],
    });
    const invalido = validarRespaldo({
      ...BASE_RESPALDO,
      datos: { [CLAVE_PREFERENCIAS]: JSON.stringify({ pestanasOcultas: 'estudio' }) },
    });
    await restaurarRespaldo(invalido);
    expect(await recargarPestanas()).toEqual([]);
  });
});

describe('barra filtrada (CA-1, CA-2, CA-3, CA-7)', () => {
  test('por defecto, 5 pestañas; sin Estudio, 4; al volver, Estudio la última', async () => {
    await render(<ArnesBarra />);
    await esperar();
    expect(nombresPestanas()).toEqual(['Inicio', 'Entrenos', 'Nutrición', 'Físico', 'Estudio']);
    await act(async () => {
      await guardarPestanasOcultas(['estudio']);
    });
    expect(nombresPestanas()).toEqual(['Inicio', 'Entrenos', 'Nutrición', 'Físico']);
    expect(screen.queryByLabelText(/^Estudio/)).toBeNull();
    await act(async () => {
      await guardarPestanasOcultas([]);
    });
    expect(nombresPestanas()).toEqual(['Inicio', 'Entrenos', 'Nutrición', 'Físico', 'Estudio']);
  });

  test('con las 4 apagadas solo queda Inicio, resaltada', async () => {
    await render(
      <BarraNavegacionInferior
        vistaActiva="estudio"
        onCambiarVista={jest.fn()}
        ocultas={['tracker', 'nutricion', 'fisico', 'estudio']}
      />
    );
    expect(nombresPestanas()).toEqual(['Inicio']);
    expect(seleccionada(pestana('Inicio'))).toBe(true);
  });

  test('el hook devuelve la misma referencia sin ocultas', async () => {
    const vistos = [];
    function Sonda() {
      vistos.push(usePestanasOcultas());
      return null;
    }
    const { rerender } = await render(<Sonda />);
    await esperar();
    await rerender(<Sonda />);
    expect(vistos.every((v) => v === SIN_OCULTAS)).toBe(true);
  });

  test('«Borrar todo» y restaurar un respaldo (desde Configuración) actualizan la barra', async () => {
    await guardarPestanasOcultas(['estudio']);
    await render(<ArnesBarra />);
    await esperar();
    expect(nombresPestanas()).not.toContain('Estudio');
    await act(async () => {
      await borrarTodosLosDatos();
    });
    expect(nombresPestanas()).toContain('Estudio');

    // Restauración: el panel recarga las preferencias en `onRestauradoInterno`.
    const PanelConfiguracionLateral = require('../src/components/PanelConfiguracionLateral').default;
    await render(<PanelConfiguracionLateral visible onCerrar={jest.fn()} perfilUsuario={PERFIL} />);
    await esperar();
    const v = validarRespaldo({
      ...BASE_RESPALDO,
      datos: { [CLAVE_PREFERENCIAS]: JSON.stringify({ pestanasOcultas: ['fisico'] }) },
    });
    await restaurarRespaldo(v);
    expect(mockRespaldo.props?.onRestauradoInterno).toBeInstanceOf(Function);
    await act(async () => {
      await mockRespaldo.props.onRestauradoInterno();
    });
    expect(await cargarPestanasOcultas()).toEqual(['fisico']);
  });
});

describe('Configuración → Pantalla', () => {
  test('cuatro interruptores (sin Inicio) y la nota; apagar y encender guarda', async () => {
    await render(<SeccionPantalla />);
    await esperar();
    expect(screen.getByText('Pestañas visibles')).toBeTruthy();
    expect(screen.getByText(NOTA_PESTANAS)).toBeTruthy();
    for (const n of ['Entrenos', 'Nutrición', 'Físico', 'Estudio']) expect(screen.getByText(n)).toBeTruthy();
    expect(screen.queryByText('Inicio')).toBeNull();
    const interruptor = () => screen.getAllByRole('switch').find((s) => s.props.accessibilityLabel === 'Estudio');
    expect(interruptor()).toBeTruthy();
    await fireEvent.press(interruptor());
    await esperar();
    expect(await cargarPestanasOcultas()).toEqual(['estudio']);
    await fireEvent.press(interruptor());
    await esperar();
    expect(await cargarPestanasOcultas()).toEqual([]);
  });
});

describe('App (CA-4, CA-5)', () => {
  beforeEach(async () => {
    await guardarPerfilCompletoUsuario(PERFIL);
  });

  const montarApp = async () => {
    const App = require('../App').default;
    await render(<App />);
    await esperar(40);
  };

  test('CA-4: estando en Físico, ocultar Físico lleva a Inicio', async () => {
    await montarApp();
    await fireEvent.press(pestana('Físico'));
    await esperar();
    expect(seleccionada(pestana('Físico'))).toBe(true);
    await act(async () => {
      await guardarPestanasOcultas(['fisico']);
    });
    await esperar();
    expect(nombresPestanas()).not.toContain('Físico');
    expect(seleccionada(pestana('Inicio'))).toBe(true);
    // Desde Inicio se puede seguir a otras pestañas.
    await fireEvent.press(pestana('Entrenos'));
    await esperar();
    expect(seleccionada(pestana('Entrenos'))).toBe(true);
  });

  test('CA-5: con Estudio oculta, «Registrar» → Estudio abre Estudio sin rebotar y la barra resalta Inicio', async () => {
    await guardarPestanasOcultas(['estudio']);
    await montarApp();
    expect(nombresPestanas()).toEqual(['Inicio', 'Entrenos', 'Nutrición', 'Físico']);
    expect(screen.queryAllByText(/Nueva sesión/)).toHaveLength(0);
    await fireEvent.press(screen.getByRole('button', { name: 'Registrar algo' }));
    await esperar();
    await fireEvent.press(screen.getByLabelText('Estudio: registra una sesión. Abrir Estudio'));
    await esperar(60);
    // Sigue en Estudio (su barra «Nueva sesión» está montada) y la barra resalta Inicio.
    expect(screen.queryAllByText(/Nueva sesión/).length).toBeGreaterThan(0);
    expect(seleccionada(pestana('Inicio'))).toBe(true);
  });
});
