/**
 * Spec 110 (RF-5, CA-5): los días con actividad llevan el borde de actividad; hoy con actividad se ve
 * distinto de hoy sin actividad; la leyenda muestra el mismo borde en los niveles 1 a 4.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import HeatmapDayCell from '../src/components/heatmap/HeatmapDayCell';
import LeyendaNiveles from '../src/components/heatmap/LeyendaNiveles';
import { TOKENS } from '../src/theme/tokens';
import { contraste } from '../src/utils/contraste';

const C = TOKENS.colors;
const HOY = '2026-11-29';
const estilo = (nodo) => StyleSheet.flatten(nodo.props.style);

describe('celdas del mapa', () => {
  test('una celda de nivel 1 lleva el borde de actividad y una de nivel 0 no', async () => {
    await render(
      <>
        <HeatmapDayCell fechaStr="2026-11-10" dia={10} nivelColor={1} tamanoGrande onPress={jest.fn()} />
        <HeatmapDayCell fechaStr="2026-11-11" dia={11} nivelColor={0} tamanoGrande onPress={jest.fn()} />
      </>
    );
    const [uno, cero] = screen.getAllByRole('button');
    expect(estilo(uno).borderColor).toBe(C.heatmap.bordeActividad);
    expect(contraste(estilo(uno).borderColor, estilo(cero).backgroundColor)).toBeGreaterThanOrEqual(3);
    expect(estilo(cero).borderColor).toBe(C.borderControl);
    expect(estilo(cero).borderColor).not.toBe(C.heatmap.bordeActividad);
  });

  test.each([2, 3, 4])('nivel %i también lleva el borde de actividad', async (nivel) => {
    await render(<HeatmapDayCell fechaStr="2026-11-10" dia={10} nivelColor={nivel} onPress={jest.fn()} />);
    expect(estilo(screen.getByRole('button')).borderColor).toBe(C.heatmap.bordeActividad);
  });

  test('hoy con actividad conserva el borde de foco y suma un anillo interior con el borde de actividad', async () => {
    await render(<HeatmapDayCell fechaStr={HOY} dia={29} nivelColor={1} isToday tamanoGrande onPress={jest.fn()} />);
    expect(estilo(screen.getByRole('button')).borderColor).toBe(C.borderFocus);
    const anillo = screen.getByTestId('anillo-actividad-hoy', { includeHiddenElements: true });
    expect(estilo(anillo).borderColor).toBe(C.heatmap.bordeActividad);
  });

  test('hoy sin actividad: borde de foco y sin anillo', async () => {
    await render(<HeatmapDayCell fechaStr={HOY} dia={29} nivelColor={0} isToday tamanoGrande onPress={jest.fn()} />);
    expect(estilo(screen.getByRole('button')).borderColor).toBe(C.borderFocus);
    expect(screen.queryByTestId('anillo-actividad-hoy', { includeHiddenElements: true })).toBeNull();
  });

  test('un día futuro no lleva anillo', async () => {
    await render(<HeatmapDayCell fechaStr="2026-11-30" dia={30} nivelColor={2} isToday isFuture onPress={jest.fn()} />);
    expect(screen.queryByTestId('anillo-actividad-hoy', { includeHiddenElements: true })).toBeNull();
  });
});

describe('leyenda', () => {
  test('los cuadros de los niveles 1 a 4 llevan el borde de actividad; el 0, el gris', async () => {
    await render(<LeyendaNiveles />);
    const borde = (n) => estilo(screen.getByTestId(`leyenda-cuadro-${n}`, { includeHiddenElements: true })).borderColor;
    expect(borde(0)).toBe(C.borderControl);
    [1, 2, 3, 4].forEach((n) => expect(borde(n)).toBe(C.heatmap.bordeActividad));
  });
});
