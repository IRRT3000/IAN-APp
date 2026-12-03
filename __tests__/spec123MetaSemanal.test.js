/**
 * Spec 123 (CA-1 en la interfaz, CA-5, CA-7): meta semanal que cuenta estudio o cualquier área, y la sección
 * «Qué cuenta en tu día» de Configuración.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import TarjetaMotivacion from '../src/components/TarjetaMotivacion';
import EntrenamientosView from '../src/components/EntrenamientosView';
import SeccionAreasDia, { NOTA_MINIMO_AREAS } from '../src/components/configuracion/SeccionAreasDia';
import { TEXTO_META_CUMPLIDA } from '../src/components/entrenamientos/FranjaMetaCumplida';
import { useMotivacionEntrenos } from '../src/utils/useMotivacionEntrenos';
import { metaCuentaEfectiva, resumenSemanaHabitos, textoSemana } from '../src/utils/motivacionEntrenos';
import { CLAVE_PREFERENCIAS } from '../src/services/sonidos';
import { guardarAreas, recargarAreas } from '../src/services/preferenciaAreas';
import * as preferenciaAreas from '../src/services/preferenciaAreas';
import { recargarMetaCuenta, recargarMetaSemanal } from '../src/services/preferenciaMetaSemanal';
import { obtenerFechaLocal } from '../src/services/storage';
import { vibrarExito } from '../src/services/haptics';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/LiveModeModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/services/haptics', () => ({
  ...jest.requireActual('../src/services/haptics'),
  vibrarExito: jest.fn(() => Promise.resolve()),
}));

const HOY = '2026-11-26'; // jueves; la semana empieza el lunes 2026-11-23
const estudio = (fecha, minutos = 30) => ({ fecha, minutosEstudio: minutos, comidasCount: 0, aguaMl: 0 });
const vaciar = () => act(async () => {
  for (let i = 0; i < 10; i += 1) await Promise.resolve();
});

const preparar = async (preferencias) => {
  await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify(preferencias));
  await recargarAreas();
  await recargarMetaCuenta();
  await recargarMetaSemanal();
};

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  await recargarAreas();
  await recargarMetaCuenta();
});

describe('CA-5: recuento puro', () => {
  test('estudio cuenta los días con minutos; cualquiera, alguna área marcada (el descanso cuenta)', () => {
    const resumen = {
      '2026-11-23': estudio('2026-11-23'),
      '2026-11-24': { fecha: '2026-11-24', isRestDay: true, minutosEstudio: 0 },
      '2026-11-25': estudio('2026-11-25'),
      '2026-11-27': estudio('2026-11-27'), // futuro: no cuenta
    };
    const s = resumenSemanaHabitos(resumen, { cuenta: 'estudio', hoy: HOY, meta: 3 });
    expect(s).toMatchObject({ diasEntrenados: 2, meta: 3, restantes: 1, cumplida: false, cuenta: 'estudio' });
    expect(s.dias.map((d) => d.entreno)).toEqual([true, false, true, false, false, false, false]);
    expect(resumenSemanaHabitos(resumen, { cuenta: 'cualquiera', hoy: HOY, meta: 3 }).diasEntrenados).toBe(3);
    // Sin Entreno marcado, el descanso deja de contar.
    expect(
      resumenSemanaHabitos(resumen, { cuenta: 'cualquiera', areas: ['comida', 'estudio'], hoy: HOY, meta: 3 }).diasEntrenados
    ).toBe(2);
  });

  test('la cuenta efectiva se deriva: área desmarcada → cualquiera; marcada otra vez → vuelve', () => {
    expect(metaCuentaEfectiva('estudio', ['comida', 'estudio'])).toBe('estudio');
    expect(metaCuentaEfectiva('estudio', ['comida'])).toBe('cualquiera');
    expect(metaCuentaEfectiva('entreno', ['comida'])).toBe('cualquiera');
    expect(metaCuentaEfectiva('nada', undefined)).toBe('entreno');
  });

  test('textos de la fila «Semana»', () => {
    expect(textoSemana({ dias: 2, meta: 3, cuenta: 'estudio' })).toEqual({
      visible: '2 de 3 días esta semana',
      leido: 'Esta semana: 2 de 3 días con estudio',
    });
    expect(textoSemana({ dias: 2, meta: 3, cuenta: 'cualquiera' }).leido).toBe('Esta semana: 2 de 3 días con actividad');
    expect(textoSemana({ dias: 2, meta: 3 }).leido).toBe('Esta semana: 2 de 3 días');
  });
});

describe('CA-5: la tarjeta con la meta contando estudio', () => {
  const montarTarjeta = async (resumen) => {
    const { result } = await renderHook(() =>
      useMotivacionEntrenos({ entrenamientos: [], fechaHoy: HOY, resumenHabitos: resumen })
    );
    await vaciar();
    await render(<TarjetaMotivacion {...result.current} />);
    return result;
  };

  test('2 de 3 días con estudio; al tercero, «Meta cumplida»', async () => {
    await preparar({ metaSemanalEntrenos: 3, metaSemanalCuenta: 'estudio' });
    const r = await montarTarjeta({ '2026-11-23': estudio('2026-11-23'), '2026-11-25': estudio('2026-11-25') });
    expect(r.current.cuenta).toBe('estudio');
    expect(screen.getByText('2 de 3')).toBeTruthy();
    expect(screen.getByText('días con estudio')).toBeTruthy();
    expect(screen.getByLabelText('Esta semana: 2 de 3 días con estudio')).toBeTruthy();
    await screen.unmount();

    await montarTarjeta({
      '2026-11-23': estudio('2026-11-23'),
      '2026-11-25': estudio('2026-11-25'),
      '2026-11-26': estudio('2026-11-26'),
    });
    expect(screen.getByText('Meta de la semana cumplida.')).toBeTruthy();
    expect(screen.getByLabelText(/^Esta semana estudiaste 3 días, meta cumplida: lunes, miércoles y jueves$/)).toBeTruthy();
  });

  test('al desmarcar Estudio cuenta cualquier área; al marcarlo otra vez, vuelve a estudio', async () => {
    await preparar({ metaSemanalCuenta: 'estudio' });
    const { result } = await renderHook(() => useMotivacionEntrenos({ entrenamientos: [], fechaHoy: HOY }));
    await vaciar();
    expect(result.current.cuenta).toBe('estudio');
    await act(async () => {
      await guardarAreas(['comida', 'agua']);
    });
    expect(result.current.cuenta).toBe('cualquiera');
    expect(result.current.cuentaGuardada).toBe('estudio');
    await act(async () => {
      await guardarAreas(['comida', 'agua', 'estudio']);
    });
    expect(result.current.cuenta).toBe('estudio');
  });
});

describe('CA-5: Entrenos no celebra si la meta no cuenta entrenos', () => {
  test('la meta de estudio se cumple sin franja ni vibración', async () => {
    await preparar({ metaSemanalEntrenos: 1, metaSemanalCuenta: 'estudio' });
    const hoy = obtenerFechaLocal();
    const { rerender } = await render(
      <EntrenamientosView entrenamientos={[]} diasConActividad={[]} onEntrenamientosActualizados={jest.fn()} resumenHabitos={{}} />
    );
    await vaciar();
    await rerender(
      <EntrenamientosView
        entrenamientos={[]}
        diasConActividad={[]}
        onEntrenamientosActualizados={jest.fn()}
        resumenHabitos={{ [hoy]: estudio(hoy) }}
      />
    );
    await vaciar();
    // Spec 267 (CA-7): con la meta de estudio, Entrenos ya no muestra la fila «Semana».
    expect(screen.queryByText('Meta cumplida · 1 día con estudio')).toBeNull();
    expect(screen.queryByText(TEXTO_META_CUMPLIDA)).toBeNull();
    expect(vibrarExito).not.toHaveBeenCalled();
  });
});

describe('Configuración: «Qué cuenta en tu día»', () => {
  const montar = async () => {
    await render(<SeccionAreasDia />);
    await vaciar();
  };

  test('casillas con rol checkbox y aria-checked; «Solo cuidar mi salud» y «Todas las áreas»', async () => {
    await montar();
    const casillas = screen.getAllByRole('checkbox');
    expect(casillas).toHaveLength(6);
    expect(screen.getByRole('checkbox', { name: 'Entreno o descanso' })).toBeChecked();
    await fireEvent.press(screen.getByRole('button', { name: /^Solo cuidar mi salud/ }));
    await vaciar();
    expect(screen.getByRole('checkbox', { name: 'Entreno o descanso' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Estudio' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Sueño' })).toBeChecked();
    expect(JSON.parse(await AsyncStorage.getItem(CLAVE_PREFERENCIAS)).areasDelDia).toEqual(['comida', 'agua', 'animo', 'sueno']);
    await fireEvent.press(screen.getByRole('button', { name: 'Todas las áreas' }));
    await vaciar();
    expect(screen.getByRole('checkbox', { name: 'Estudio' })).toBeChecked();
  });

  test('antes de cargar las áreas guardadas, tocar una casilla o un atajo no guarda nada (revisión)', async () => {
    await preparar({ areasDelDia: ['agua'] });
    // La lectura no termina: la sección sigue con las seis por defecto y sin cargar.
    const espia = jest.spyOn(preferenciaAreas, 'cargarAreas').mockReturnValue(new Promise(() => {}));
    await render(<SeccionAreasDia />);
    await fireEvent.press(screen.getByRole('button', { name: 'Todas las áreas' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Estudio' }));
    await vaciar();
    espia.mockRestore();
    expect(JSON.parse(await AsyncStorage.getItem(CLAVE_PREFERENCIAS)).areasDelDia).toEqual(['agua']);
  });

  test('CA-1: la última área no se desmarca y aparece la nota', async () => {
    await preparar({ areasDelDia: ['agua'] });
    await montar();
    expect(screen.queryByText(NOTA_MINIMO_AREAS)).toBeNull();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Agua' }));
    await vaciar();
    expect(screen.getByRole('checkbox', { name: 'Agua' })).toBeChecked();
    expect(screen.getByText(NOTA_MINIMO_AREAS)).toBeTruthy();
    expect(JSON.parse(await AsyncStorage.getItem(CLAVE_PREFERENCIAS)).areasDelDia).toEqual(['agua']);
  });

  test('«La meta cuenta días con»: solo áreas marcadas y el aviso al desmarcar la elegida', async () => {
    await preparar({ metaSemanalCuenta: 'estudio' });
    await montar();
    expect(screen.getByRole('radio', { name: 'Estudio' })).toBeChecked();
    expect(screen.queryByTestId('aviso-cuenta-meta')).toBeNull();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Estudio' }));
    await vaciar();
    expect(screen.queryByRole('radio', { name: 'Estudio' })).toBeNull();
    expect(screen.getByRole('radio', { name: 'Cualquier área' })).toBeChecked();
    expect(screen.getByText('La meta cuenta «cualquier área» mientras Estudio esté desmarcado.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'Entreno' }));
    await vaciar();
    expect(JSON.parse(await AsyncStorage.getItem(CLAVE_PREFERENCIAS)).metaSemanalCuenta).toBe('entreno');
    expect(screen.queryByTestId('aviso-cuenta-meta')).toBeNull();
  });
});
