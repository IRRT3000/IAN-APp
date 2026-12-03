/**
 * Spec 156: la constancia y las cifras de Inicio solo se mueven cuando cambian desde la última vez que se vieron
 * (memoria de la sesión). La celda de hoy se rellena (0.6 → 1, 250 ms) y la cifra cuenta (300 ms); los anillos
 * animan 600 ms la primera vista del día y 300 ms en un cambio; al reabrir sin cambios no anima nada; con
 * «Quitar animaciones» todo aparece en su valor final.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import { act, render, screen } from '@testing-library/react-native';
import * as Reanimated from 'react-native-reanimated';
import TarjetaConstancia, { MOVIMIENTO_CONSTANCIA } from '../src/components/inicio/TarjetaConstancia';
import AnillosDelDia, { DURACION_ANILLO_CAMBIO, DURACION_ANILLO_PRIMERA } from '../src/components/inicio/AnillosDelDia';
import AnilloProgreso from '../src/components/base/AnilloProgreso';
import { fijarQuitarAnimaciones } from '../src/utils/estadoPantalla';
import {
  claveDelDia,
  compararConVisto,
  guardar,
  leer,
  limpiarUltimosValores,
} from '../src/utils/ultimoValorVisto';
import { obtenerFechaLocal } from '../src/utils/dateUtilsLocal';

const HOY = '2026-12-01';
const PASADAS = ['2026-11-28', '2026-11-29'];
const CON_HOY = [...PASADAS, HOY];
// Spec 282 (CA-3): con 4 días de historial la ventana es corta y la cifra va sin «de N» («3 días activos»).

let tiempo;
beforeEach(() => {
  limpiarUltimosValores();
  tiempo = jest.spyOn(Reanimated, 'withTiming');
});
afterEach(() => {
  jest.restoreAllMocks();
  fijarQuitarAnimaciones(false);
});

const montar = async (elemento) => {
  const r = await render(elemento);
  await act(async () => {});
  return r;
};
const montarConstancia = (fechas) => montar(<TarjetaConstancia fechas={fechas} hoy={HOY} />);
// El mapa va oculto a la accesibilidad (Spec 150, CA-4): hay que incluir los elementos ocultos.
const OCULTOS = { includeHiddenElements: true };

const llamadasCon = (duracion) => tiempo.mock.calls.filter(([, cfg]) => cfg?.duration === duracion);

describe('último valor visto en memoria de la sesión', () => {
  it('distingue primera vista, cambio e igual, y la clave lleva la fecha local', () => {
    const clave = claveDelDia('x', HOY);
    expect(clave).toBe(`${HOY}|x`);
    expect(claveDelDia('x')).toBe(`${obtenerFechaLocal()}|x`);
    expect(compararConVisto(clave, 3).tipo).toBe('primera');
    guardar(clave, 3);
    expect(leer(clave)).toBe(3);
    expect(compararConVisto(clave, 3).tipo).toBe('igual');
    expect(compararConVisto(clave, 4)).toEqual({ clave, valor: 4, previo: 3, tipo: 'cambio' });
    // Otro día, otra clave: vuelve a ser la primera vista.
    expect(compararConVisto(claveDelDia('x', '2026-12-02'), 3).tipo).toBe('primera');
  });
});

describe('CA-1 y CA-2: Tu constancia', () => {
  it('la primera vista del día no anima la celda ni la cifra', async () => {
    await montarConstancia(CON_HOY);
    expect(screen.queryByTestId('celda-hoy-animada', OCULTOS)).toBeNull();
    expect(screen.getByTestId('dias-activos-constancia').props.children).toBe('3 días activos');
  });

  it('al volverse activo hoy, la celda se rellena en 250 ms y la cifra cuenta desde el valor visto en 300 ms', async () => {
    const r = await montarConstancia(PASADAS);
    expect(screen.getByTestId('dias-activos-constancia').props.children).toBe('2 días activos');
    await r.unmount();
    tiempo.mockClear();

    await montarConstancia(CON_HOY);
    expect(screen.getByTestId('celda-hoy-animada', OCULTOS)).toBeTruthy();
    // Antes de contar se ve el valor anterior; la etiqueta accesible ya lleva el final.
    expect(screen.getByTestId('dias-activos-constancia').props.children).toBe('2 días activos');
    expect(screen.getByLabelText('3 días activos')).toBeTruthy();
    expect(tiempo).toHaveBeenCalledWith(1, expect.objectContaining({ duration: MOVIMIENTO_CONSTANCIA.celdaMs }));
    expect(tiempo).toHaveBeenCalledWith(3, expect.objectContaining({ duration: MOVIMIENTO_CONSTANCIA.cifraMs }));
    expect(MOVIMIENTO_CONSTANCIA).toEqual({ celdaMs: 250, escalaInicial: 0.6, cifraMs: 300 });
  });

  it('también anima si el cambio llega con la tarjeta montada', async () => {
    const r = await montarConstancia(PASADAS);
    await r.rerender(<TarjetaConstancia fechas={CON_HOY} hoy={HOY} />);
    await act(async () => {});
    expect(screen.getByTestId('celda-hoy-animada', OCULTOS)).toBeTruthy();
  });

  it('al reabrir sin cambios no anima nada', async () => {
    const r = await montarConstancia(PASADAS);
    await r.unmount();
    const r2 = await montarConstancia(CON_HOY);
    await r2.unmount();
    tiempo.mockClear();

    await montarConstancia(CON_HOY);
    expect(screen.queryByTestId('celda-hoy-animada', OCULTOS)).toBeNull();
    expect(screen.getByTestId('dias-activos-constancia').props.children).toBe('3 días activos');
    expect(llamadasCon(MOVIMIENTO_CONSTANCIA.celdaMs)).toHaveLength(0);
  });
});

describe('CA-3: anillos de Inicio', () => {
  const anillo = (valor) => [{ clave: 'agua', valor, meta: 2000, cifra: valor, etiqueta: 'Agua', icono: 'droplet' }];

  it('la primera vista del día se llena en 600 ms; tras un registro, 300 ms; sin cambios, sin animar', async () => {
    const r = await montar(<AnillosDelDia anillos={anillo(500)} />);
    expect(tiempo).toHaveBeenCalledWith(0.25, expect.objectContaining({ duration: DURACION_ANILLO_PRIMERA }));
    await r.unmount();
    tiempo.mockClear();

    const r2 = await montar(<AnillosDelDia anillos={anillo(1000)} />);
    expect(tiempo).toHaveBeenCalledWith(0.5, expect.objectContaining({ duration: DURACION_ANILLO_CAMBIO }));
    expect(tiempo).toHaveBeenCalledWith(1000, expect.objectContaining({ duration: DURACION_ANILLO_CAMBIO }));
    // La cifra arranca en el valor visto (500), no en 0.
    expect(screen.getByText('500')).toBeTruthy();
    await r2.unmount();

    await montar(<AnillosDelDia anillos={anillo(1000)} />);
    expect(screen.getByText('1000')).toBeTruthy();
    expect(DURACION_ANILLO_PRIMERA).toBeLessThanOrEqual(600);
    expect(DURACION_ANILLO_CAMBIO).toBeLessThanOrEqual(300);
  });

  it('al remontar Inicio antes de cargar (0) y luego con el valor real visto, no baja a 0 ni anima', async () => {
    const conCarga = (valor, listo) => [{ ...anillo(valor)[0], listo }];
    // Primera vista del día: espera en 0 sin guardar y, al cargar, se llena en 600 ms.
    const r = await montar(<AnillosDelDia anillos={conCarga(0, false)} />);
    await r.rerender(<AnillosDelDia anillos={conCarga(500, true)} />);
    await act(async () => {});
    expect(tiempo).toHaveBeenCalledWith(0.25, expect.objectContaining({ duration: DURACION_ANILLO_PRIMERA }));
    await r.unmount();
    tiempo.mockClear();

    // Otra visita: los datos arrancan en 0 hasta cargar; se pinta lo último visto y no se mueve nada.
    const r2 = await montar(<AnillosDelDia anillos={conCarga(0, false)} />);
    expect(screen.getByText('500')).toBeTruthy();
    expect(tiempo).not.toHaveBeenCalledWith(0, expect.anything());
    tiempo.mockClear();
    await r2.rerender(<AnillosDelDia anillos={conCarga(500, true)} />);
    await act(async () => {});
    // Ningún movimiento: a lo sumo se reafirma el mismo destino (0.25 del anillo, 500 de la cifra) en 300 ms.
    expect(tiempo).not.toHaveBeenCalledWith(0, expect.anything());
    expect(llamadasCon(DURACION_ANILLO_PRIMERA)).toHaveLength(0);
    tiempo.mock.calls.forEach(([destino]) => expect([0.25, 500]).toContain(destino));
    expect(screen.getByText('500')).toBeTruthy();
  });

  it('Tu constancia: sin agua/check-in cargados no compara ni guarda; al cargar igual que antes, no anima', async () => {
    const r = await montarConstancia(CON_HOY);
    await r.unmount();
    tiempo.mockClear();
    const r2 = await montar(<TarjetaConstancia fechas={PASADAS} hoy={HOY} listo={false} />);
    expect(screen.getByTestId('dias-activos-constancia').props.children).toBe('3 días activos');
    await r2.rerender(<TarjetaConstancia fechas={CON_HOY} hoy={HOY} listo />);
    await act(async () => {});
    expect(screen.queryByTestId('celda-hoy-animada', OCULTOS)).toBeNull();
    expect(screen.getByTestId('dias-activos-constancia').props.children).toBe('3 días activos');
    expect(llamadasCon(MOVIMIENTO_CONSTANCIA.celdaMs)).toHaveLength(0);
    expect(leer(claveDelDia('constancia-activos', HOY))).toBe(3);
  });

  it('AnilloProgreso usa la curva ease-out con la duración recibida (600 por defecto)', async () => {
    await montar(<AnilloProgreso valor={30} meta={60} />);
    expect(tiempo).toHaveBeenCalledWith(0.5, expect.objectContaining({ duration: 600, easing: expect.any(Function) }));
    tiempo.mockClear();
    await montar(<AnilloProgreso valor={30} meta={60} duracion={300} desde={15} />);
    expect(tiempo).toHaveBeenCalledWith(0.5, expect.objectContaining({ duration: 300 }));
  });
});

describe('CA-4: con «Quitar animaciones» todo sale en su valor final', () => {
  it('ni la celda ni la cifra ni los anillos programan animaciones', async () => {
    fijarQuitarAnimaciones(true);
    const r = await montarConstancia(PASADAS);
    await r.unmount();
    tiempo.mockClear();

    await montarConstancia(CON_HOY);
    expect(screen.getByTestId('dias-activos-constancia').props.children).toBe('3 días activos');
    await montar(<AnillosDelDia anillos={[{ clave: 'agua', valor: 500, meta: 2000, cifra: 500, etiqueta: 'Agua', icono: 'droplet' }]} />);
    expect(screen.getByText('500')).toBeTruthy();
    expect(tiempo).not.toHaveBeenCalled();
  });
});
