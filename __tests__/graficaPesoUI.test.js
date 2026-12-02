/**
 * Tarjeta «Evolución del peso» (Spec 032, CA-3).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import GraficaPeso, { MAX_BARRAS_PESO, barraLlevaFecha, escalaConRangoMinimo, pasoEtiquetas } from '../src/components/cambioFisico/GraficaPeso';

const HOY = '2026-11-28';
const r = (fecha, pesoKg) => ({ id: fecha, fecha, pesoKg, creadoEn: 1 });

const TRES = [r('2026-09-15', 80.1), r('2026-11-10', 79), r('2026-11-27', 78.4)];

const alto = (testID) => {
  const estilo = [].concat(screen.getByTestId(testID, { includeHiddenElements: true }).props.style).flat();
  return Object.assign({}, ...estilo.filter(Boolean)).height;
};

describe('escalaConRangoMinimo (Spec 173, CA-2)', () => {
  it('amplía un rango menor de 4 kg alrededor del centro y deja igual uno mayor', () => {
    expect(escalaConRangoMinimo(57.5, 58)).toEqual({ min: 55.75, max: 59.75 });
    expect(escalaConRangoMinimo(70, 80)).toEqual({ min: 70, max: 80 });
  });
});

describe('GraficaPeso', () => {
  it('Spec 184: cada barra tiene un ancho máximo y va centrada (2 días no son dos bloques)', async () => {
    const { TOKENS } = require('../src/theme/tokens');
    await render(<GraficaPeso registros={[r('2026-11-27', 50.1), r('2026-11-28', 50.4)]} hoy={HOY} />);
    const estilo = Object.assign({}, ...[].concat(screen.getByTestId('barra-peso-0', { includeHiddenElements: true }).props.style).flat().filter(Boolean));
    expect(estilo.maxWidth).toBe(TOKENS.spacing.xxl);
    expect(estilo.alignSelf).toBe('center');
    const marca = Object.assign({}, ...[].concat(screen.getByTestId('tendencia-peso-0', { includeHiddenElements: true }).props.style).flat().filter(Boolean));
    expect(marca.maxWidth).toBe(TOKENS.spacing.xxl);
    expect(marca.left).toBeUndefined();
  });

  it('con 3 pesos en 90 días muestra el resumen accesible; Spec 173: 1,7 kg no llena toda la altura', async () => {
    await render(<GraficaPeso registros={TRES} hoy={HOY} />);
    expect(screen.getByRole('radio', { name: 'Últimos 90 días' })).toBeChecked();
    expect(screen.getByRole('image').props.accessibilityLabel.split('. Peso promedio')[0]).toBe(
      'Peso en los últimos 90 días: de 80,1 a 78,4 kilos, 1,7 menos'
    );
    expect(alto('barra-peso-0')).toBeGreaterThan(alto('barra-peso-2'));
    expect(alto('barra-peso-0')).toBeLessThan(120);
    expect(alto('barra-peso-2')).toBeGreaterThan(12);
    expect(screen.getByText('−1,7 kg')).toBeTruthy();
  });

  it('el radio de 30 días cambia aria-checked y el resumen', async () => {
    await render(<GraficaPeso registros={TRES} hoy={HOY} />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Últimos 30 días' }));
    expect(screen.getByRole('radio', { name: 'Últimos 30 días' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Últimos 90 días' })).not.toBeChecked();
    expect(screen.getByRole('image').props.accessibilityLabel.split('. Peso promedio')[0]).toBe(
      'Peso en los últimos 30 días: de 79 a 78,4 kilos, 0,6 menos'
    );
  });

  it('con un solo punto muestra la ayuda y no hay imagen', async () => {
    await render(<GraficaPeso registros={[r('2026-11-27', 78.4)]} hoy={HOY} />);
    expect(
      screen.getByText('Un registro en los últimos 90 días: 78,4 kg. Registra tu peso otro día para ver la evolución.')
    ).toBeTruthy();
    expect(screen.queryByRole('image')).toBeNull();
  });

  it('Spec 111, CA-8: con un solo punto de 251 kg el texto empieza por «Un registro»', async () => {
    await render(<GraficaPeso registros={[r('2026-11-27', 251)]} hoy={HOY} />);
    expect(
      screen.getByText('Un registro en los últimos 90 días: 251 kg. Registra tu peso otro día para ver la evolución.')
    ).toBeTruthy();
  });

  it('sin cambio dice que se mantiene y todas las barras miden 66', async () => {
    await render(<GraficaPeso registros={[r('2026-11-20', 80), r('2026-11-27', 80)]} hoy={HOY} />);
    expect(screen.getByRole('image').props.accessibilityLabel.split('. Peso promedio')[0]).toBe(
      'Peso en los últimos 90 días: se mantiene en 80 kilos'
    );
    expect(alto('barra-peso-0')).toBe(66);
    expect(alto('barra-peso-1')).toBe(66);
  });

  it('con 40 días seguidos en «Todo» hay 24 barras y no son accesibles', async () => {
    const cuarenta = Array.from({ length: 40 }, (_, i) => {
      const d = new Date(2026, 9, 1 + i);
      const f = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      return r(f, 70 + i / 10);
    });
    await render(<GraficaPeso registros={cuarenta} hoy={HOY} />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Todo el historial' }));
    expect(screen.getAllByTestId(/^barra-peso-/, { includeHiddenElements: true })).toHaveLength(MAX_BARRAS_PESO);
    expect(screen.queryAllByTestId(/^barra-peso-/)).toHaveLength(0);
    expect(screen.getByRole('image').props.accessibilityLabel.split('. Peso promedio')[0]).toBe(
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
    expect(screen.getByLabelText('Peso actual: 78,4 kilos')).toBeTruthy();
    expect(screen.getByLabelText('Cambio: 1,7 kilos menos')).toBeTruthy();
  });
});
