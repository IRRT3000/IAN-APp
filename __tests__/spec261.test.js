/**
 * Spec 261: rutinas con repeticiones y peso, y lo de la última vez primero. CA-1 (ítem con `pesoKg` y su saneado),
 * CA-2 (editor y texto), CA-3 (Live Mode con la última vez), CA-4 (tarjeta «Rutina terminada» con cifras actuales)
 * y CA-5 (aviso con varios récords).
 */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import EntrenamientosView from '../src/components/EntrenamientosView';
import * as storage from '../src/services/storage';
import { obtenerFechaLocal } from '../src/utils/dateUtilsLocal';
import EditorRutina from '../src/components/entrenamientos/EditorRutina';
import LiveModeModal from '../src/components/LiveModeModal';
import TarjetaResumenRutina from '../src/components/entrenamientos/TarjetaResumenRutina';
import { textoNuevoRecord, textoNuevosRecords } from '../src/components/entrenamientos/FranjaMetaCumplida';
import * as alertUtils from '../src/utils/alertUtils';
import { STORAGE_KEY_RUTINAS, cargarRutinas, guardarRutina } from '../src/services/rutinas';
import { construirRespaldo, restaurarRespaldo, validarRespaldo } from '../src/services/respaldo';
import { guardarResumenRutina, leerResumenRutina, sanearResumenRutina } from '../src/services/resumenRutina';
import {
  cifrasResumenRutina,
  copiarEjercicioRutina,
  esEjercicioRutinaValido,
  expandirSuperseries,
  idsRegistrosRutina,
  sanearRutinaEnCurso,
  textoSeriesRutina,
} from '../src/utils/rutinas';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/components/entrenamientos/TarjetaAnalisisSesion', () => () => null);
jest.mock('../src/utils/useTemporizadorDescanso', () => ({
  useTemporizadorDescanso: () => ({
    activo: false,
    terminado: false,
    restante: 0,
    iniciar: jest.fn(),
    sumar: jest.fn(),
    saltar: jest.fn(),
  }),
}));
jest.mock('../src/services/haptics', () => {
  const real = jest.requireActual('../src/services/haptics');
  return Object.fromEntries(Object.keys(real).map((k) => [k, typeof real[k] === 'function' ? jest.fn() : real[k]]));
});
jest.mock('../src/services/sonidos', () => ({
  ...jest.requireActual('../src/services/sonidos'),
  reproducirSonido: jest.fn(),
}));

const ej = (ejercicio, extra = {}) => ({
  ejercicio,
  grupoMuscular: 'Pecho',
  implemento: 'Barra',
  series: 3,
  repeticiones: 10,
  ...extra,
});

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe('CA-1: ítem con repeticiones y pesoKg', () => {
  test('el saneado acepta pesoKg válido, null o ausente y rechaza el resto', () => {
    expect(esEjercicioRutinaValido(ej('Press banca', { pesoKg: 60 }))).toBe(true);
    expect(esEjercicioRutinaValido(ej('Press banca', { pesoKg: 82.55 }))).toBe(true);
    expect(esEjercicioRutinaValido(ej('Press banca', { pesoKg: 500 }))).toBe(true);
    expect(esEjercicioRutinaValido(ej('Press banca', { pesoKg: null }))).toBe(true);
    expect(esEjercicioRutinaValido(ej('Press banca'))).toBe(true);
    [0, -5, 500.5, 82.555, '60', NaN, Infinity].forEach((pesoKg) => {
      expect(esEjercicioRutinaValido(ej('Press banca', { pesoKg }))).toBe(false);
    });
  });

  test('la copia conserva pesoKg y una rutina sin peso sale igual que antes', () => {
    expect(copiarEjercicioRutina(ej('Press banca', { pesoKg: 62.5 })).pesoKg).toBe(62.5);
    expect('pesoKg' in copiarEjercicioRutina(ej('Press banca'))).toBe(false);
  });

  test('ida y vuelta: guardar, rutina en curso (Live Mode) y respaldo conservan pesoKg', async () => {
    await guardarRutina({ nombre: 'Empuje', ejercicios: [ej('Press banca', { pesoKg: 62.5 }), ej('Fondos', { repeticiones: 8 })] });
    const [guardada] = await cargarRutinas();
    expect(guardada.ejercicios[0]).toMatchObject({ repeticiones: 10, pesoKg: 62.5 });
    expect('pesoKg' in guardada.ejercicios[1]).toBe(false);

    const enCurso = sanearRutinaEnCurso({
      id: guardada.id,
      nombre: guardada.nombre,
      ejercicios: expandirSuperseries(guardada.ejercicios),
      indice: 0,
    });
    expect(enCurso.ejercicios[0].pesoKg).toBe(62.5);

    const respaldo = JSON.parse(JSON.stringify(await construirRespaldo()));
    await AsyncStorage.clear();
    const validado = validarRespaldo(respaldo);
    expect(validado.ok).toBe(true);
    await restaurarRespaldo(validado);
    const [restaurada] = await cargarRutinas();
    expect(restaurada.ejercicios[0]).toMatchObject({ repeticiones: 10, pesoKg: 62.5 });
  });
});

describe('CA-2: editor y texto de la rutina', () => {
  test('textoSeriesRutina añade el peso con coma', () => {
    expect(textoSeriesRutina(ej('Press banca', { pesoKg: 60 }))).toBe('3 series · 10 reps · 60 kg');
    expect(textoSeriesRutina(ej('Press banca', { pesoKg: 62.5 }))).toBe('3 series · 10 reps · 62,5 kg');
    expect(textoSeriesRutina(ej('Press banca'))).toBe('3 series · 10 reps');
  });

  test('campos Reps y Peso con nombre propio; la coma se guarda como decimal', async () => {
    const onGuardado = jest.fn();
    await render(
      <EditorRutina
        inicial={{ nombre: 'Empuje', ejercicios: [ej('Press banca', { repeticiones: 12 })] }}
        rutinas={[]}
        onGuardado={onGuardado}
        onCancelar={jest.fn()}
      />
    );
    const reps = screen.getByLabelText('Repeticiones de Press banca');
    const peso = screen.getByLabelText('Peso de Press banca');
    expect(reps.props.value).toBe('12');
    expect(peso.props.value).toBe('');
    await fireEvent.changeText(reps, '10');
    await fireEvent.changeText(peso, '82,5');
    expect(screen.getByLabelText('Peso de Press banca').props.value).toBe('82,5');
    expect(screen.getByText('3 series · 10 reps · 82,5 kg')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar rutina' }));
    await waitFor(() => expect(onGuardado).toHaveBeenCalled());
    expect(onGuardado.mock.calls[0][0][0].ejercicios[0]).toMatchObject({ repeticiones: 10, pesoKg: 82.5 });
    expect('repsTexto' in onGuardado.mock.calls[0][0][0].ejercicios[0]).toBe(false);
  });

  test('un valor inválido muestra el error junto al campo y deshabilita Guardar', async () => {
    await render(
      <EditorRutina inicial={{ nombre: 'Empuje', ejercicios: [ej('Press banca')] }} rutinas={[]} onCancelar={jest.fn()} />
    );
    await fireEvent.changeText(screen.getByLabelText('Repeticiones de Press banca'), '101');
    expect(screen.getByText('Reps de 1 a 100.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Guardar rutina' })).toBeDisabled();
    await fireEvent.changeText(screen.getByLabelText('Repeticiones de Press banca'), '8');
    await fireEvent.changeText(screen.getByLabelText('Peso de Press banca'), '600');
    expect(screen.getByText('Peso hasta 500 kg, con 2 decimales como mucho.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Guardar rutina' })).toBeDisabled();
    await fireEvent.changeText(screen.getByLabelText('Peso de Press banca'), '');
    expect(screen.getByRole('button', { name: 'Guardar rutina' })).not.toBeDisabled();
  });
});

describe('CA-3: Live Mode con la última vez primero', () => {
  const BANCA = { id: 'e1', nombre: 'Press de banca', grupoMuscular: 'Pecho', implemento: 'Barra' };
  const montar = async ({ item, ejercicioActivo = BANCA, ultimaSesion = null }) => {
    await render(
      <LiveModeModal
        visible
        ejercicioActivo={ejercicioActivo}
        rutinaEnCurso={{ id: 'r1', nombre: 'Empuje', indice: 0, ejercicios: [item] }}
        ultimaSesion={ultimaSesion}
        onTerminarEjercicio={jest.fn(() => Promise.resolve(true))}
        onDescartarEjercicio={jest.fn()}
      />
    );
    await screen.findByLabelText('Repeticiones, serie 1');
    await act(async () => {});
  };
  const valores = (campo, n) =>
    Array.from({ length: n }, (_, i) =>
      screen.getByLabelText(campo === 'peso' ? `Peso en kilogramos, serie ${i + 1}` : `Repeticiones, serie ${i + 1}`).props.value
    );

  test('con última vez, sus repeticiones y su peso (no los de la plantilla)', async () => {
    await montar({
      item: { ejercicio: 'Press de banca', series: 2, repeticiones: 12, pesoKg: 50 },
      ultimaSesion: { fecha: '2026-11-25', series: [{ peso: 60, repeticiones: 10 }, { peso: 57.5, repeticiones: 9 }] },
    });
    expect(valores('reps', 2)).toEqual(['10', '9']);
    expect(valores('peso', 2)).toEqual(['60', '57,5']);
  });

  test('sin última vez, las repeticiones y el peso del ítem', async () => {
    await montar({ item: { ejercicio: 'Press de banca', series: 2, repeticiones: 12, pesoKg: 52.5 } });
    expect(valores('reps', 2)).toEqual(['12', '12']);
    expect(valores('peso', 2)).toEqual(['52,5', '52,5']);
  });

  test('en peso corporal, las reps de la última vez y sin peso', async () => {
    await montar({
      item: { ejercicio: 'Fondos', series: 2, repeticiones: 12 },
      ejercicioActivo: { id: 'e2', nombre: 'Fondos', grupoMuscular: 'Pecho', implemento: 'Corporal' },
      ultimaSesion: { fecha: '2026-11-25', series: [{ peso: 0, repeticiones: 9 }] },
    });
    expect(valores('reps', 2)).toEqual(['9', '9']);
  });

  test('con plan: true, igual que antes (las reps del plan)', async () => {
    await montar({
      item: { ejercicio: 'Press de banca', series: 2, repeticiones: 12, plan: true },
      ultimaSesion: { fecha: '2026-11-25', series: [{ peso: 60, repeticiones: 10 }] },
    });
    expect(valores('reps', 2)).toEqual(['12', '12']);
    expect(valores('peso', 2)).toEqual(['60', '60']);
  });
});

describe('CA-4: «Rutina terminada» con las cifras actuales', () => {
  const serie = (peso, repeticiones) => ({ peso, repeticiones });
  const reg = (id, fecha, creadoEn, series) => ({
    id,
    fecha,
    creadoEn,
    ejercicio: 'Press banca',
    grupoMuscular: 'Pecho',
    implemento: 'Barra',
    series: series.length,
    seriesDetalle: series.map((s, i) => ({ serie: i + 1, ...s })),
  });
  const HOY = '2026-12-02';
  const antes = reg('a', HOY, 100, [serie(40, 10)]);
  const r1 = reg('r1', HOY, 1000, [serie(60, 10), serie(60, 10)]);
  const r2 = reg('r2', HOY, 2000, [serie(50, 10)]);
  const otroDia = reg('x', '2026-12-01', 3000, [serie(50, 10)]);

  test('los ids son los registros de fuerza del día creados desde que empezó la rutina', () => {
    const lista = [r2, r1, antes, otroDia, { id: 'c', fecha: HOY, creadoEn: 2500, tipo: 'cardio' }];
    expect(idsRegistrosRutina(lista, { empezadaEn: 900 }, HOY)).toEqual(['r2', 'r1']);
    expect(idsRegistrosRutina(lista, { empezadaEn: 1500 }, HOY)).toEqual(['r2']);
    // `iniciadaEn` se desplaza con una pausa larga: sin `empezadaEn` no hay ids.
    expect(idsRegistrosRutina(lista, { iniciadaEn: 900 }, HOY)).toEqual([]);
    expect(idsRegistrosRutina(lista, {}, HOY)).toEqual([]);
  });

  test('el saneado conserva ids válidos (máx. 50) y sin ids sigue valiendo', async () => {
    const base = { fecha: HOY, nombre: 'Empuje', minutos: 30, ejercicios: 2, series: 3, volumen: 1700, records: [] };
    expect(sanearResumenRutina({ ...base, ids: ['r1', 'r2'] }).ids).toEqual(['r1', 'r2']);
    expect('ids' in sanearResumenRutina({ ...base, ids: [1] })).toBe(false);
    expect('ids' in sanearResumenRutina({ ...base, ids: Array.from({ length: 51 }, (_, i) => `i${i}`) })).toBe(false);
    expect('ids' in sanearResumenRutina(base)).toBe(false);
    await guardarResumenRutina(HOY, { ...base, ids: ['r1'] });
    expect((await leerResumenRutina()).ids).toEqual(['r1']);
  });

  test('la tarjeta recalcula con lo que sigue existiendo; sin ids muestra lo guardado; sin registros, 0', async () => {
    const resumen = { fecha: HOY, nombre: 'Empuje', minutos: 30, ejercicios: 2, series: 3, volumen: 1700, records: [], ids: ['r1', 'r2'] };
    const r1Editado = reg('r1', HOY, 1000, [serie(60, 10)]);
    expect(cifrasResumenRutina(resumen, [r1Editado, r2])).toEqual({ series: 2, volumen: 1100 });
    expect(cifrasResumenRutina(resumen, [])).toEqual({ series: 0, volumen: 0 });
    const { ids: _ids, ...antiguo } = resumen;
    expect(cifrasResumenRutina(antiguo, [r1Editado])).toEqual({ series: 3, volumen: 1700 });

    await render(<TarjetaResumenRutina resumen={resumen} entrenamientos={[r1Editado, r2]} onCerrar={jest.fn()} />);
    const etiqueta = screen.getByTestId('resumen-rutina').props.accessibilityLabel;
    expect(etiqueta).toContain('2 series');
    expect(etiqueta).toMatch(/kilos movidos 1100\skg/);
  });
});

describe('CA-5: aviso con varios récords', () => {
  test('«y» antes del último y el texto de uno no cambia', () => {
    expect(textoNuevosRecords(['Press banca', 'Remo'])).toBe('¡Nuevos récords! Press banca y Remo');
    expect(textoNuevosRecords(['Press banca', 'Remo', 'Sentadilla'])).toBe('¡Nuevos récords! Press banca, Remo y Sentadilla');
    expect(textoNuevoRecord('Sentadilla', 70)).toMatch(/^¡Nuevo récord! Sentadilla 70\skg$/);
  });
});

describe('CA-4 y CA-5 en Entrenos: rutina de dos ejercicios con récord en los dos', () => {
  const vaciar = () =>
    act(async () => {
      for (let i = 0; i < 25; i += 1) await Promise.resolve();
    });
  const pulsar = async (name) => {
    await fireEvent.press(screen.getByRole('button', { name }));
    await vaciar();
  };
  function Entrenos({ inicial }) {
    const [lista, setLista] = useState(inicial);
    return <EntrenamientosView entrenamientos={lista} onEntrenamientosActualizados={setLista} />;
  }
  const viejo = (id, ejercicio) => ({
    id,
    fecha: '2026-01-05',
    creadoEn: 1,
    ejercicio,
    grupoMuscular: 'Espalda',
    implemento: 'Barra',
    series: 1,
    seriesDetalle: [{ serie: 1, peso: 40, repeticiones: 10 }],
  });

  test('el aviso nombra los dos récords y el resumen guarda los ids de la sesión', async () => {
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
    const historia = [viejo('v1', 'Remo'), viejo('v2', 'Curl')];
    await AsyncStorage.setItem(storage.STORAGE_KEY, JSON.stringify(historia));
    const rutina = {
      id: 'r1',
      nombre: 'Tirón',
      creadoEn: 1,
      actualizadoEn: 1,
      ejercicios: [
        { ejercicio: 'Remo', grupoMuscular: 'Espalda', implemento: 'Barra', series: 1, repeticiones: 10 },
        { ejercicio: 'Curl', grupoMuscular: 'Espalda', implemento: 'Barra', series: 1, repeticiones: 10 },
      ],
    };
    await AsyncStorage.setItem(STORAGE_KEY_RUTINAS, JSON.stringify([rutina]));
    await render(<Entrenos inicial={historia} />);
    await vaciar();
    await pulsar('Rutinas: abrir la lista');
    await pulsar('Empezar rutina Tirón');
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '60');
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '10');
    await pulsar('Guardar y seguir: pasar a Curl');
    await fireEvent.changeText(screen.getByLabelText('Peso en kilogramos, serie 1'), '50');
    await fireEvent.changeText(screen.getByLabelText('Repeticiones, serie 1'), '10');
    await pulsar('Terminar y guardar ejercicio');
    await waitFor(() => expect(screen.getByLabelText('¡Nuevos récords! Remo y Curl')).toBeTruthy());
    const guardados = await storage.cargarEntrenamientos();
    const deHoy = guardados.filter((r) => r.fecha === obtenerFechaLocal()).map((r) => r.id);
    await waitFor(async () => expect((await leerResumenRutina())?.ids?.slice().sort()).toEqual(deHoy.slice().sort()));
    expect(deHoy).toHaveLength(2);
  });
});
