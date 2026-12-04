/**
 * Spec 190: «En tu rango» en calorías y leyenda de la tendencia de peso (CA-1 a CA-3).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { render, screen } from '@testing-library/react-native';
import Metrica from '../src/components/base/Metrica';
import GraficaPeso from '../src/components/cambioFisico/GraficaPeso';
import { GLOSARIO } from '../src/constants/glosario';

const HOY = '2026-11-28';
const r = (fecha, pesoKg) => ({ id: fecha, fecha, pesoKg, creadoEn: 1 });

describe('Spec 190', () => {
  test('CA-1: Metrica dice «Meta cumplida» por defecto y «En tu rango» si se pide', async () => {
    await render(<Metrica etiqueta="Agua" valor="2" unidad="L" cumplida />);
    expect(screen.getByText('Meta cumplida')).toBeTruthy();
    await render(<Metrica etiqueta="Calorías" valor="1720" unidad="kcal" cumplida textoCumplida="En tu rango" />);
    expect(screen.getByText('En tu rango')).toBeTruthy();
    expect(screen.getByLabelText('Calorías: 1720 kcal, en tu rango')).toBeTruthy();
  });

  // Spec 290: la línea «Tendencia: …» y la leyenda salen; la tendencia es la cifra principal y la línea gruesa,
  // y el lector la sigue oyendo en el nombre de la gráfica.
  test('CA-2 y CA-3: la tendencia se lee en la gráfica; el glosario usa el nombre nuevo', async () => {
    await render(<GraficaPeso registros={[r('2026-11-27', 84.6), r('2026-11-28', 83.8)]} hoy={HOY} />);
    expect(screen.getByRole('image').props.accessibilityLabel).toMatch(/\. Tendencia: .* kilos$/);
    // Spec 306 (CA-7): la tendencia vuelve a verse en su línea bajo la cifra del último peso.
    expect(screen.getByTestId('linea-tendencia').props.children).toMatch(/^Tendencia: .* kg$/);
    expect(screen.queryByText('Tendencia', { includeHiddenElements: true })).toBeNull();
    expect(GLOSARIO.find((t) => t.clave === 'peso-promedio').termino).toBe('Tendencia de peso');
  });
});
