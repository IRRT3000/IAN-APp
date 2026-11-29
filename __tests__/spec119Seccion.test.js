/**
 * Spec 119 (CA-4, CA-5): sección «Informe y hoja de cálculo» de Configuración.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as alertas from '../src/utils/alertUtils';
import * as accesibilidad from '../src/utils/accesibilidad';
import { mesesDisponibles } from '../src/utils/informeMes';
import * as fechas from '../src/utils/dateUtilsLocal';
import * as haptics from '../src/services/haptics';
import * as sonidos from '../src/services/sonidos';
import SeccionInforme, {
  TEXTO_ERROR_CSV,
  TEXTO_ERROR_INFORME,
  TEXTO_MES_VACIO,
} from '../src/components/configuracion/SeccionInforme';

jest.mock('../src/services/informe', () => {
  const real = jest.requireActual('../src/services/informe');
  return { ...real, compartirInforme: jest.fn(async () => {}), compartirCsv: jest.fn(async () => {}) };
});
const informe = require('../src/services/informe');

afterEach(() => {
  jest.restoreAllMocks();
  informe.compartirInforme.mockReset();
  informe.compartirCsv.mockReset();
});

describe('SeccionInforme', () => {
  test('12 meses en un radiogroup con nombre; el actual primero y marcado (CA-5)', async () => {
    await render(<SeccionInforme />);
    // INC-034: un View con rol solo es consultable por rol con `accessible`; se busca por nombre.
    expect(screen.getByLabelText('Mes del informe').props.accessibilityRole).toBe('radiogroup');
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(12);
    const meses = mesesDisponibles();
    expect(screen.getByRole('radio', { name: meses[0].etiqueta })).toBeChecked();
    expect(screen.getByRole('radio', { name: meses[1].etiqueta })).not.toBeChecked();
    expect(meses[0].etiqueta).toMatch(/^[a-z]+ de \d{4}$/);
  });

  test('elegir un mes y pulsar los botones llama al servicio con ese mes', async () => {
    const anuncio = jest.spyOn(accesibilidad, 'anunciar').mockImplementation(() => {});
    const meses = mesesDisponibles();
    await render(<SeccionInforme />);
    await fireEvent.press(screen.getByRole('radio', { name: meses[2].etiqueta }));
    expect(screen.getByRole('radio', { name: meses[2].etiqueta })).toBeChecked();
    await fireEvent.press(screen.getByRole('button', { name: 'Exportar a CSV' }));
    expect(informe.compartirCsv).toHaveBeenCalledWith(meses[2].clave);
    await fireEvent.press(screen.getByRole('button', { name: 'Informe del mes (PDF)' }));
    expect(informe.compartirInforme).toHaveBeenCalledWith(meses[2].clave);
    expect(anuncio).toHaveBeenCalledWith('Hoja de cálculo lista');
    expect(anuncio).toHaveBeenCalledWith('Informe del mes listo');
  });

  test('mes vacío: aviso «Este mes no tiene registros»', async () => {
    const alerta = jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
    informe.compartirInforme.mockRejectedValueOnce(new informe.ErrorMesVacio());
    await render(<SeccionInforme />);
    await fireEvent.press(screen.getByRole('button', { name: 'Informe del mes (PDF)' }));
    expect(alerta).toHaveBeenCalledWith(TEXTO_MES_VACIO, expect.any(String));
  });

  test('otro error: aviso de reintento según el botón, con háptico y sonido de error', async () => {
    const alerta = jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
    const error = jest.spyOn(haptics, 'vibrarError').mockImplementation(() => {});
    const sonido = jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
    informe.compartirCsv.mockRejectedValueOnce(new Error('disco lleno'));
    informe.compartirInforme.mockRejectedValueOnce(new Error('disco lleno'));
    await render(<SeccionInforme />);
    await fireEvent.press(screen.getByRole('button', { name: 'Exportar a CSV' }));
    expect(alerta).toHaveBeenLastCalledWith('Informe', TEXTO_ERROR_CSV);
    await fireEvent.press(screen.getByRole('button', { name: 'Informe del mes (PDF)' }));
    expect(alerta).toHaveBeenLastCalledWith('Informe', TEXTO_ERROR_INFORME);
    expect(error).toHaveBeenCalledTimes(2);
    expect(sonido).toHaveBeenCalledWith('error');
    expect(error.mock.invocationCallOrder[0]).toBeLessThan(alerta.mock.invocationCallOrder[0]);
  });

  test('éxito: háptico y sonido de éxito', async () => {
    const exito = jest.spyOn(haptics, 'vibrarExito').mockImplementation(() => {});
    const sonido = jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
    jest.spyOn(accesibilidad, 'anunciar').mockImplementation(() => {});
    await render(<SeccionInforme />);
    await fireEvent.press(screen.getByRole('button', { name: 'Exportar a CSV' }));
    expect(exito).toHaveBeenCalledTimes(1);
    expect(sonido).toHaveBeenCalledWith('exito');
  });

  test('un mes elegido que sale de la lista vuelve al mes actual', async () => {
    const hoy = jest.spyOn(fechas, 'obtenerFechaLocal').mockReturnValue('2026-11-29');
    await render(<SeccionInforme />);
    await fireEvent.press(screen.getByRole('radio', { name: 'diciembre de 2025' }));
    hoy.mockReturnValue('2027-01-05');
    await screen.rerender(<SeccionInforme />);
    expect(screen.queryByRole('radio', { name: 'diciembre de 2025' })).toBeNull();
    expect(screen.getByRole('radio', { name: 'enero de 2027' })).toBeChecked();
    await fireEvent.press(screen.getByRole('button', { name: 'Exportar a CSV' }));
    expect(informe.compartirCsv).toHaveBeenCalledWith('2027-01');
  });

  test('doble toque: una sola exportación y botones desactivados mientras tanto', async () => {
    let terminar;
    informe.compartirCsv.mockImplementationOnce(() => new Promise((r) => (terminar = r)));
    await render(<SeccionInforme />);
    const boton = screen.getByRole('button', { name: 'Exportar a CSV' });
    await fireEvent.press(boton);
    await fireEvent.press(boton);
    await fireEvent.press(screen.getByRole('button', { name: 'Informe del mes (PDF)' }));
    expect(informe.compartirCsv).toHaveBeenCalledTimes(1);
    expect(informe.compartirInforme).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Exportar a CSV' })).toBeDisabled();
    expect(screen.getByText('Preparando el archivo…')).toBeTruthy();
    await terminar();
    expect(await screen.findByRole('button', { name: 'Exportar a CSV' })).toBeEnabled();
  });
});
