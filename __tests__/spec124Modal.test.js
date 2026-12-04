/**
 * Spec 124 en pantalla: CA-3 (tocar un punto o una fila abre la hoja de la sesión) y CA-4 («Recorrer puntos»,
 * anuncios en orden, punto activo resaltado y flechas en la web). También el selector de rango.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { Platform } from 'react-native';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import ModalProgresoEjercicio from '../src/components/entrenamientos/ModalProgresoEjercicio';
import GraficaEjercicio, { AYUDA_TECLADO } from '../src/components/entrenamientos/GraficaEjercicio';
import * as accesibilidad from '../src/utils/accesibilidad';
import { textoPunto } from '../src/utils/graficaEjercicio';

const HOY = '2026-11-30';

const reg = (id, fecha, series, extra = {}) => ({
  id,
  ejercicio: 'Press banca',
  fecha,
  grupoMuscular: 'Pecho',
  implemento: 'Barra',
  series: series.length,
  seriesDetalle: series.map(([peso, repeticiones, tipo], i) => ({ serie: i + 1, peso, repeticiones, ...(tipo ? { tipo } : null) })),
  creadoEn: Number(fecha.replace(/-/g, '')),
  ...extra,
});

const LISTA = [
  reg('1', '2026-11-01', [[40, 10, 'calentamiento'], [80, 5]]),
  reg('2', '2026-11-05', [[82.5, 5]]),
  reg('3', '2026-11-12', [[50, 10, 'calentamiento'], [90, 3], [85, 5, 'fallo']]),
  reg('4', '2026-11-19', [[87.5, 4]]),
];

const vaciar = async () => {
  await act(async () => {});
  await act(async () => {});
};

const montar = async (props = {}) => {
  await render(
    <ModalProgresoEjercicio visible nombreEjercicio="Press banca" entrenamientos={LISTA} onCerrar={jest.fn()} hoy={HOY} {...props} />
  );
  await vaciar();
};

let espiaAnunciar;
beforeEach(() => {
  espiaAnunciar = jest.spyOn(accesibilidad, 'anunciar').mockImplementation(() => {});
});
afterEach(() => {
  espiaAnunciar.mockRestore();
});

describe('CA-3: abrir la sesión de un día', () => {
  test('tocar el punto del 12/11 abre la hoja con las series de ese día', async () => {
    await montar();
    expect(screen.queryByTestId('hoja-sesion-ejercicio')).toBeNull();
    await fireEvent.press(screen.getByLabelText('Abrir sesión del 12 de noviembre'));
    const hoja = screen.getByTestId('hoja-sesion-ejercicio');
    expect(within(hoja).getByRole('header', { name: 'Sesión del jueves 12 de noviembre' })).toBeTruthy();
    // Todas las series, con su tipo (Spec 121); el 1RM y el volumen sin el calentamiento.
    expect(within(hoja).getByLabelText('Serie 1: 50 kilos por 10, calentamiento')).toBeTruthy();
    expect(within(hoja).getByLabelText('Serie 2: 90 kilos por 3')).toBeTruthy();
    expect(within(hoja).getByLabelText('Serie 3: 85 kilos por 5, al fallo')).toBeTruthy();
    expect(within(hoja).getByLabelText('1RM estimado: 99 kilos')).toBeTruthy();
    expect(within(hoja).getByLabelText('Kilos movidos: 695 kilos')).toBeTruthy();
    expect(within(hoja).getByLabelText('Peso máximo: 90 kilos')).toBeTruthy();
    // Spec 309 (CA-2): la X y el botón de abajo se llaman «Cerrar»; se pulsa la X.
    await fireEvent.press(within(hoja).getAllByRole('button', { name: 'Cerrar', hidden: true })[0]);
    expect(screen.queryByTestId('hoja-sesion-ejercicio')).toBeNull();
  });

  test('tocar la fila de esa fecha en la lista abre la misma hoja', async () => {
    await montar();
    await fireEvent.press(screen.getByRole('button', { name: /^12 de noviembre de 2026: 90 kilos por 3/ }));
    expect(screen.getByRole('header', { name: 'Sesión del jueves 12 de noviembre' })).toBeTruthy();
  });

  test('cada punto tiene su zona y la de un día con solo calentamientos no existe', async () => {
    await montar({
      entrenamientos: [...LISTA, reg('5', '2026-11-26', [[40, 10, 'calentamiento']])],
    });
    ['1', '5', '12', '19'].forEach((d) => expect(screen.getByLabelText(`Abrir sesión del ${d} de noviembre`)).toBeTruthy());
    expect(screen.queryByLabelText('Abrir sesión del 26 de noviembre')).toBeNull();
  });

  test('la imagen sigue teniendo un único resumen en texto (Spec 030)', async () => {
    await montar();
    expect(screen.getAllByRole('image')).toHaveLength(1);
    expect(screen.getByRole('image').props.accessibilityLabel).toBe('1RM estimado en las últimas 4 sesiones: de 93,5 a 99 kilos');
  });
});

describe('M1: zonas táctiles', () => {
  test('cada zona es su porción exacta; la primera y la última cubren el margen del lado', async () => {
    const puntos = [
      { fecha: '2026-11-01', valor: 80, esRecord: false, agrupado: null },
      { fecha: '2026-11-05', valor: 82.5, esRecord: false, agrupado: null },
      { fecha: '2026-11-12', valor: 90, esRecord: true, agrupado: null },
    ];
    await render(<GraficaEjercicio puntos={puntos} metrica="pesoMaximo" resumen="R" hoy={HOY} />);
    const estilo = (fecha) => {
      // El estilo de posición va en el contenedor animado del Pulsable.
      let nodo = screen.getByLabelText(`Abrir sesión del ${fecha} de noviembre`);
      while (nodo && !(Array.isArray(nodo.props.style) ? nodo.props.style : [nodo.props.style]).flat().some((e) => e && e.left !== undefined)) nodo = nodo.parent;
      return Object.assign({}, ...[nodo.props.style].flat(Infinity).filter(Boolean));
    };
    const [a, b, c] = ['1', '5', '12'].map(estilo);
    expect(a.left).toBe(0);
    expect(a.left + a.width).toBeCloseTo(b.left, 6);
    expect(b.left + b.width).toBeCloseTo(c.left, 6);
    // Ancho total = ancho de la gráfica sin el eje Y (300 − 36 antes de medir).
    expect(c.left + c.width).toBeCloseTo(264, 6);
  });
});

describe('Selector de rango (RF-2)', () => {
  test('4 rangos en un radiogroup; «12 sesiones» por defecto', async () => {
    await montar();
    expect(screen.getByRole('radio', { name: '12 sesiones' })).toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: 'Todo el historial' }));
    expect(screen.getByRole('radio', { name: 'Todo el historial' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '12 sesiones' })).not.toBeChecked();
    expect(screen.getByRole('image').props.accessibilityLabel).toBe(
      '1RM estimado en todo el historial, 4 sesiones: de 93,5 a 99 kilos'
    );
  });

  test('un rango sin sesiones lo dice', async () => {
    await montar({ hoy: '2028-01-10' });
    await fireEvent.press(screen.getByRole('radio', { name: '3 meses' }));
    expect(screen.getByText('No hay sesiones en este rango.')).toBeTruthy();
  });
});

describe('CA-4: «Recorrer puntos»', () => {
  test('«Siguiente» pasa por los puntos en orden, anuncia cada uno y resalta el activo', async () => {
    await montar();
    const puntos = [
      { fecha: '2026-11-01', valor: 93.5 },
      { fecha: '2026-11-05', valor: 96.5 },
      { fecha: '2026-11-12', valor: 99, esRecord: false },
      { fecha: '2026-11-19', valor: 99 },
    ];
    expect(screen.queryByTestId('punto-activo')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Recorrer puntos' }));
    const cx = (testID) => screen.getByTestId(testID, { includeHiddenElements: true }).props.cx;
    expect(cx('punto-activo')).toBe(cx('punto-2026-11-01'));
    for (let i = 1; i < 4; i += 1) {
      await fireEvent.press(screen.getByRole('button', { name: 'Siguiente' }));
      expect(cx('punto-activo')).toBe(cx(`punto-${puntos[i].fecha}`));
    }
    const anuncios = espiaAnunciar.mock.calls.map(([t]) => t);
    expect(anuncios).toEqual([
      '1 de noviembre: 1RM 93,5 kilos',
      '5 de noviembre: 1RM 96,5 kilos',
      // 90 × 3 y 87,5 × 4 dan el mismo 1RM: el récord es el primero (como en los récords de la Spec 030).
      '12 de noviembre: 1RM 99 kilos. Récord',
      '19 de noviembre: 1RM 99 kilos',
    ]);
    // En el último punto, «Siguiente» se queda y lo dice.
    await fireEvent.press(screen.getByRole('button', { name: 'Siguiente' }));
    expect(espiaAnunciar).toHaveBeenLastCalledWith('Último punto. 19 de noviembre: 1RM 99 kilos');
    await fireEvent.press(screen.getByRole('button', { name: 'Anterior' }));
    expect(cx('punto-activo')).toBe(cx('punto-2026-11-12'));
    // «Abrir sesión» abre la del punto resaltado.
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir sesión, 12 de noviembre' }));
    expect(screen.getByRole('header', { name: 'Sesión del jueves 12 de noviembre' })).toBeTruthy();
  });

  test('el punto del récord tiene otro estilo que los demás', async () => {
    await montar();
    const record = screen.getByTestId('punto-2026-11-12', { includeHiddenElements: true });
    const normal = screen.getByTestId('punto-2026-11-05', { includeHiddenElements: true });
    expect(record.props.r).toBeGreaterThan(normal.props.r);
  });

  describe('en la web', () => {
    const original = Platform.OS;
    beforeEach(() => {
      Platform.OS = 'web';
    });
    afterEach(() => {
      Platform.OS = original;
    });

    test('la flecha derecha hace lo mismo que «Siguiente» y Enter abre la sesión', async () => {
      const onAbrir = jest.fn();
      const puntos = [
        { fecha: '2026-11-01', valor: 80, esRecord: false, agrupado: null },
        { fecha: '2026-11-05', valor: 82.5, esRecord: false, agrupado: null },
        { fecha: '2026-11-12', valor: 90, esRecord: true, agrupado: null },
      ];
      await render(<GraficaEjercicio puntos={puntos} metrica="pesoMaximo" resumen="Resumen" onAbrirSesion={onAbrir} hoy={HOY} />);
      const grafica = screen.getByTestId('grafica-ejercicio');
      expect(grafica.props.tabIndex).toBe(0);
      expect(grafica.props.role).toBe('img');
      const tecla = (key) => {
        const e = { nativeEvent: { key }, preventDefault: jest.fn(), stopPropagation: jest.fn() };
        return e;
      };
      const derecha = tecla('ArrowRight');
      await fireEvent(grafica, 'keyDown', derecha);
      expect(derecha.preventDefault).toHaveBeenCalled();
      await fireEvent(grafica, 'keyDown', tecla('ArrowRight'));
      await fireEvent(grafica, 'keyDown', tecla('ArrowRight'));
      expect(espiaAnunciar.mock.calls.map(([t]) => t)).toEqual(
        puntos.map((p) => textoPunto(p, 'pesoMaximo', { hoy: HOY }))
      );
      await fireEvent(grafica, 'keyDown', tecla('ArrowLeft'));
      await fireEvent(grafica, 'keyDown', tecla('Enter'));
      expect(onAbrir).toHaveBeenCalledWith('2026-11-05');
      // M4: la imagen explica cómo usar el teclado.
      // (En RNW se pone en el nodo con un ref; aquí se comprueba el texto exportado. Playwright mira el atributo.)
      expect(AYUDA_TECLADO).toMatch(/^Usa las flechas izquierda y derecha/);
      // Las zonas táctiles no son paradas de Tab: el teclado usa las flechas.
      expect(screen.getByLabelText('Abrir sesión del 12 de noviembre').props.tabIndex).toBe(-1);
    });
  });
});
