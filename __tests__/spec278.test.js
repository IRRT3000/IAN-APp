/**
 * Spec 278: día de descanso del plan «Empiezo de cero» (CA-1 a CA-3), «Mi peso» en «Ver progreso» (CA-4),
 * repeticiones en la tarjeta sin peso (CA-5) y «Primera vez con estos ejercicios» (CA-6).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import TarjetaPlanActivo, {
  TEXTO_HECHO_HOY,
  textoDescansoHoy,
  textoHoyToca,
} from '../src/components/entrenamientos/TarjetaPlanActivo';
import ModalProgresoEjercicio from '../src/components/entrenamientos/ModalProgresoEjercicio';
import { textoRecordsRutina } from '../src/components/entrenamientos/TarjetaResumenRutina';
import { resumenRegistro } from '../src/components/EntrenamientosView';
import { CLAVE_RESUMEN_RUTINA, leerResumenRutina } from '../src/services/resumenRutina';
import { NOTA_DESCANSO_PLAN } from '../src/constants/planesCero';
import { resumenPlan } from '../src/utils/planCero';
import { primeraVezEjercicios } from '../src/utils/rutinas';
import * as alertUtils from '../src/utils/alertUtils';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);

const HOY = '2026-11-30';
const AYER = '2026-11-29';
const ANTEAYER = '2026-11-28';
const MANANA = '2026-12-01';
const INICIO = '2026-11-25';

const resumenDe = (ultimaFecha, planId = 'cero-casa') =>
  resumenPlan({ planId, inicio: INICIO, sesionesHechas: 1, ultimaFecha }, HOY);

const reg = (id, ejercicio, fecha, series, extra = {}) => ({
  id,
  ejercicio,
  fecha,
  grupoMuscular: 'Espalda',
  implemento: 'Barra',
  series: series.length,
  seriesDetalle: series.map((s, i) => ({ serie: i + 1, ...s })),
  creadoEn: Number(fecha.replace(/-/g, '')),
  ...extra,
});
const s = (peso, repeticiones, extra = {}) => ({ peso, repeticiones, ...extra });

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe('CA-1: descansoHoy en resumenPlan', () => {
  test('hoy hecha: false; ayer: true; anteayer, mañana o sin sesiones: false', () => {
    expect(resumenDe(HOY)).toMatchObject({ hechaHoy: true, descansoHoy: false });
    expect(resumenDe(AYER)).toMatchObject({ hechaHoy: false, descansoHoy: true });
    expect(resumenDe(ANTEAYER)).toMatchObject({ hechaHoy: false, descansoHoy: false });
    expect(resumenDe(MANANA).descansoHoy).toBe(false);
    expect(resumenPlan({ planId: 'cero-casa', inicio: HOY, sesionesHechas: 0, ultimaFecha: null }, HOY).descansoHoy).toBe(
      false
    );
  });
});

describe('CA-2 y CA-3: tarjeta del plan', () => {
  test('CA-2: con la sesión de hoy hecha, «Hecho por hoy. Mañana descansa…» y el botón desactivado', async () => {
    expect(TEXTO_HECHO_HOY).toBe('Hecho por hoy. Mañana descansa: la siguiente sesión, pasado mañana.');
    const onEmpezarSesion = jest.fn();
    await render(<TarjetaPlanActivo resumen={resumenDe(HOY)} onEmpezarSesion={onEmpezarSesion} />);
    expect(screen.getByText(TEXTO_HECHO_HOY)).toBeTruthy();
    const empezar = screen.getByRole('button', {
      name: /^Empezar sesión: .*\. Hecho por hoy, la siguiente sesión es pasado mañana$/,
    });
    expect(empezar).toBeDisabled();
  });

  test('CA-3: el día después, «Hoy toca descansar», la línea de mañana y «Empezar sesión» activo', async () => {
    const resumen = resumenDe(AYER);
    expect(textoHoyToca(resumen)).toBe('Hoy toca descansar');
    const onEmpezarSesion = jest.fn();
    await render(<TarjetaPlanActivo resumen={resumen} onEmpezarSesion={onEmpezarSesion} />);
    expect(screen.getByRole('header', { name: 'Hoy toca descansar' })).toBeTruthy();
    expect(screen.getByText(`Mañana: Sesión ${resumen.sesion}. Si prefieres, puedes hacerla hoy.`)).toBeTruthy();
    expect(screen.queryByText(NOTA_DESCANSO_PLAN)).toBeNull();
    const empezar = screen.getByRole('button', { name: `Empezar sesión: ${resumen.rutina.nombre}` });
    expect(empezar).not.toBeDisabled();
    await fireEvent.press(empezar);
    expect(onEmpezarSesion).toHaveBeenCalledTimes(1);
  });

  test('CA-3: en «Caminar y movilidad», «Mañana: caminar N min y movilidad. …»', () => {
    const resumen = resumenDe(AYER, 'cero-caminar');
    expect(textoDescansoHoy(resumen)).toBe(
      `Mañana: caminar ${resumen.minutos} min y movilidad. Si prefieres, puedes hacerla hoy.`
    );
  });

  test('CA-3: dos días después, «Hoy toca: Sesión B» y la nota del descanso, como antes', async () => {
    const resumen = resumenDe(ANTEAYER);
    expect(textoHoyToca(resumen)).toBe(`Hoy toca: Sesión ${resumen.sesion}`);
    await render(<TarjetaPlanActivo resumen={resumen} onEmpezarSesion={jest.fn()} />);
    expect(screen.getByText(NOTA_DESCANSO_PLAN)).toBeTruthy();
    expect(screen.queryByText(/^Mañana: /)).toBeNull();
  });
});

describe('CA-4: «Mi peso» en «Ver progreso»', () => {
  test('dominadas: «Mi peso × 10», leído «mi peso por 10»', async () => {
    await render(
      <ModalProgresoEjercicio
        visible
        nombreEjercicio="Dominadas"
        entrenamientos={[reg('d1', 'Dominadas', HOY, [s(0, 10)], { implemento: 'Corporal' })]}
        onCerrar={jest.fn()}
        hoy={HOY}
      />
    );
    await act(async () => {});
    await act(async () => {});
    expect(screen.getByText('Mi peso × 10')).toBeTruthy();
    expect(screen.getByLabelText(/: mi peso por 10\. Abrir sesión$/)).toBeTruthy();
    expect(screen.queryByText(/Peso corporal ×/)).toBeNull();
  });
});

describe('CA-5: resumenRegistro sin peso', () => {
  test('dominadas 3 × 9: «3 series · 27 repeticiones»', () => {
    const item = { series: 3, pesoMaximo: 0, seriesDetalle: [s(0, 9), s(0, 9), s(0, 9)] };
    expect(resumenRegistro(item)).toBe('3 series · 27 repeticiones');
  });

  test('plancha 3 × 40 s: «3 series · 120 s en total»', () => {
    const item = {
      series: 3,
      pesoMaximo: 0,
      seriesDetalle: [s(0, 40, { segundos: true }), s(0, 40, { segundos: true }), s(0, 40, { segundos: true })],
    };
    expect(resumenRegistro(item)).toBe('3 series · 120 s en total');
  });

  test('con peso, el texto de siempre', () => {
    const item = { series: 1, pesoMaximo: 12, seriesDetalle: [s(12, 6)] };
    expect(resumenRegistro(item)).toBe('1 serie · máx 12 kg · volumen 72 kg');
  });
});

describe('CA-6: primera vez con estos ejercicios', () => {
  const remoHoy = reg('h1', 'Remo', HOY, [s(60, 8)]);
  const curlHoy = reg('h2', 'Curl', HOY, [s(20, 8)]);

  test('primeraVezEjercicios: todo nuevo → true; con historial → false; sin ids → false', () => {
    const otro = reg('p1', 'Sentadilla', AYER, [s(100, 5)]);
    expect(primeraVezEjercicios([otro, remoHoy, curlHoy], ['h1', 'h2'], HOY)).toBe(true);
    const remoAyer = reg('p2', 'remo', AYER, [s(50, 8)]);
    expect(primeraVezEjercicios([remoAyer, remoHoy, curlHoy], ['h1', 'h2'], HOY)).toBe(false);
    expect(primeraVezEjercicios([otro, remoHoy, curlHoy], [], HOY)).toBe(false);
    expect(primeraVezEjercicios([otro, remoHoy, curlHoy], undefined, HOY)).toBe(false);
  });

  test('textoRecordsRutina: récords, primera sesión, primera vez y sin récords', () => {
    expect(textoRecordsRutina(['Remo'], false, true)).toBe('Récords: Remo');
    expect(textoRecordsRutina([], true, true)).toBe('Primera sesión hecha');
    expect(textoRecordsRutina([], false, true)).toBe('Primera vez con estos ejercicios');
    expect(textoRecordsRutina([], false, false)).toBe('Sin récords hoy');
  });

  test('resumenRutina conserva primeraRutina al leer', async () => {
    const base = { fecha: HOY, nombre: 'Mía', minutos: 20, ejercicios: 2, series: 4, volumen: 1280, records: [] };
    await AsyncStorage.setItem(CLAVE_RESUMEN_RUTINA, JSON.stringify({ ...base, primeraRutina: true }));
    expect(await leerResumenRutina()).toMatchObject({ primeraRutina: true });
    await AsyncStorage.setItem(CLAVE_RESUMEN_RUTINA, JSON.stringify(base));
    expect('primeraRutina' in (await leerResumenRutina())).toBe(false);
  });
});
