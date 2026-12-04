/**
 * Spec 318: el vacío de hoy en Entrenos ofrece repetir el último entreno de fuerza.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import EntrenamientosView from '../src/components/EntrenamientosView';
import { obtenerFechaLocal } from '../src/services/storage';
import { cargarRutinas } from '../src/services/rutinas';
import { ultimoDiaConFuerza } from '../src/utils/rutinas';
import { etiquetaFecha, etiquetaFechaConAnioSiOtro } from '../src/utils/etiquetasFecha';
import { usarMiercoles } from '../test-utils/relojFijo';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/components/LiveModeModal', () => {
  const { Text: TextoRN } = require('react-native');
  return function LiveModeDoble({ visible, rutinaEnCurso }) {
    return visible && rutinaEnCurso ? (
      <TextoRN>{`EN VIVO: ${rutinaEnCurso.nombre} (${rutinaEnCurso.ejercicios.length} pasos)`}</TextoRN>
    ) : null;
  };
});

// Reloj fijo en miércoles 2/12/2026: ayer y anteayer caen en la misma semana de la tira de días.
usarMiercoles();
let HOY;
const hace = (dias) => {
  const d = new Date();
  return obtenerFechaLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() - dias));
};
const fuerza = (id, fecha, ejercicio, series = 1) => ({
  id,
  fecha,
  ejercicio,
  grupoMuscular: 'Piernas',
  implemento: 'Barra',
  seriesDetalle: Array.from({ length: series }, () => ({ peso: 40, repeticiones: 8 })),
});
const cardio = (id, fecha) => ({ id, fecha, tipo: 'cardio', actividad: 'caminar', minutos: 30 });

beforeEach(async () => {
  HOY = obtenerFechaLocal();
  await AsyncStorage.clear();
});

describe('ultimoDiaConFuerza (CA-1, CA-5, CA-6)', () => {
  test('excluye hoy y días futuros; gana el día anterior más reciente', () => {
    const lista = [
      fuerza('h', HOY, 'Press'),
      fuerza('f', '2999-01-01', 'Press'),
      fuerza('a', '2020-01-05', 'Sentadilla'),
      fuerza('b', '2020-01-09', 'Remo'),
      fuerza('c', '2020-01-09', 'Peso muerto'),
    ];
    const r = ultimoDiaConFuerza(lista, HOY);
    expect(r.fecha).toBe('2020-01-09');
    expect(r.registros.map((x) => x.id)).toEqual(['b', 'c']);
  });

  test('solo cardio o nada da null', () => {
    expect(ultimoDiaConFuerza([cardio('c', '2020-01-01')], HOY)).toBeNull();
    expect(ultimoDiaConFuerza([], HOY)).toBeNull();
    expect(ultimoDiaConFuerza(null, HOY)).toBeNull();
  });

  test('un día con cardio y fuerza devuelve solo la fuerza; el cardio posterior no cuenta', () => {
    const r = ultimoDiaConFuerza([cardio('c1', '2020-02-02'), cardio('c2', '2020-01-01'), fuerza('f', '2020-01-01', 'Remo')], HOY);
    expect(r).toEqual({ fecha: '2020-01-01', registros: [expect.objectContaining({ id: 'f' })] });
  });

  test('ignora fechas no textuales o malformadas, y una fechaHoy inválida', () => {
    const lista = [
      fuerza('n', 20200105, 'Remo'),
      fuerza('m', '2020-1-5', 'Remo'),
      fuerza('x', '9999-99-99x', 'Remo'),
      { ...fuerza('u', undefined, 'Remo') },
      null,
    ];
    expect(ultimoDiaConFuerza(lista, HOY)).toBeNull();
    expect(ultimoDiaConFuerza([fuerza('a', '2020-01-01', 'Remo')], 'hoy')).toBeNull();
  });

  test('salta un día cuyos registros de fuerza no dan ejercicios válidos (sin nombre)', () => {
    const r = ultimoDiaConFuerza([fuerza('v', '2020-03-03', '   '), fuerza('a', '2020-01-01', 'Remo')], HOY);
    expect(r.fecha).toBe('2020-01-01');
  });
});

describe('Vacío de hoy (CA-1 a CA-4)', () => {
  const montar = async (entrenamientos) => {
    await render(<EntrenamientosView entrenamientos={entrenamientos} onEntrenamientosActualizados={jest.fn()} />);
    await act(async () => {});
  };

  test('CA-1: frase con fecha y número de ejercicios (repetido cuenta 1) y un único botón «Repetir ese entreno»', async () => {
    const ayer = hace(1);
    await montar([
      fuerza('a', ayer, 'Sentadilla'),
      fuerza('b', ayer, 'Sentadilla'),
      fuerza('c', ayer, 'Remo'),
      cardio('d', ayer),
    ]);
    const fecha = etiquetaFechaConAnioSiOtro(ayer, HOY, { conDiaSemana: true });
    expect(screen.getByText(`Tu último entreno fue el ${fecha}: 2 ejercicios.`)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Repetir ese entreno' })).toBeTruthy();
    expect(screen.queryByText('Aún no hay ejercicios hoy.')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Elegir una rutina' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Ver planes en casa' })).toBeNull();
  });

  test('CA-1: singular «1 ejercicio»', async () => {
    const dia = hace(3);
    await montar([fuerza('a', dia, 'Remo')]);
    const fecha = etiquetaFechaConAnioSiOtro(dia, HOY, { conDiaSemana: true });
    expect(screen.getByText(`Tu último entreno fue el ${fecha}: 1 ejercicio.`)).toBeTruthy();
  });

  test('CA-2: «Repetir ese entreno» arranca el modo en vivo con esa rutina y no guarda una rutina nueva', async () => {
    const ayer = hace(1);
    await montar([fuerza('a', ayer, 'Sentadilla', 2), fuerza('c', ayer, 'Remo', 1)]);
    await fireEvent.press(screen.getByRole('button', { name: 'Repetir ese entreno' }));
    await act(async () => {});
    const nombre = `Entreno del ${etiquetaFechaConAnioSiOtro(ayer, HOY, { conDiaSemana: false })}`;
    expect(nombre.length).toBeLessThanOrEqual(40);
    expect(screen.getByText(`EN VIVO: ${nombre} (2 pasos)`)).toBeTruthy();
    expect(await cargarRutinas()).toEqual([]);
  });

  test('CA-3: sin días anteriores con fuerza queda el vacío de siempre', async () => {
    await montar([cardio('c', hace(1))]);
    expect(screen.getByText('Aún no hay ejercicios hoy.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Elegir una rutina' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Repetir ese entreno' })).toBeNull();
    await screen.unmount();
    await montar([]);
    expect(screen.getByRole('button', { name: 'Ver planes en casa' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Repetir ese entreno' })).toBeNull();
  });

  test('CA-4: un día pasado vacío no cambia y no hay vista previa', async () => {
    const ayer = hace(1);
    await montar([fuerza('a', hace(2), 'Remo')]);
    await fireEvent.press(screen.getByRole('radio', { name: new RegExp(`^${etiquetaFecha(ayer, { conAnio: false })}`) }));
    await act(async () => {});
    expect(screen.getByText('Sin entrenos este día. Pulsa «Añadir ejercicio» para registrar uno.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Repetir ese entreno' })).toBeNull();
  });
});
