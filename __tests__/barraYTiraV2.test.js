/**
 * Barra de pestañas y tira semanal v2 (Spec 038, CA-4).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import BarraNavegacionInferior from '../src/components/BarraNavegacionInferior';
import SelectorSemanal from '../src/components/SelectorSemanal';
import { obtenerFechaLocal } from '../src/services/storage';
import { altoBarraPestanas } from '../src/utils/barraPestanas';

describe('Barra de pestañas v2', () => {
  it('tablist con 5 pestañas, aria-selected y cambio de vista', async () => {
    const onCambiar = jest.fn();
    await render(<BarraNavegacionInferior vistaActiva="nutricion" onCambiarVista={onCambiar} contadorComidasHoy={2} />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(5);
    expect(screen.getByRole('tab', { name: 'Nutrición, 2 registros hoy' })).toBeSelected();
    expect(screen.getByRole('tab', { name: 'Inicio' })).not.toBeSelected();
    await fireEvent.press(screen.getByRole('tab', { name: 'Estudio' }));
    expect(onCambiar).toHaveBeenCalledWith('estudio');
    // Pulsar la pestaña activa no hace nada.
    await fireEvent.press(screen.getByRole('tab', { name: 'Nutrición, 2 registros hoy' }));
    expect(onCambiar).toHaveBeenCalledTimes(1);
  });

  it('badge «9+» desde 10 y la etiqueta dice el número real', async () => {
    await render(<BarraNavegacionInferior vistaActiva="bienvenida" onCambiarVista={() => {}} contadorHoy={12} />);
    expect(screen.getByText('9+')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Entrenos, 12 registros hoy' })).toBeTruthy();
  });

  it('una vista fuera de la barra (heatmap) resalta Inicio', async () => {
    await render(<BarraNavegacionInferior vistaActiva="heatmap" onCambiarVista={() => {}} />);
    expect(screen.getByRole('tab', { name: 'Inicio' })).toBeSelected();
  });

  it('altoBarraPestanas: área útil + inset con mínimo 8', () => {
    expect(altoBarraPestanas(0)).toBe(64);
    expect(altoBarraPestanas(24)).toBe(80);
    expect(altoBarraPestanas(undefined)).toBe(64);
  });
});

describe('Tira semanal v2', () => {
  it('7 radios, aria-checked y sin «HOY» ni fecha corta', async () => {
    const hoy = obtenerFechaLocal();
    const onSeleccionar = jest.fn();
    await render(<SelectorSemanal fechaSeleccionada={hoy} onSeleccionarFecha={onSeleccionar} diasConActividad={[hoy]} />);
    const dias = screen.getAllByRole('radio');
    expect(dias).toHaveLength(7);
    expect(dias[6]).toBeChecked();
    expect(dias[0]).not.toBeChecked();
    expect(dias[6].props.accessibilityLabel).toMatch(/hoy/);
    expect(screen.queryByText('HOY')).toBeNull();
    expect(screen.queryByText(/^\d{2}\/\d{2}$/)).toBeNull();
    await fireEvent.press(dias[2]);
    expect(onSeleccionar).toHaveBeenCalledTimes(1);
    expect(onSeleccionar.mock.calls[0][0]).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
