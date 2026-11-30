/**
 * Spec 141: la tira de días va de lunes a domingo en todas las pestañas.
 * Funciones puras con fechas fijas y render del selector con reloj fijo (miércoles 2/12/2026 o domingo 29/11/2026).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import NutricionView from '../src/components/NutricionView';
import SelectorSemanal from '../src/components/SelectorSemanal';
import { etiquetaDiaSelector, etiquetaFecha } from '../src/utils/etiquetasFecha';
import { sumarDias } from '../src/utils/tendenciaPeso';
import {
  diaMasRecienteDeSemana,
  diasDeVentana,
  fechaPermitida,
  lunesDe,
  MAX_SEMANAS_ATRAS,
  semanasAtras,
  textoRango,
} from '../src/utils/semanasNavegables';

jest.mock('../src/services/haptics', () => ({
  ...jest.requireActual('../src/services/haptics'),
  vibrarSeleccionBascula: jest.fn(),
}));
const haptics = require('../src/services/haptics');

const MIERCOLES = '2026-12-02';
const DOMINGO = '2026-11-29';
const semana = (lunes) => Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
const relojEn = (anio, mes, dia) =>
  jest.useFakeTimers({ now: new Date(anio, mes, dia, 12), doNotFake: ['nextTick', 'queueMicrotask'] });
const fechasRadios = () => screen.getAllByRole('radio').map((r) => r.props.accessibilityLabel.split(',')[0]);
const legibles = (fechas) => fechas.map((f) => etiquetaFecha(f, { conAnio: false }));

afterEach(() => {
  jest.useRealTimers();
  jest.clearAllMocks();
});

describe('Funciones puras', () => {
  it('lunesDe: cualquier día de la semana da su lunes, también al cambiar de mes y de año', () => {
    expect(lunesDe('2026-11-30')).toBe('2026-11-30');
    expect(lunesDe(MIERCOLES)).toBe('2026-11-30');
    expect(lunesDe('2026-12-06')).toBe('2026-11-30');
    expect(lunesDe(DOMINGO)).toBe('2026-11-23');
    expect(lunesDe('2027-01-03')).toBe('2026-12-28');
    expect(lunesDe('2026-03-01')).toBe('2026-02-23');
  });

  it('CA-1: con hoy miércoles 2/12 la ventana va del lunes 30/11 al domingo 6/12', () => {
    expect(diasDeVentana(MIERCOLES, 0)).toEqual(semana('2026-11-30'));
    expect(textoRango(diasDeVentana(MIERCOLES, 0), MIERCOLES)).toBe('30 nov – 6 dic');
  });

  it('CA-3: con hoy domingo la ventana termina hoy', () => {
    expect(diasDeVentana(DOMINGO, 0)).toEqual(semana('2026-11-23'));
  });

  it('CA-5: un día de hace 3 semanas cae en su semana de lunes a domingo', () => {
    expect(semanasAtras('2026-11-11', MIERCOLES)).toBe(3);
    expect(diasDeVentana(MIERCOLES, 3)).toEqual(semana('2026-11-09'));
    // El lunes de la semana actual es k = 0; el domingo anterior, k = 1.
    expect(semanasAtras('2026-11-30', MIERCOLES)).toBe(0);
    expect(semanasAtras(DOMINGO, MIERCOLES)).toBe(1);
    expect(semanasAtras('2026-12-03', MIERCOLES)).toBe(0);
  });

  it('CA-6: el límite son 52 semanas completas desde el lunes de hoy', () => {
    const lunesLimite = sumarDias('2026-11-30', -7 * MAX_SEMANAS_ATRAS);
    expect(semanasAtras(lunesLimite, MIERCOLES)).toBe(52);
    expect(semanasAtras(sumarDias(lunesLimite, -1), MIERCOLES)).toBe(52);
    expect(fechaPermitida(lunesLimite, MIERCOLES)).toBe(true);
    expect(fechaPermitida(sumarDias(lunesLimite, -1), MIERCOLES)).toBe(false);
    expect(fechaPermitida('2026-12-03', MIERCOLES)).toBe(false);
    expect(diasDeVentana(MIERCOLES, 99)).toEqual(semana(lunesLimite));
  });

  it('CA-7: el cambio de año sale bien (29 dic – 4 ene y 28 dic – 3 ene)', () => {
    expect(diasDeVentana('2026-01-01', 0)).toEqual([
      '2025-12-29',
      '2025-12-30',
      '2025-12-31',
      '2026-01-01',
      '2026-01-02',
      '2026-01-03',
      '2026-01-04',
    ]);
    expect(diasDeVentana('2027-01-02', 1)).toEqual(semana('2026-12-21'));
    expect(diasDeVentana('2027-01-02', 0)).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
    expect(semanasAtras('2026-12-27', '2027-01-02')).toBe(1);
  });

  it('diaMasRecienteDeSemana: hoy en la semana actual y el domingo en las pasadas', () => {
    expect(diaMasRecienteDeSemana(MIERCOLES, 0)).toBe(MIERCOLES);
    expect(diaMasRecienteDeSemana(MIERCOLES, 1)).toBe(DOMINGO);
    expect(diaMasRecienteDeSemana(MIERCOLES, 3)).toBe('2026-11-15');
    expect(diaMasRecienteDeSemana('2027-01-02', 1)).toBe('2026-12-27');
  });

  it('etiquetaDiaSelector añade «todavía no llega» a los días futuros', () => {
    expect(etiquetaDiaSelector({ fecha: '2026-12-05', futuro: true })).toBe('sábado 5 de diciembre, todavía no llega');
    expect(etiquetaDiaSelector({ fecha: '2026-12-05' })).toBe('sábado 5 de diciembre');
  });
});

describe('Selector con hoy = miércoles 2/12/2026', () => {
  beforeEach(() => relojEn(2026, 11, 2));

  it('CA-1: la tira va del L 30 nov al D 6 dic y J, V, S y D salen apagados sin punto de actividad', async () => {
    await render(
      <SelectorSemanal
        navegable
        fechaSeleccionada={MIERCOLES}
        onSeleccionarFecha={jest.fn()}
        diasConActividad={['2026-11-30', '2026-12-05']}
      />
    );
    expect(fechasRadios()).toEqual(legibles(semana('2026-11-30')));
    expect(screen.getByText('30 nov – 6 dic')).toBeTruthy();
    const radios = screen.getAllByRole('radio');
    radios.slice(0, 3).forEach((r) => expect(r).not.toBeDisabled());
    radios.slice(3).forEach((r) => {
      expect(r).toBeDisabled();
      expect(r.props.accessibilityLabel).toMatch(/, todavía no llega$/);
    });
    expect(radios[0].props.accessibilityLabel).toBe('lunes 30 de noviembre, con actividad');
    expect(radios[5].props.accessibilityLabel).toBe('sábado 5 de diciembre, todavía no llega');
    expect(radios[2]).toBeChecked();
  });

  it('CA-2: tocar un día futuro no cambia el día elegido ni vibra', async () => {
    const onSeleccionar = jest.fn();
    await render(<SelectorSemanal navegable fechaSeleccionada={MIERCOLES} onSeleccionarFecha={onSeleccionar} />);
    const radios = screen.getAllByRole('radio');
    await fireEvent.press(radios[4]);
    expect(onSeleccionar).not.toHaveBeenCalled();
    expect(haptics.vibrarSeleccionBascula).not.toHaveBeenCalled();
    // Un día pasado sí se elige y vibra.
    await fireEvent.press(radios[0]);
    expect(onSeleccionar).toHaveBeenCalledWith('2026-11-30');
    expect(haptics.vibrarSeleccionBascula).toHaveBeenCalledTimes(1);
  });

  it('CA-4: «Semana anterior» elige el domingo previo y «Semana siguiente» vuelve a hoy', async () => {
    const onSeleccionar = jest.fn();
    const { rerender } = await render(
      <SelectorSemanal navegable fechaSeleccionada={MIERCOLES} onSeleccionarFecha={onSeleccionar} />
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Semana anterior' }));
    expect(onSeleccionar).toHaveBeenLastCalledWith(DOMINGO);

    await rerender(<SelectorSemanal navegable fechaSeleccionada={DOMINGO} onSeleccionarFecha={onSeleccionar} />);
    expect(fechasRadios()).toEqual(legibles(semana('2026-11-23')));
    expect(screen.getAllByRole('radio')[6]).toBeChecked();
    screen.getAllByRole('radio').forEach((r) => expect(r).not.toBeDisabled());
    await fireEvent.press(screen.getByRole('button', { name: 'Semana siguiente' }));
    expect(onSeleccionar).toHaveBeenLastCalledWith(MIERCOLES);
  });

  it('CA-5: con un día de hace 3 semanas la tira muestra su semana de lunes a domingo', async () => {
    await render(<SelectorSemanal navegable fechaSeleccionada="2026-11-11" onSeleccionarFecha={jest.fn()} />);
    expect(fechasRadios()).toEqual(legibles(semana('2026-11-09')));
    expect(screen.getAllByRole('radio')[2]).toBeChecked();
  });

  it('CA-6: «Semana anterior» se apaga a 52 semanas', async () => {
    const onSeleccionar = jest.fn();
    const fecha = sumarDias('2026-11-30', -7 * 52);
    await render(<SelectorSemanal navegable fechaSeleccionada={fecha} onSeleccionarFecha={onSeleccionar} />);
    const anterior = screen.getByRole('button', { name: 'Semana anterior' });
    expect(anterior).toBeDisabled();
    await fireEvent.press(anterior);
    expect(onSeleccionar).not.toHaveBeenCalled();
  });

  it('CA-10: un día futuro que llega por prop nunca sale marcado como elegido', async () => {
    await render(<SelectorSemanal navegable fechaSeleccionada="2026-12-05" onSeleccionarFecha={jest.fn()} />);
    expect(fechasRadios()).toEqual(legibles(semana('2026-11-30')));
    screen.getAllByRole('radio').forEach((r) => expect(r).not.toBeChecked());
  });
});

describe('Selector con hoy = domingo 29/11/2026', () => {
  beforeEach(() => relojEn(2026, 10, 29));

  it('CA-3: la tira va del lunes a hoy y no hay días apagados', async () => {
    await render(<SelectorSemanal fechaSeleccionada={DOMINGO} onSeleccionarFecha={jest.fn()} />);
    expect(fechasRadios()).toEqual(legibles(semana('2026-11-23')));
    screen.getAllByRole('radio').forEach((r) => {
      expect(r).not.toBeDisabled();
      expect(r.props.accessibilityLabel).not.toMatch(/todavía no llega/);
    });
    expect(screen.getAllByRole('radio')[6]).toBeChecked();
  });
});

describe('CA-9: Nutrición el lunes 30/11/2026', () => {
  beforeEach(() => relojEn(2026, 10, 30));

  it('se puede ir a la semana anterior y elegir el domingo', async () => {
    const perfil = { sexo: 'Hombre', pesoKgActual: 80, alturaCm: 180, fechaNacimiento: '1996-01-01', objetivo: 'Mantenimiento' };
    await render(<NutricionView perfilUsuario={perfil} />);
    await act(async () => {});
    expect(fechasRadios()).toEqual(legibles(semana('2026-11-30')));
    await fireEvent.press(screen.getByRole('button', { name: 'Semana anterior' }));
    expect(fechasRadios()).toEqual(legibles(semana('2026-11-23')));
    const domingo = screen.getAllByRole('radio')[6];
    expect(domingo.props.accessibilityLabel.startsWith('domingo 29 de noviembre')).toBe(true);
    expect(domingo).toBeChecked();
  });
});
