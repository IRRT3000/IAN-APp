/**
 * Spec 068: tarjeta «Tu perfil» en rejilla 2×2 (CA-2) y modo `columnas={2}` de FilaMetricas (CA-3).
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

describe('Tarjeta «Tu perfil» (Spec 068, CA-2)', () => {
  test('cuatro celdas cortas, sin datos duplicados', async () => {
    const { unmount } = await renderFisico();
    for (const etiqueta of ['Edad', 'Experiencia', 'Estatura', 'Peso']) {
      expect(screen.getAllByText(etiqueta, OCULTOS).length).toBeGreaterThan(0);
    }
    expect(screen.getByText('Nac. 26/11/2010', OCULTOS)).toBeTruthy();
    expect(screen.getByText('Desde 01/11/2025', OCULTOS)).toBeTruthy();
    expect(screen.getByText('Hombre', OCULTOS)).toBeTruthy();
    expect(screen.getByText('Del perfil', OCULTOS)).toBeTruthy();
    expect(screen.queryByText('Cuerpo', OCULTOS)).toBeNull();
    expect(screen.queryByText(/1,82 m/, OCULTOS)).toBeNull();

    expect(screen.getByLabelText('Edad: 16 años, fecha de nacimiento 26/11/2010')).toBeTruthy();
    expect(screen.getByLabelText('Experiencia: 1 año, desde el 01/11/2025')).toBeTruthy();
    expect(screen.getByLabelText('Estatura: 182 centímetros, Hombre')).toBeTruthy();
    expect(screen.getByLabelText('Peso: 74 kilogramos, del perfil')).toBeTruthy();
    unmount();
  });

  test('con un registro de peso, el pie dice «Último registro»', async () => {
    const { unmount } = await renderFisico([
      { id: 'p1', fecha: '2026-11-28', pesoKg: 74.5, soloPeso: true, urisFotos: [], cantidadFotos: 0 },
    ]);
    expect(screen.getByLabelText('Peso: 74,5 kilogramos, último registro')).toBeTruthy();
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
