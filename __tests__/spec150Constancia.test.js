/**
 * Spec 150: «Tu constancia» en Inicio. CA-1 (mapa 7 × 8 y días activos), CA-2 (estado vacío), CA-3 (abre el mapa
 * de calor), CA-4 (resumen accesible, fechas locales) y CA-5 (conteo de días activos). Spec 099: sin consecutivos.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import TarjetaConstancia, { TEXTO_CONSTANCIA_VACIA } from '../src/components/inicio/TarjetaConstancia';
import {
  celdasConstancia,
  diasActivosEnCeldas,
  resumenAccesibleConstancia,
  textoDiasActivosSemanas,
  textoDiasActivosVentana,
} from '../src/utils/constancia';
import { sumarDias } from '../src/utils/tendenciaPeso';

const HOY = '2026-12-02'; // miércoles
const dias = (desde, n) => Array.from({ length: n }, (_, i) => sumarDias(desde, -i));

describe('Spec 150 · lógica', () => {
  it('CA-1: 56 celdas de lunes a domingo, terminando en la semana de hoy, con fechas locales', () => {
    const celdas = celdasConstancia([HOY, '2026-11-30', '2026-10-01'], HOY);
    expect(celdas).toHaveLength(56);
    expect(celdas[0].fecha).toBe('2026-10-12'); // lunes, 7 semanas antes del lunes 30-11
    expect(celdas[49].fecha).toBe('2026-11-30');
    expect(celdas[55].fecha).toBe('2026-12-06');
    expect(celdas.filter((c) => c.activo).map((c) => c.fecha)).toEqual(['2026-11-30', HOY]);
    expect(celdas.filter((c) => c.futuro).map((c) => c.fecha)).toEqual(['2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    // Cambio de mes y de año sin desfase (nada de UTC).
    const enero = celdasConstancia([], '2027-01-03');
    expect(enero[55].fecha).toBe('2027-01-03');
    expect(enero[0].fecha).toBe('2026-11-09');
    expect(celdasConstancia([], 'no-fecha')).toEqual([]);
  });

  it('CA-5: cuenta días activos (ventana de 14 y 8 semanas), sin mirar si fueron consecutivos', () => {
    const fechas = [HOY, sumarDias(HOY, -2), sumarDias(HOY, -4), '2026-10-12', '2026-10-11', sumarDias(HOY, 1)];
    expect(textoDiasActivosVentana(fechas, HOY, '2026-01-01')).toBe('3 de 14 días activos');
    expect(diasActivosEnCeldas(celdasConstancia(fechas, HOY))).toBe(4); // 10-11 cae fuera; el futuro no cuenta
    expect(textoDiasActivosSemanas(4)).toBe('4 días activos en 8 semanas');
    expect(textoDiasActivosSemanas(1)).toBe('1 día activo en 8 semanas');
    // Sin historial previo, la ventana empieza el primer día activo.
    expect(textoDiasActivosVentana([sumarDias(HOY, -1), HOY], HOY)).toBe('2 días activos'); // Spec 282 (CA-3): sin «de N» con la ventana corta
    expect(textoDiasActivosVentana([], HOY)).toBeNull();
  });

  it('CA-4: resumen accesible con días activos, nunca consecutivos', () => {
    const fechas = [...dias(HOY, 5), '2026-11-24', '2026-11-22', '2026-11-21', '2026-11-20', '2026-11-01'];
    expect(resumenAccesibleConstancia(fechas, HOY, '2026-01-01')).toBe(
      'Activo 9 de los últimos 14 días, 10 días activos en 8 semanas'
    );
  });
});

describe('Spec 150 · tarjeta', () => {
  it('CA-1 y CA-3: días activos en grande, mapa compacto y tocar abre el mapa de calor', async () => {
    const onAbrir = jest.fn();
    await render(<TarjetaConstancia fechas={dias(HOY, 5)} hoy={HOY} primera="2026-01-01" onAbrir={onAbrir} />);
    expect(screen.getByTestId('dias-activos-constancia')).toHaveTextContent(/5 de 14\sdías activos/);
    // Spec 182: la línea «N días activos en 8 semanas» ya no se ve (solo en el nombre accesible).
    expect(screen.queryByText(/días activos en 8\ssemanas/)).toBeNull();
    expect(screen.getByTestId('mapa-constancia', { includeHiddenElements: true })).toBeTruthy();
    const tarjeta = screen.getByTestId('tarjeta-constancia');
    expect(tarjeta.props.accessibilityLabel).toBe(
      'Tu constancia. Activo 5 de los últimos 14 días, 5 días activos en 8 semanas. Abrir el mapa de calor'
    );
    await fireEvent.press(tarjeta);
    expect(onAbrir).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(TEXTO_CONSTANCIA_VACIA)).toBeNull();
  });

  it('CA-2 (Spec 164, CA-1): con 0 días activos, solo título y frase, sin botón propio ni mapa', async () => {
    const onAbrir = jest.fn();
    await render(<TarjetaConstancia fechas={[]} hoy={HOY} onAbrir={onAbrir} />);
    expect(screen.getByText(TEXTO_CONSTANCIA_VACIA)).toBeTruthy();
    expect(screen.queryByTestId('mapa-constancia', { includeHiddenElements: true })).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(onAbrir).not.toHaveBeenCalled();
  });

  it('Spec 182: con actividad en 8 semanas pero no en 14 días, la cifra es la de 8 semanas', async () => {
    await render(<TarjetaConstancia fechas={[sumarDias(HOY, -20), sumarDias(HOY, -30)]} hoy={HOY} primera="2026-01-01" />);
    expect(screen.queryByTestId('dias-activos-constancia')).toBeNull();
    expect(screen.getByText(/2\sdías activos en 8\ssemanas/)).toBeTruthy();
  });
});
