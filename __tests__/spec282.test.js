/**
 * Spec 282: Inicio y Entrenos cuentan la semana y la constancia sin contradecirse.
 * CA-1 (día de descanso del plan), CA-2 (nunca más días de los que quedan), CA-3 y CA-4 (sin denominador con la
 * ventana corta) y CA-5 (Entrenos sin la línea de la ventana corta).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import MenuBienvenida from '../src/components/MenuBienvenida';
import EntrenamientosView from '../src/components/EntrenamientosView';
import TarjetaConstancia from '../src/components/inicio/TarjetaConstancia';
import { siguienteAccion } from '../src/utils/siguienteAccion';
import { textoDiasActivosVentana, textoVentana } from '../src/utils/constancia';
import { obtenerFechaLocal, STORAGE_KEY_META_NUTRICION } from '../src/services/storage';
import { STORAGE_KEY_PLAN_CERO } from '../src/services/planCero';
import { guardarMetaSemanal, recargarMetaSemanal } from '../src/services/preferenciaMetaSemanal';
import { __reiniciarConstanciaParaTests } from '../src/services/constancia';
import * as sonidos from '../src/services/sonidos';
import * as alertas from '../src/utils/alertUtils';
import { sumarDias } from '../src/utils/tendenciaPeso';

jest.mock('../src/components/heatmap/MonthBlock', () => () => null);

// Todo lo demás cubierto, para que la única regla posible sea la de entreno.
const BASE = {
  perfilCompleto: true,
  hayMeta: true,
  ejerciciosHoy: 0,
  proteinas: 150,
  metaProteinas: 120,
  aguaMl: 3000,
  metaAgua: 3000,
  comidasHoy: 2,
  kcal: 1800,
  metaKcal: 2000,
  hoyHayActividad: true,
};

describe('CA-1 y CA-2: siguienteAccion', () => {
  test('CA-1: con el día de descanso del plan no da «entreno»; sin él, sí', () => {
    const d = { ...BASE, metaSemanal: 3, diasEntrenadosSemana: 1 };
    expect(siguienteAccion(d, 10).id).toBe('entreno');
    expect(siguienteAccion({ ...d, descansoPlanHoy: true }, 10).id).not.toBe('entreno');
  });

  test('CA-2: nunca pide más días de los que quedan', () => {
    const d = { ...BASE, metaSemanal: 4, diasEntrenadosSemana: 0 };
    expect(siguienteAccion({ ...d, diasQuedanSemana: 3 }, 10).texto).toBe('Aún no entrenas hoy. Quedan 3 días en la semana.');
    expect(siguienteAccion({ ...d, diasQuedanSemana: 5 }, 10).texto).toBe('Aún no entrenas hoy. Te faltan 4 días esta semana.');
    const r = siguienteAccion({ ...BASE, metaSemanal: 3, diasEntrenadosSemana: 0, diasQuedanSemana: 1 }, 10);
    expect(r.texto).toBe('Aún no entrenas hoy. Queda 1 día en la semana.');
    expect(r.accion).toEqual({ id: 'entreno', texto: 'Empezar ejercicio', icono: 'activity' });
    // Sin el dato o con uno no válido, no limita.
    [undefined, 0, 8, 2.5, '3'].forEach((q) =>
      expect(siguienteAccion({ ...d, diasQuedanSemana: q }, 10).texto).toBe('Aún no entrenas hoy. Te faltan 4 días esta semana.')
    );
  });
});

describe('CA-3 y CA-4: textos de la ventana', () => {
  test('ventana corta sin denominador; completa, igual que antes', () => {
    const corta = { activos: 2, total: 8, desdeInicio: true };
    expect(textoVentana(corta)).toBe('Activo 2 días desde tu primer registro');
    expect(textoVentana(corta, 'Entrenaste')).toBe('Entrenaste 2 días desde tu primer registro');
    expect(textoVentana({ activos: 1, total: 8, desdeInicio: true })).toBe('Activo 1 día desde tu primer registro');
    expect(textoVentana({ activos: 9, total: 14, desdeInicio: false })).toBe('Activo 9 de los últimos 14 días');
    expect(textoVentana({ activos: 1, total: 1, desdeInicio: true })).toBe('Activo hoy');

    const hoy = '2026-12-02';
    expect(textoDiasActivosVentana([sumarDias(hoy, -7), hoy], hoy)).toBe('2 días activos');
    expect(textoDiasActivosVentana([hoy], hoy)).toBe('1 día activo');
    const nueve = [1, 2, 3, 5, 6, 8, 10, 12, 13].map((n) => sumarDias(hoy, -n));
    expect(textoDiasActivosVentana(nueve, hoy, '2026-01-01')).toBe('9 de 14 días activos');
  });

  test('R3-22: alta el 7 de diciembre, entreno el 7 y el 30 de noviembre: «2 días activos» y su lectura en voz', async () => {
    const hoy = '2026-12-07';
    const fechas = ['2026-11-30', hoy];
    expect(textoDiasActivosVentana([hoy], hoy)).toBe('1 día activo');
    // Anotar el 30 de noviembre ya no la deja en «2 de 8 días activos».
    expect(textoDiasActivosVentana(fechas, hoy)).toBe('2 días activos');
    await render(<TarjetaConstancia fechas={fechas} hoy={hoy} />);
    await act(async () => {});
    expect(screen.getByLabelText(/^Tu constancia\. Activo 2 días desde tu primer registro,/)).toBeTruthy();
  });
});

const vaciar = async () => {
  await act(async () => {});
  await act(async () => {});
  await act(async () => {});
};

const PERFIL = {
  nombre: 'Ian',
  sexo: 'Hombre',
  fechaNacimiento: '1996-01-01',
  alturaCm: 180,
  pesoKgActual: 80,
  pesoKgBase: 80,
  objetivo: 'Definición',
  diasEntrenoSemana: 3,
  nivelActividad: 'ligera',
  onboardingCompletado: true,
};
const AREAS_SIN_CHECKIN = ['entreno', 'comida', 'agua', 'estudio'];

const inicio = (props = {}) => (
  <MenuBienvenida
    areasActivas={AREAS_SIN_CHECKIN}
    resumenAnual={{}}
    perfilUsuario={PERFIL}
    datosCargados
    onIrANutricion={jest.fn()}
    onIrAEstudio={jest.fn()}
    onIrAFitnessTracker={jest.fn()}
    onAbrirConfiguracionIA={jest.fn()}
    {...props}
  />
);

const reg = (fecha, id) => ({
  id,
  ejercicio: 'Sentadilla',
  fecha,
  creadoEn: 1,
  series: 1,
  repeticiones: 5,
  pesoMaximo: 60,
  seriesDetalle: [{ peso: 60, repeticiones: 5 }],
});

// Recorre las tarjetas del día (Spec 158) y junta los textos de la siguiente acción que aparezcan.
const textosSiguienteAccion = async () => {
  const vistos = [];
  for (let i = 0; i < 6; i += 1) {
    const nodo = screen.queryByTestId('siguiente-accion');
    if (nodo) vistos.push([].concat(nodo.props.children).join(''));
    const otra = screen.queryByRole('button', { name: 'Ver otra tarjeta del día' });
    if (!otra) break;
    await fireEvent.press(otra);
    await vaciar();
  }
  return vistos;
};

describe('CA-1 y CA-2 en Inicio', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    __reiniciarConstanciaParaTests();
    jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
    jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
    global.fetch = jest.fn();
    await AsyncStorage.setItem(
      STORAGE_KEY_META_NUTRICION,
      JSON.stringify({ modo: 'manual', calorias: 2000, proteinas: 150, carbohidratos: 200, grasas: 60 })
    );
    await recargarMetaSemanal();
  });
  afterEach(() => {
    jest.restoreAllMocks();
    delete global.fetch;
  });

  // Plan de 3 días: Sesión A el lunes 30/11; el martes 1/12 toca descansar.
  const MARTES = '2026-12-01';
  const LUNES = '2026-11-30';

  test('CA-1: sin plan, el martes dice «Aún no entrenas hoy»', async () => {
    await render(inicio({ fechaHoy: MARTES, entrenamientos: [reg(LUNES, 'a')] }));
    await vaciar();
    expect((await textosSiguienteAccion()).some((t) => /Aún no entrenas hoy/.test(t))).toBe(true);
  });

  test('CA-1: con el plan en día de descanso, no lo dice', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY_PLAN_CERO,
      JSON.stringify({ planId: 'cero-casa', inicio: LUNES, sesionesHechas: 1, ultimaFecha: LUNES })
    );
    await render(inicio({ fechaHoy: MARTES, entrenamientos: [reg(LUNES, 'a')] }));
    await vaciar();
    expect((await textosSiguienteAccion()).some((t) => /Aún no entrenas hoy/.test(t))).toBe(false);
  });

  test('CA-2 (R4-9): meta 4, sin entrenos, viernes 1/1/2027: «Quedan 3 días en la semana.»', async () => {
    await guardarMetaSemanal(4);
    await render(inicio({ fechaHoy: '2027-01-01', entrenamientos: [reg('2026-12-20', 'a')] }));
    await vaciar();
    expect(await textosSiguienteAccion()).toContain('Aún no entrenas hoy. Quedan 3 días en la semana.');
  });
});

describe('CA-5: Entrenos', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test('con 4 días de historial no muestra la línea de la ventana', async () => {
    const hoy = obtenerFechaLocal();
    await render(<EntrenamientosView entrenamientos={[reg(hoy, 'a'), reg(sumarDias(hoy, -3), 'b')]} />);
    await vaciar();
    expect(screen.queryByTestId('linea-ventana-entrenos')).toBeNull();
  });

  test('con 20 días de historial: «Entrenaste N de los últimos 14 días»', async () => {
    const hoy = obtenerFechaLocal();
    await render(
      <EntrenamientosView entrenamientos={[reg(hoy, 'a'), reg(sumarDias(hoy, -3), 'b'), reg(sumarDias(hoy, -19), 'c')]} />
    );
    await vaciar();
    expect(screen.getByTestId('linea-ventana-entrenos').props.children).toBe('Entrenaste 2 de los últimos 14 días');
  });
});
