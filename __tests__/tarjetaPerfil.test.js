/**
 * Spec 068: tarjeta «Tu perfil» en rejilla 2×2 (CA-2) y modo `columnas={2}` de FilaMetricas (CA-3).
 * Spec 290 (CA-8): «Tu perfil» pasa a la sección «Perfil» del final de Físico.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import * as ReactNative from 'react-native';
import { act, render, screen } from '@testing-library/react-native';
import CambioFisicoView from '../src/components/CambioFisicoView';
import FilaMetricas from '../src/components/base/FilaMetricas';

const AHORA = new Date(2026, 10, 28, 10, 0, 0);

const PERFIL = {
  nombre: 'Prueba',
  sexo: 'Hombre',
  fechaNacimiento: '2010-11-26',
  alturaCm: 182,
  pesoKgBase: 74,
  fechaInicioEntreno: '2025-11-01',
  objetivo: 'Recomposición',
  onboardingCompletado: true,
};

const OCULTOS = { includeHiddenElements: true };

beforeEach(() => {
  jest.useFakeTimers({ now: AHORA, doNotFake: ['nextTick', 'queueMicrotask'] });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const renderFisico = async (registros = []) => {
  const resultado = await render(
    <CambioFisicoView
      cambiosExternos={registros}
      entrenamientosHoy={[]}
      comidasHoy={[]}
      perfilExterno={PERFIL}
      perfilUsuario={PERFIL}
    />
  );
  await act(async () => {
    await jest.runOnlyPendingTimersAsync();
  });
  return resultado;
};

// Spec 290 (CA-8): la tarjeta 2×2 pasa a la sección «Perfil» del final, como filas de lista.
describe('Sección «Perfil» de Físico (Spec 068 → Spec 290, CA-8)', () => {
  test('filas Objetivo, Meta de peso, Estatura y Edad y experiencia, sin la tarjeta vieja', async () => {
    const { unmount } = await renderFisico();
    expect(screen.getByRole('header', { name: 'Perfil' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Objetivo, Perder grasa y ganar músculo' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Meta de peso, Sin meta' })).toBeTruthy();
    // Sin `onAbrirEdicionPerfil`, Estatura y Edad son filas de solo lectura.
    expect(screen.getByLabelText('Estatura, 182 cm')).toBeTruthy();
    expect(screen.getByLabelText('Edad y experiencia, 16 años · 1 año')).toBeTruthy();
    expect(screen.queryByText('Tu perfil', OCULTOS)).toBeNull();
    expect(screen.queryByText('Nac. 26/11/2010', OCULTOS)).toBeNull();
    expect(screen.queryByText('Del perfil', OCULTOS)).toBeNull();
    expect(screen.queryByText(/1,82 m/, OCULTOS)).toBeNull();
    unmount();
  });

  test('con un registro de peso, el peso va en la cifra principal y no en el perfil', async () => {
    const { unmount } = await renderFisico([
      { id: 'p1', fecha: '2026-11-28', pesoKg: 74.5, soloPeso: true, urisFotos: [], cantidadFotos: 0 },
    ]);
    expect(screen.getByTestId('hero-fisico').props.accessibilityLabel).toBe('74,5 kg, Anota otro día para ver tu tendencia');
    expect(screen.queryByLabelText(/último registro$/)).toBeNull();
    unmount();
  });
});

describe('FilaMetricas con columnas={2} (Spec 068, CA-3)', () => {
  const ITEMS = [
    { clave: 'a', etiqueta: 'A', valor: '1' },
    { clave: 'b', etiqueta: 'B', valor: '2' },
    { clave: 'c', etiqueta: 'C', valor: '3' },
    { clave: 'd', etiqueta: 'D', valor: '4' },
  ];

  const basesDeCeldas = (toJSON) => {
    const raiz = toJSON();
    return raiz.children.map((celda) => ReactNative.StyleSheet.flatten(celda.props.style).flexBasis);
  };

  // `useWindowDimensions` lee `Dimensions.get('window')` al montar (el mock de Jest trae 750 dp y escala 2).
  const conDimensiones = (dim) => {
    const real = ReactNative.Dimensions.get.bind(ReactNative.Dimensions);
    const ventana = { width: 360, height: 800, scale: 3, fontScale: 1, ...dim };
    jest.spyOn(ReactNative.Dimensions, 'get').mockImplementation((tipo) => (tipo === 'window' ? ventana : real(tipo)));
  };

  test.each([
    [1, 360, '47%'],
    [1.3, 360, '47%'],
    [1.4, 360, '47%'],
    [1.4, 320, '100%'],
  ])('escala %s y ancho %s → celdas al %s', async (fontScale, width, esperado) => {
    conDimensiones({ fontScale, width });
    const { toJSON, unmount } = await render(<FilaMetricas columnas={2} items={ITEMS} />);
    expect(basesDeCeldas(toJSON)).toEqual([esperado, esperado, esperado, esperado]);
    unmount();
  });

  test('sin la prop, letra grande sigue usando la regla anterior (45 %)', async () => {
    conDimensiones({ fontScale: 1.3 });
    const { toJSON, unmount } = await render(<FilaMetricas items={ITEMS.slice(0, 3)} />);
    expect(basesDeCeldas(toJSON)).toEqual(['45%', '45%', '45%']);
    unmount();
  });
});
