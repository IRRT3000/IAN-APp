/**
 * Barra «Ocultar teclado» visible en Android (Spec 035, CA-1).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { Dimensions, Keyboard, Platform } from 'react-native';
import { act, render, renderHook, screen } from '@testing-library/react-native';
import LiveModeModal from '../src/components/LiveModeModal';
import SesionEstudioModal from '../src/components/SesionEstudioModal';
import { alturaTapadaPorTeclado, useAlturaTecladoAndroid } from '../src/utils/useAlturaTecladoAndroid';

jest.mock('../src/components/CalculadoraPesoModal', () => () => null);

const osOriginal = Platform.OS;
let oyentes;

beforeEach(() => {
  oyentes = {};
  // Pantalla del emulador medium_phone en dp; el teclado cerrado no tiene métricas.
  const real = Dimensions.get;
  jest.spyOn(Dimensions, 'get').mockImplementation((tipo) => (tipo === 'screen' ? { width: 411, height: 914, scale: 2.625, fontScale: 1 } : real(tipo)));
  if (typeof Keyboard.metrics === 'function') jest.spyOn(Keyboard, 'metrics').mockReturnValue(undefined);
  jest.spyOn(Keyboard, 'addListener').mockImplementation((evento, fn) => {
    oyentes[evento] = [...(oyentes[evento] ?? []), fn];
    return { remove: () => { oyentes[evento] = oyentes[evento].filter((f) => f !== fn); } };
  });
});

afterEach(() => {
  Platform.OS = osOriginal;
  jest.restoreAllMocks();
});

const emitir = (evento, datos) => act(async () => (oyentes[evento] ?? []).forEach((fn) => fn(datos)));
// Lo que reportó el emulador (medium_phone, 420 dpi): pantalla de 914 dp, teclado desde 622 dp.
const TECLADO = { endCoordinates: { screenX: 0, screenY: 622, width: 411, height: 268 } };
const estiloPlano = (nodo) => Object.assign({}, ...[].concat(nodo.props.style).flat(Infinity).filter(Boolean));

describe('alturaTapadaPorTeclado', () => {
  it('mide desde el borde del teclado hasta el fondo de la pantalla', () => {
    expect(alturaTapadaPorTeclado(TECLADO.endCoordinates, 914)).toBe(292);
    expect(alturaTapadaPorTeclado({ height: 300 }, 914)).toBe(300);
    expect(alturaTapadaPorTeclado(null, 914)).toBe(0);
    expect(alturaTapadaPorTeclado({ screenY: 622, height: 0 }, 914)).toBe(0);
  });

  it('en pantalla dividida no suma la ventana de abajo', () => {
    expect(alturaTapadaPorTeclado({ screenY: 450, height: 268 }, 914)).toBe(268);
  });
});

describe('useAlturaTecladoAndroid', () => {
  it('en Android sigue al teclado y vuelve a 0 al cerrarlo', async () => {
    Platform.OS = 'android';
    const { result } = await renderHook(() => useAlturaTecladoAndroid());
    await emitir('keyboardDidShow', TECLADO);
    expect(result.current).toBe(292);
    await emitir('keyboardDidHide', {});
    expect(result.current).toBe(0);
  });

  it('si se monta con el teclado ya abierto, parte de sus métricas', async () => {
    Platform.OS = 'android';
    if (typeof Keyboard.metrics !== 'function') return;
    Keyboard.metrics.mockReturnValue(TECLADO.endCoordinates);
    const { result } = await renderHook(() => useAlturaTecladoAndroid());
    expect(result.current).toBe(292);
  });

  it('en iOS no escucha y devuelve 0', async () => {
    Platform.OS = 'ios';
    const { result } = await renderHook(() => useAlturaTecladoAndroid());
    expect(oyentes.keyboardDidShow).toBeUndefined();
    expect(result.current).toBe(0);
  });
});

describe('modales con teclado', () => {
  const EJERCICIO = { id: 'e1', nombre: 'Press banca', grupoMuscular: 'Pecho', implemento: 'Barra' };

  it('Live Mode suma la altura del teclado en Android', async () => {
    Platform.OS = 'android';
    await render(
      <LiveModeModal visible ejercicioActivo={EJERCICIO} onTerminarEjercicio={jest.fn()} onDescartarEjercicio={jest.fn()} />
    );
    const raiz = () => screen.getByTestId('teclado-live-mode');
    expect(estiloPlano(raiz()).paddingBottom).toBe(0);
    await emitir('keyboardDidShow', TECLADO);
    expect(estiloPlano(raiz()).paddingBottom).toBe(292);
    expect(screen.getByRole('button', { name: 'Ocultar teclado' })).toBeTruthy();
    await emitir('keyboardDidHide', {});
    expect(estiloPlano(raiz()).paddingBottom).toBe(0);
  });

  it('el formulario de estudio suma la altura del teclado en Android', async () => {
    Platform.OS = 'android';
    await render(
      <SesionEstudioModal visible materias={[]} fechaSeleccionada="2026-11-28" onCerrar={jest.fn()} onGuardar={jest.fn()} />
    );
    await emitir('keyboardDidShow', TECLADO);
    expect(estiloPlano(screen.getByTestId('teclado-sesion-estudio')).paddingBottom).toBe(292);
    expect(screen.getByRole('button', { name: 'Ocultar teclado' })).toBeTruthy();
  });
});
