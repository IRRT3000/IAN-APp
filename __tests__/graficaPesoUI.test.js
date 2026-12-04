/**
 * Evolución del peso (Spec 032, CA-3). Spec 290: gráfica de línea SVG en lugar de barras.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import GraficaPeso, { MAX_PUNTOS_PESO, escalaConRangoMinimo } from '../src/components/cambioFisico/GraficaPeso';
import { barraLlevaFecha, pasoEtiquetas } from '../src/utils/ejeFechas';

const HOY = '2026-11-28';
const r = (fecha, pesoKg) => ({ id: fecha, fecha, pesoKg, creadoEn: 1 });

const TRES = [r('2026-09-15', 80.1), r('2026-11-10', 79), r('2026-11-27', 78.4)];

// Spec 290: coordenadas [x, y] de una línea de la gráfica (`Polyline` se pinta como un `Path` «M x y x y …»).
const coordenadas = (testID) => {
  const n = String(screen.getByTestId(testID, { includeHiddenElements: true }).props.d).replace('M', '').trim().split(/\s+/).map(Number);
  return Array.from({ length: n.length / 2 }, (_, i) => [n[2 * i], n[2 * i + 1]]);
};

describe('escalaConRangoMinimo (Spec 173, CA-2)', () => {
  it('amplía un rango menor de 4 kg alrededor del centro y deja igual uno mayor', () => {
    expect(escalaConRangoMinimo(57.5, 58)).toEqual({ min: 55.75, max: 59.75 });
    expect(escalaConRangoMinimo(70, 80)).toEqual({ min: 70, max: 80 });
  });
});

describe('GraficaPeso', () => {
  it('Spec 290: sin barras ni marcas de tendencia; dos líneas y un punto final', async () => {
    await render(<GraficaPeso registros={[r('2026-11-27', 50.1), r('2026-11-28', 50.4)]} hoy={HOY} />);
    expect(screen.queryAllByTestId(/^(barra|tendencia)-peso-/, { includeHiddenElements: true })).toHaveLength(0);
    expect(coordenadas('linea-peso-real')).toHaveLength(2);
    expect(coordenadas('linea-peso-tendencia')).toHaveLength(2);
    expect(screen.getByTestId('punto-peso-final', { includeHiddenElements: true })).toBeTruthy();
  });

  it('con 3 pesos en 90 días muestra el resumen accesible; Spec 173: 1,7 kg no llena toda la altura', async () => {
    await render(<GraficaPeso registros={TRES} hoy={HOY} />);
    expect(screen.getByRole('radio', { name: 'Últimos 90 días' })).toBeChecked();
    expect(screen.getByRole('image').props.accessibilityLabel.split('. Escala')[0]).toBe(
      'Peso en los últimos 90 días: de 80,1 a 78,4 kilos, 1,7 menos'
    );
    // En SVG la y crece hacia abajo: el peso más alto va más arriba, sin tocar los bordes del dibujo.
    const ys = coordenadas('linea-peso-real').map(([, y]) => y);
    expect(ys[0]).toBeLessThan(ys[2]);
    expect(ys[0]).toBeGreaterThan(8);
    expect(ys[2]).toBeLessThan(132);
    expect(screen.getByText('−1,7 kg')).toBeTruthy();
  });

  it('el radio de 30 días cambia aria-checked y el resumen', async () => {
    await render(<GraficaPeso registros={TRES} hoy={HOY} />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Últimos 30 días' }));
    expect(screen.getByRole('radio', { name: 'Últimos 30 días' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Últimos 90 días' })).not.toBeChecked();
    expect(screen.getByRole('image').props.accessibilityLabel.split('. Escala')[0]).toBe(
      'Peso en los últimos 30 días: de 79 a 78,4 kilos, 0,6 menos'
    );
  });

  // Spec 290 (CA-1): con un solo peso, la cifra es ese peso y pide otro día; sin gráfica ni rangos.
  it('con un solo punto muestra la cifra y no hay imagen', async () => {
    await render(<GraficaPeso registros={[r('2026-11-27', 78.4)]} hoy={HOY} />);
    expect(screen.getByLabelText('78,4 kg, Anota otro día para ver tu tendencia')).toBeTruthy();
    expect(screen.queryByRole('image')).toBeNull();
    expect(screen.queryByRole('radio')).toBeNull();
  });

  it('Spec 111, CA-8: con un solo punto de 251 kg la cifra es 251', async () => {
    await render(<GraficaPeso registros={[r('2026-11-27', 251)]} hoy={HOY} />);
    expect(screen.getByLabelText('251 kg, Anota otro día para ver tu tendencia')).toBeTruthy();
  });

  it('sin cambio dice que se mantiene y la línea va recta a media altura', async () => {
    await render(<GraficaPeso registros={[r('2026-11-20', 80), r('2026-11-27', 80)]} hoy={HOY} />);
    expect(screen.getByRole('image').props.accessibilityLabel.split('. Escala')[0]).toBe(
      'Peso en los últimos 90 días: se mantiene en 80 kilos'
    );
    const [[, y0], [, y1]] = coordenadas('linea-peso-real');
    expect(y0).toBe(y1);
    expect(y0).toBe(80); // Spec 312 (CA-8g): media altura de 160 (antes 140)
  });

  it('con 40 días seguidos en «Todo» hay 24 puntos y la gráfica es una sola imagen', async () => {
    const cuarenta = Array.from({ length: 40 }, (_, i) => {
      const d = new Date(2026, 9, 1 + i);
      const f = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      return r(f, 70 + i / 10);
    });
    await render(<GraficaPeso registros={cuarenta} hoy={HOY} />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Todo el historial' }));
    expect(coordenadas('linea-peso-real')).toHaveLength(MAX_PUNTOS_PESO);
    expect(screen.queryByTestId('linea-peso-real')).toBeNull();
    expect(screen.getByRole('image').props.accessibilityLabel.split('. Escala')[0]).toBe(
      'Peso en todo el historial: de 70 a 73,9 kilos, 3,9 más'
    );
  });

  it.each([24, 10, 7, 3])('con %i barras ninguna fecha cae a menos de un paso de otra', (total) => {
    [false, true].forEach((cruzaAnio) => {
      const paso = pasoEtiquetas(total, cruzaAnio);
      const conFecha = Array.from({ length: total }, (_, i) => i).filter((i) => barraLlevaFecha(i, total, paso));
      expect(conFecha[0]).toBe(0);
      expect(conFecha[conFecha.length - 1]).toBe(total - 1);
      conFecha.slice(1).forEach((i, k) => expect(i - conFecha[k]).toBeGreaterThanOrEqual(paso));
    });
  });

  it('las cifras se leen agrupadas', async () => {
    await render(<GraficaPeso registros={TRES} hoy={HOY} />);
    expect(screen.getByLabelText('Cambio: 1,7 kilos menos')).toBeTruthy();
    expect(screen.getByLabelText('Mínimo: 78,4 kilos')).toBeTruthy();
    expect(screen.getByLabelText('Máximo: 80,1 kilos')).toBeTruthy();
    expect(screen.queryByLabelText(/^Peso actual:/)).toBeNull();
  });
});
