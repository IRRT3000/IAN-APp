/**
 * «Tu año» (Spec 044, CA-1) y colores sueltos fuera de los tokens (CA-2).
 */
import '../test-utils/setupComponentes';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import HeatmapView from '../src/components/HeatmapView';

describe('CA-1: Tu año', () => {
  it('encabezado, volver y cifras; sin jerga', async () => {
    const onVolver = jest.fn();
    const resumen = {
      '2026-11-20': { hasWorkout: true, score: 1 },
      '2026-11-21': { isRestDay: true, score: 0.5 },
      '2026-11-22': { comidasCount: 2, score: 0.4 },
    };
    await render(<HeatmapView resumenAnual={resumen} anioSeleccionado={2026} fechaHoy="2026-11-28" onVolver={onVolver} />);
    expect(screen.getByRole('header', { name: 'Tu año' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Volver a Inicio' }));
    expect(onVolver).toHaveBeenCalled();
    expect(screen.getByLabelText('Días activos: 3')).toBeTruthy();
    expect(screen.getByLabelText('Días al 100 %: 1')).toBeTruthy();
    expect(screen.getByLabelText('Descansos: 1')).toBeTruthy();
    expect(screen.queryByText(/Heatmap Anual|HISTORIAL Y CONSISTENCIA|Vaso de Agua|Mapa de Consistencia/)).toBeNull();
  });

  it('sin onVolver no hay acción', async () => {
    await render(<HeatmapView resumenAnual={{}} anioSeleccionado={2026} fechaHoy="2026-11-28" />);
    expect(screen.queryByRole('button', { name: 'Volver a Inicio' })).toBeNull();
  });
});

describe('CA-2: sin hex ni rgba en los archivos de la Spec 044', () => {
  const archivos = [
    'PanelConfiguracionLateral.jsx',
    'heatmap/DaySummaryModal.jsx',
    'heatmap/HeatmapDayCell.jsx',
    'heatmap/MonthBlock.jsx',
    'heatmap/MapaCalorAnual.jsx',
    'HeatmapView.jsx',
    'onboarding/estilosParte1.js',
    'onboarding/estilosParte2.js',
    'cambioFisico/estilosParte1.js',
    'cambioFisico/estilosParte2.js',
    'CatalogoEjerciciosModal.jsx',
    'ModalAnalisisComida.jsx',
    'CalculadoraPesoModal.jsx',
    'nutricion/estilosFormulario.js',
    'entrenamientos/ModalProgresoEjercicio.jsx',
    'LiveModeModal.jsx',
  ];
  it.each(archivos)('%s', (rel) => {
    const codigo = fs
      .readFileSync(path.join(process.cwd(), 'src/components', rel), 'utf8')
      .replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
    expect(codigo.match(/#[0-9a-fA-F]{3,8}\b|rgba\(/g)).toBeNull();
  });
});

it('Spec 090: un día con solo ánimo o sueño cuenta como día activo', async () => {
  await render(
    <HeatmapView resumenAnual={{ '2026-03-10': { fecha: '2026-03-10', animo: 3, score: 0.17 } }} anioSeleccionado={2026} fechaHoy="2026-11-28" />
  );
  expect(screen.getByLabelText('Días activos: 1')).toBeTruthy();
});
