/**
 * Tira semanal con flechas de semana (Spec 098, CA-2 y CA-9 en los radios). HOY = 2026-11-29.
 * Spec 141: HOY es domingo, así que la semana lunes-domingo coincide con la ventana de antes; los días futuros
 * de una semana a medias se prueban en spec141SemanaLunes.test.js.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import SelectorSemanal from '../src/components/SelectorSemanal';
import { sumarDias } from '../src/utils/tendenciaPeso';
import { etiquetaFecha } from '../src/utils/etiquetasFecha';

const HOY = '2026-11-29';

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 10, 29, 10, 0, 0), doNotFake: ['nextTick', 'queueMicrotask'] });
});

afterEach(() => {
  jest.useRealTimers();
});

const fechasRadios = () =>
  screen.getAllByRole('radio').map((r) => r.props.accessibilityLabel.split(',')[0]);

describe('CA-2: sin navegable', () => {
  it('7 radios y ningún botón de semana', async () => {
    await render(<SelectorSemanal fechaSeleccionada={HOY} onSeleccionarFecha={jest.fn()} />);
    expect(screen.getAllByRole('radio')).toHaveLength(7);
    expect(screen.queryByRole('button', { name: 'Semana anterior' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Semana siguiente' })).toBeNull();
  });

  it('sin navegable, una fecha antigua no mueve la tira', async () => {
    await render(<SelectorSemanal fechaSeleccionada="2026-11-10" onSeleccionarFecha={jest.fn()} />);
    expect(fechasRadios()[6]).toBe(etiquetaFecha(HOY, { conAnio: false }));
  });
});

describe('CA-2: con navegable', () => {
  it('«Semana anterior» elige el día más reciente de la semana anterior', async () => {
    const onSeleccionar = jest.fn();
    await render(<SelectorSemanal navegable fechaSeleccionada={HOY} onSeleccionarFecha={onSeleccionar} />);
    expect(screen.getByText('23 – 29 nov')).toBeTruthy();
    expect(screen.getByLabelText('Del 23 al 29 de noviembre')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Semana anterior' }));
    expect(onSeleccionar).toHaveBeenCalledWith('2026-11-22');
  });

  it('con el 22 elegido los radios son del 16 al 22 y «Semana siguiente» vuelve a hoy', async () => {
    const onSeleccionar = jest.fn();
    await render(<SelectorSemanal navegable fechaSeleccionada="2026-11-22" onSeleccionarFecha={onSeleccionar} />);
    const esperadas = Array.from({ length: 7 }, (_, i) => etiquetaFecha(sumarDias('2026-11-16', i), { conAnio: false }));
    expect(fechasRadios()).toEqual(esperadas);
    expect(screen.getAllByRole('radio')[6]).toBeChecked();
    expect(screen.getByText('16 – 22 nov')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Semana siguiente' }));
    expect(onSeleccionar).toHaveBeenCalledWith(HOY);
  });

  it('con k = 0, «Semana siguiente» está desactivada', async () => {
    const onSeleccionar = jest.fn();
    await render(<SelectorSemanal navegable fechaSeleccionada={HOY} onSeleccionarFecha={onSeleccionar} />);
    const siguiente = screen.getByRole('button', { name: 'Semana siguiente' });
    expect(siguiente).toBeDisabled();
    await fireEvent.press(siguiente);
    expect(onSeleccionar).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Semana anterior' })).not.toBeDisabled();
  });

  it('con k = 52, «Semana anterior» está desactivada', async () => {
    const onSeleccionar = jest.fn();
    const fecha = sumarDias(HOY, -7 * 52);
    await render(<SelectorSemanal navegable fechaSeleccionada={fecha} onSeleccionarFecha={onSeleccionar} />);
    const anterior = screen.getByRole('button', { name: 'Semana anterior' });
    expect(anterior).toBeDisabled();
    await fireEvent.press(anterior);
    expect(onSeleccionar).not.toHaveBeenCalled();
    // Una ventana de otro año lleva el año en el rango.
    expect(screen.getByText(/2025$/)).toBeTruthy();
  });

  it('CA-9: ningún radio tiene una fecha posterior a hoy', async () => {
    await render(<SelectorSemanal navegable fechaSeleccionada="2026-12-05" onSeleccionarFecha={jest.fn()} />);
    expect(fechasRadios()[6]).toBe(etiquetaFecha(HOY, { conAnio: false }));
    expect(fechasRadios()).not.toContain(etiquetaFecha('2026-11-30', { conAnio: false }));
  });
});
