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
    await render(<BarraNavegacionInferior vistaActiva="nutricion" onCambiarVista={onCambiar} />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(5);
    expect(screen.getByRole('tab', { name: 'Nutrición' })).toBeSelected();
    expect(screen.getByRole('tab', { name: 'Inicio' })).not.toBeSelected();
    await fireEvent.press(screen.getByRole('tab', { name: 'Estudio' }));
    expect(onCambiar).toHaveBeenCalledWith('estudio');
    // Pulsar la pestaña activa no hace nada.
    await fireEvent.press(screen.getByRole('tab', { name: 'Nutrición' }));
    expect(onCambiar).toHaveBeenCalledTimes(1);
  });

  it('Spec 182: sin números de registros de hoy en las pestañas', async () => {
    await render(<BarraNavegacionInferior vistaActiva="bienvenida" onCambiarVista={() => {}} />);
    expect(screen.queryByText(/^\d+\+?$/)).toBeNull();
    expect(screen.getByRole('tab', { name: 'Entrenos' })).toBeTruthy();
  });

  it('una vista fuera de la barra (heatmap) resalta Inicio', async () => {
    await render(<BarraNavegacionInferior vistaActiva="heatmap" onCambiarVista={() => {}} />);
    expect(screen.getByRole('tab', { name: 'Inicio' })).toBeSelected();
  });

  it('altoBarraPestanas: borde, área útil y relleno inferior seguro', () => {
    expect(altoBarraPestanas(0)).toBe(77);
    expect(altoBarraPestanas(15)).toBe(77);
    expect(altoBarraPestanas(20)).toBe(82);
    expect(altoBarraPestanas(24)).toBe(86);
    expect(altoBarraPestanas(undefined)).toBe(77);
  });
});

// Spec 141: reloj fijo en domingo 29/11/2026, para que hoy sea el último día de la semana lunes-domingo.
const relojFijoDomingo = () => {
  beforeEach(() => jest.useFakeTimers({ now: new Date(2026, 10, 29, 12) }));
  afterEach(() => jest.useRealTimers());
};

describe('Tira semanal v2', () => {
  relojFijoDomingo();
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

describe('Spec 110 (RF-2): tira de días que se desplaza', () => {
  relojFijoDomingo();
  it('días de 36 px como mínimo (Spec 137; antes 40) dentro de un ScrollView horizontal, rango sin numberOfLines y el elegido centrado', async () => {
    const { ScrollView, StyleSheet } = require('react-native');
    const scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockImplementation(() => {});
    const hoy = obtenerFechaLocal();
    await render(<SelectorSemanal fechaSeleccionada={hoy} onSeleccionarFecha={jest.fn()} navegable />);
    const grupo = screen.getByLabelText('Día de la semana');
    expect(grupo.props.accessibilityRole).toBe('radiogroup');
    const scroll = screen.getByTestId('tira-dias');
    expect(scroll.props.horizontal).toBe(true);
    expect(StyleSheet.flatten(scroll.props.contentContainerStyle).flexGrow).toBe(1);
    const envoltorios = grupo.children.filter((n) => typeof n === 'object');
    expect(envoltorios).toHaveLength(7);
    envoltorios.forEach((n) => expect(StyleSheet.flatten(n.props.style).minWidth).toBe(36));
    const rango = screen.getByText(/ – /);
    expect(rango.props.numberOfLines).toBeUndefined();
    // El ScrollView mide 200 y cada día ~40 + 4 (mínimo 36 desde la Spec 137) de hueco: hoy (el último) se centra.
    await fireEvent(scroll, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 200, height: 60 } } });
    for (const [i, n] of envoltorios.entries()) {
      await fireEvent(n, 'layout', { nativeEvent: { layout: { x: i * 44, y: 0, width: 40, height: 56 } } });
    }
    expect(scrollTo).toHaveBeenLastCalledWith({ x: 6 * 44 + 20 - 100, y: 0, animated: false });
  });
});

describe('Spec 110 (RF-3, CA-3): Chip', () => {
  it('la etiqueta no lleva numberOfLines y puede encogerse y bajar de línea', async () => {
    const { StyleSheet } = require('react-native');
    const Chip = require('../src/components/base/Chip').default;
    await render(<Chip etiqueta="Una etiqueta larguísima de chip" onPress={jest.fn()} />);
    const texto = screen.getByText('Una etiqueta larguísima de chip');
    expect(texto.props.numberOfLines).toBeUndefined();
    expect(StyleSheet.flatten(texto.props.style)).toMatchObject({ flexShrink: 1, textAlign: 'center' });
  });
});

describe('Spec 110: Chip con `lineas`', () => {
  it('sin `lineas` no limita; con `lineas={2}` lleva numberOfLines 2', async () => {
    const Chip = require('../src/components/base/Chip').default;
    await render(<Chip etiqueta="Plato con un nombre muy largo" lineas={2} rol="button" onPress={jest.fn()} />);
    expect(screen.getByText('Plato con un nombre muy largo').props.numberOfLines).toBe(2);
  });
});
