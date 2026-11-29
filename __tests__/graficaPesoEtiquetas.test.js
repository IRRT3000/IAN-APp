/**
 * Spec 110 (RF-4, CA-4): fechas del eje que no se cortan ni se pisan y cifras en 2×2 cuando no caben 4.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import * as RN from 'react-native';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import GraficaPeso, {
  ANCHO_FECHA_EJE,
  anchoFechaEje,
  barraLlevaFecha,
  cadaCuantasFechas,
  columnasCifras,
  columnasQueCaben,
  columnasRangos,
  pasoEtiquetas,
} from '../src/components/cambioFisico/GraficaPeso';
import { fijarTamanoTexto } from '../src/utils/estadoPantalla';

const HOY = '2026-11-28';
const pad = (n) => String(n).padStart(2, '0');
const serie = (n, desde = new Date(2026, 9, 1)) =>
  Array.from({ length: n }, (_, i) => {
    const d = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate() + i);
    const f = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    return { id: f, fecha: f, pesoKg: 80 + i / 10, creadoEn: 1 };
  });

/** Intervalos [inicio, fin] de las fechas pintadas, como los coloca la gráfica (extremos hacia dentro). */
const intervalos = (total, ancho, escala, cruzaAnio) => {
  const paso = cadaCuantasFechas({ puntos: total, anchoGrafica: ancho, escala, cruzaAnio });
  const L = anchoFechaEje(cruzaAnio, escala);
  const columna = (ancho - 3 * (total - 1)) / total;
  return Array.from({ length: total }, (_, i) => i)
    .filter((i) => barraLlevaFecha(i, total, paso))
    .map((i) => {
      if (i === 0) return [0, L];
      if (i === total - 1) return [ancho - L, ancho];
      const centro = i * (columna + 3) + columna / 2;
      return [centro - L / 2, centro + L / 2];
    });
};

afterEach(() => {
  fijarTamanoTexto('normal');
  jest.restoreAllMocks();
});

describe('cadaCuantasFechas', () => {
  const ANCHOS = [121, 186, 246, 286, 316, 338];
  const casos = ANCHOS.flatMap((ancho) => [2, 3, 7, 12, 24].flatMap((total) => [1, 1.15, 1.3].flatMap((escala) => [false, true].map((c) => [ancho, total, escala, c]))));

  test.each(casos)('ancho %i, %i barras, escala %s, cruza año %s: ninguna fecha pisa a otra ni sale de la gráfica', (ancho, total, escala, cruzaAnio) => {
    const lista = intervalos(total, ancho, escala, cruzaAnio);
    expect(lista.length).toBeGreaterThanOrEqual(1);
    lista.forEach(([a, b]) => {
      expect(a).toBeGreaterThanOrEqual(-0.01);
      expect(b).toBeLessThanOrEqual(ancho + 0.01);
    });
    lista.slice(1).forEach(([a], k) => expect(a - lista[k][1]).toBeGreaterThanOrEqual(0));
  });

  test('nunca da más fechas que antes (pasoEtiquetas) y con sitio de sobra da el mismo paso', () => {
    expect(cadaCuantasFechas({ puntos: 24, anchoGrafica: 2000, escala: 1 })).toBe(pasoEtiquetas(24, false));
    expect(cadaCuantasFechas({ puntos: 24, anchoGrafica: 316, escala: 1 })).toBeGreaterThanOrEqual(pasoEtiquetas(24, false));
  });

  test('a 390 px con 24 barras el paso sigue en 5; con «Más grande» y a 320 px, más grande', () => {
    expect(cadaCuantasFechas({ puntos: 24, anchoGrafica: 316, escala: 1 })).toBe(5);
    expect(cadaCuantasFechas({ puntos: 24, anchoGrafica: 246, escala: 1.3 })).toBeGreaterThan(5);
  });

  test('la etiqueta mide 40 sin año y 48 con año, por la escala con tope 1,2', () => {
    expect(anchoFechaEje(false, 1)).toBe(ANCHO_FECHA_EJE.sinAnio);
    expect(anchoFechaEje(true, 1)).toBe(ANCHO_FECHA_EJE.conAnio);
    expect(anchoFechaEje(false, 1.4)).toBeCloseTo(48);
  });

  test('si ni la primera y la última caben juntas, solo va la primera', () => {
    expect(cadaCuantasFechas({ puntos: 10, anchoGrafica: 80, escala: 1 })).toBe(10);
    expect(intervalos(10, 80, 1, false)).toEqual([[0, 40]]);
  });

  test('sin ancho medido usa el paso de siempre; con 0 o 1 barras, 1', () => {
    expect(cadaCuantasFechas({ puntos: 24, anchoGrafica: 0 })).toBe(pasoEtiquetas(24, false));
    expect(cadaCuantasFechas({ puntos: 1, anchoGrafica: 300 })).toBe(1);
  });
});

describe('cifras y rangos', () => {
  test('columnasQueCaben elige 4, 2 o 1', () => {
    expect(columnasQueCaben({ ancho: 400, n: 4, minimo: 90, hueco: 8 })).toBe(4);
    expect(columnasQueCaben({ ancho: 300, n: 4, minimo: 90, hueco: 8 })).toBe(2);
    expect(columnasQueCaben({ ancho: 150, n: 4, minimo: 90, hueco: 8 })).toBe(1);
    expect(columnasQueCaben({ ancho: 0, n: 4, minimo: 90 })).toBe(4);
  });

  test('las cifras pasan a 2×2 a 390 px (ancho útil 316) y a una por fila a 195 px', () => {
    const valores = ['102,4 kg', '+5,8 kg', '96,6 kg', '102,5 kg'];
    expect(columnasCifras({ ancho: 900, escala: 1, valores })).toBe(4);
    expect(columnasCifras({ ancho: 316, escala: 1, valores })).toBe(2);
    expect(columnasCifras({ ancho: 121, escala: 1, valores })).toBe(1);
  });

  test('los rangos van en una fila a 390 px y en 2×2 a 195 px', () => {
    expect(columnasRangos({ ancho: 316, escala: 1 })).toBe(4);
    expect(columnasRangos({ ancho: 121, escala: 1 })).toBe(2);
  });
});

describe('GraficaPeso medida', () => {
  test('con el ancho de 195 px: cifras una por fila, rangos en 2×2, fechas con ancho fijo y sin adjustsFontSizeToFit', async () => {
    jest.spyOn(RN.Dimensions, 'get').mockReturnValue({ width: 195, height: 422, scale: 2, fontScale: 1 });
    await render(<GraficaPeso registros={serie(40)} hoy={HOY} />);
    await fireEvent(screen.getByTestId('tarjeta-grafica-peso'), 'layout', { nativeEvent: { layout: { width: 155, height: 400 } } });
    const cifra = screen.getByLabelText(/^Peso actual:/);
    expect(StyleSheet.flatten(cifra.props.style).flexBasis).toBe('100%');
    expect(StyleSheet.flatten(screen.getByRole('radio', { name: 'Últimos 90 días' }).props.style).flexBasis).toBe('45%');
    const fechas = screen.getAllByText(/^\d\d\/\d\d$/, { includeHiddenElements: true });
    expect(fechas.length).toBeGreaterThanOrEqual(1);
    fechas.forEach((f) => {
      const estilo = StyleSheet.flatten(f.props.style);
      expect(estilo.position).toBe('absolute');
      expect(estilo.width).toBe(ANCHO_FECHA_EJE.sinAnio);
      expect(estilo.maxWidth).toBe(ANCHO_FECHA_EJE.sinAnio);
    });
    screen.getAllByText(/ kg$/).forEach((t) => expect(t.props.adjustsFontSizeToFit).toBeUndefined());
  });

  test('a 900 px de ancho útil las cifras siguen en una fila de 4', async () => {
    jest.spyOn(RN.Dimensions, 'get').mockReturnValue({ width: 960, height: 900, scale: 2, fontScale: 1 });
    await render(<GraficaPeso registros={serie(10)} hoy={HOY} />);
    await fireEvent(screen.getByTestId('tarjeta-grafica-peso'), 'layout', { nativeEvent: { layout: { width: 934, height: 400 } } });
    expect(StyleSheet.flatten(screen.getByLabelText(/^Peso actual:/).props.style).flexBasis).toBe(0);
  });
});
