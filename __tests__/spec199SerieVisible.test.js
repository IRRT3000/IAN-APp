/** Spec 199: la serie en curso siempre a la vista en Live Mode (CA-1 y CA-2). */
import '../test-utils/setupComponentes';
import React from 'react';
import * as RN from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import LiveModeModal, { VENTANA_MOSTRAR_SERIE_MS } from '../src/components/LiveModeModal';
import { fijarTamanoTexto } from '../src/utils/estadoPantalla';
import { TOKENS } from '../src/theme/tokens';

jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/services/storage', () => ({
  ...jest.requireActual('../src/services/storage'),
  guardarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  eliminarSesionActivaDraft: jest.fn(() => Promise.resolve()),
  cargarNotasEjercicio: jest.fn(() => Promise.resolve({})),
}));

const BANCA = { id: 'e1', nombre: 'Press de banca', grupoMuscular: 'Pecho', implemento: 'Barra' };
const layout = (y, height) => ({ nativeEvent: { layout: { x: 0, y, width: 390, height } } });
const ALTO_FILA = 48;

let scrollTo;
beforeEach(async () => {
  await AsyncStorage.clear();
  scrollTo = jest.fn();
  jest.spyOn(RN.ScrollView.prototype, 'scrollTo').mockImplementation(scrollTo);
});
afterEach(() => {
  fijarTamanoTexto('normal');
  jest.restoreAllMocks();
});

const montar = async (props = {}) => {
  await render(<LiveModeModal visible ejercicioActivo={BANCA} onTerminarEjercicio={jest.fn()} onDescartarEjercicio={jest.fn()} {...props} />);
  await screen.findByLabelText('Peso en kilogramos, serie 1');
  await act(async () => {});
};
const fila = (n) => {
  let nodo = screen.getByLabelText(`Peso en kilogramos, serie ${n}`);
  while (nodo && typeof nodo.props?.onLayout !== 'function') nodo = nodo.parent;
  return nodo;
};
// Contenido: tabla en y = 100; fila n en 40 + (n − 1) × 48. Se ve hasta 400 − pie.
const medirBase = async (pie) => {
  await fireEvent(screen.getByTestId('pie-live-mode'), 'layout', layout(0, pie));
  await fireEvent(screen.getByTestId('scroll-live-mode'), 'layout', layout(0, 400));
  await fireEvent(screen.getByTestId('tabla-series'), 'layout', layout(100, 300));
};
const medirFila = (n) => fireEvent(fila(n), 'layout', layout(40 + (n - 1) * ALTO_FILA, ALTO_FILA));
const animados = () => scrollTo.mock.calls.filter(([o]) => o?.animated === true).map(([o]) => o.y);
const marcar = (n) => fireEvent.press(screen.getByRole('checkbox', { name: `Serie ${n} hecha` }));

describe('CA-1', () => {
  test('tras «Agregar serie» la fila nueva bajo el pie se desplaza a la vista; con el pie más alto, otra vez', async () => {
    await montar({ draftInicial: { seriesDetalle: [{ serie: 1, peso: '60', repeticiones: '8', hecha: true }, { serie: 2, peso: '60', repeticiones: '8', hecha: true }] } });
    await medirBase(150);
    await medirFila(1);
    await medirFila(2);
    expect(animados()).toEqual([]);
    await fireEvent.press(screen.getByRole('button', { name: 'Agregar serie' }));
    await medirFila(3);
    // Fila 3: 100 + 136 = 236 → abajo 284; se ve hasta 250 → y = 34 + 16.
    expect(animados()).toEqual([34 + TOKENS.spacing.md]);
    // La franja de descanso hace crecer el pie: se vuelve a comprobar con el alto nuevo.
    await fireEvent(screen.getByTestId('pie-live-mode'), 'layout', layout(0, 220));
    expect(animados()).toEqual([34 + TOKENS.spacing.md, 284 - 180 + TOKENS.spacing.md]);
  });

  test('al marcar, la siguiente fila sin marcar se muestra; si ya se ve, no se mueve', async () => {
    await montar({ draftInicial: { seriesDetalle: [1, 2, 3].map((n) => ({ serie: n, peso: '60', repeticiones: '8' })) } });
    await medirBase(100);
    await medirFila(1);
    await medirFila(2);
    await medirFila(3);
    // Se ve hasta 300: la fila 2 (abajo 236) ya se ve.
    await marcar(1);
    expect(animados()).toEqual([]);
    // Pie más alto (230): se ve hasta 170; la fila 3 (abajo 284) queda tapada al marcar la 2.
    await fireEvent(screen.getByTestId('pie-live-mode'), 'layout', layout(0, 230));
    expect(animados()).toEqual([236 - 170 + TOKENS.spacing.md]);
    await marcar(2);
    expect(animados()).toHaveLength(2);
    expect(animados()[1]).toBe(284 - 170 + TOKENS.spacing.md);
  });

  test('pasada la ventana o al arrastrar, un pie nuevo ya no desplaza', async () => {
    jest.useFakeTimers();
    try {
      await montar({ draftInicial: { seriesDetalle: [1, 2].map((n) => ({ serie: n, peso: '60', repeticiones: '8' })) } });
      await medirBase(100);
      await medirFila(1);
      await medirFila(2);
      await marcar(1);
      await act(async () => {
        jest.advanceTimersByTime(VENTANA_MOSTRAR_SERIE_MS + 10);
      });
      await fireEvent(screen.getByTestId('pie-live-mode'), 'layout', layout(0, 300));
      expect(animados()).toEqual([]);
    } finally {
      jest.useRealTimers();
    }
  });

  test('si la fila quedó por encima del borde, sube hasta ella', async () => {
    await montar({ draftInicial: { seriesDetalle: [1, 2].map((n) => ({ serie: n, peso: '60', repeticiones: '8' })) } });
    await medirBase(100);
    await medirFila(1);
    await medirFila(2);
    await fireEvent.scroll(screen.getByTestId('scroll-live-mode'), { nativeEvent: { contentOffset: { x: 0, y: 200 } } });
    await marcar(1);
    // Fila 2 arriba en 100 + 88 = 188 < 200 → y = 188 − 16.
    expect(animados()).toEqual([188 - TOKENS.spacing.md]);
  });

  test('arrastrar la lista cancela', async () => {
    await montar({ draftInicial: { seriesDetalle: [1, 2].map((n) => ({ serie: n, peso: '60', repeticiones: '8' })) } });
    await medirBase(100);
    await medirFila(1);
    await medirFila(2);
    await marcar(1);
    await fireEvent(screen.getByTestId('scroll-live-mode'), 'scrollBeginDrag');
    await fireEvent(screen.getByTestId('pie-live-mode'), 'layout', layout(0, 300));
    expect(animados()).toEqual([]);
  });
});

describe('CA-2', () => {
  test('con la letra a 1,3 o más el pie es compacto aunque la ventana sea alta', async () => {
    jest.spyOn(RN.Dimensions, 'get').mockReturnValue({ width: 390, height: 844, scale: 2, fontScale: 1 });
    const gap = () => RN.StyleSheet.flatten(screen.getByTestId('pie-live-mode').props.style).gap;
    await montar();
    const normal = gap();
    expect(normal).not.toBe(TOKENS.spacing.xs);
    await screen.rerender(<></>);
    fijarTamanoTexto('muy_grande');
    await montar();
    expect(gap()).toBe(TOKENS.spacing.xs);
  });
});
