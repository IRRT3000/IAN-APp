/**
 * Spec 268: plancha en segundos en el editor (CA-1, CA-2), progreso sin peso (CA-3, CA-4), récords al editar
 * (CA-5), análisis desactualizado al cambiar las series (CA-6) y consejo de progreso concreto (CA-7).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import EditorRutina from '../src/components/entrenamientos/EditorRutina';
import ModalProgresoEjercicio from '../src/components/entrenamientos/ModalProgresoEjercicio';
import TarjetaResumenRutina from '../src/components/entrenamientos/TarjetaResumenRutina';
import TarjetaAnalisisSesion from '../src/components/entrenamientos/TarjetaAnalisisSesion';
import * as alertUtils from '../src/utils/alertUtils';
import * as gemini from '../src/services/gemini';
import { claveAnalisisSesion, __reiniciarAnalisisSesionParaTests } from '../src/services/analisisSesion';
import { explicarProgreso } from '../src/services/explicacionProgreso';
import { esAnalisisSesionValido, firmaSeriesSesion, firmaSesion } from '../src/utils/analisisSesion';
import { construirContextoProgreso, construirPromptExplicacionProgreso } from '../src/utils/explicacionProgreso';
import { ultimaSesionEjercicio } from '../src/utils/progresoEjercicio';
import { recordsResumenRutina, textoSeriesRutina } from '../src/utils/rutinas';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/services/haptics', () => {
  const real = jest.requireActual('../src/services/haptics');
  return Object.fromEntries(Object.keys(real).map((k) => [k, typeof real[k] === 'function' ? jest.fn() : real[k]]));
});
jest.mock('../src/services/sonidos', () => ({
  ...jest.requireActual('../src/services/sonidos'),
  reproducirSonido: jest.fn(),
}));

const HOY = '2026-11-30';
const AYER = '2026-11-29';

const reg = (id, ejercicio, fecha, series, extra = {}) => ({
  id,
  ejercicio,
  fecha,
  grupoMuscular: 'Pecho',
  implemento: 'Barra',
  series: series.length,
  seriesDetalle: series.map((s, i) => ({ serie: i + 1, ...s })),
  creadoEn: Number(fecha.replace(/-/g, '')),
  ...extra,
});
const s = (peso, repeticiones, extra = {}) => ({ peso, repeticiones, ...extra });

const vaciar = async () => {
  await act(async () => {});
  await act(async () => {});
};

beforeEach(async () => {
  await AsyncStorage.clear();
  __reiniciarAnalisisSesionParaTests();
  jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe('CA-1: editor de rutinas con «Segundos»', () => {
  const PLANCHA = {
    ejercicio: 'Plancha isométrica abdominal',
    grupoMuscular: 'Core',
    implemento: 'Corporal',
    series: 3,
    repeticiones: 30,
    pesoKg: 20,
  };
  const BANCA = { ejercicio: 'Press banca', grupoMuscular: 'Pecho', implemento: 'Barra', series: 3, repeticiones: 10 };

  test('una plancha sin `segundos` abre con «30» en «Segundos», sin Reps ni Peso; guarda segundos y sin peso', async () => {
    const onGuardado = jest.fn();
    await render(
      <EditorRutina
        inicial={{ nombre: 'Core', ejercicios: [PLANCHA, BANCA] }}
        rutinas={[]}
        onGuardado={onGuardado}
        onCancelar={jest.fn()}
      />
    );
    const campo = screen.getByLabelText('Segundos de Plancha isométrica abdominal');
    expect(campo.props.value).toBe('30');
    expect(campo.props.keyboardType).toBe('number-pad');
    expect(screen.queryByLabelText('Repeticiones de Plancha isométrica abdominal')).toBeNull();
    expect(screen.queryByLabelText('Peso de Plancha isométrica abdominal')).toBeNull();
    expect(screen.getByText('3 series · 30 s')).toBeTruthy();
    // Un ejercicio con peso sigue con Reps y Peso.
    expect(screen.getByLabelText('Repeticiones de Press banca')).toBeTruthy();
    expect(screen.getByLabelText('Peso de Press banca')).toBeTruthy();

    await fireEvent.changeText(campo, '250');
    expect(screen.getByText('Segundos de 1 a 200.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Guardar rutina' })).toBeDisabled();

    await fireEvent.changeText(screen.getByLabelText('Segundos de Plancha isométrica abdominal'), '40');
    expect(screen.queryByText('Segundos de 1 a 200.')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar rutina' }));
    await waitFor(() => expect(onGuardado).toHaveBeenCalled());
    const [plancha, banca] = onGuardado.mock.calls[0][0][0].ejercicios;
    expect(plancha).toMatchObject({ segundos: true, repeticiones: 40 });
    expect('pesoKg' in plancha).toBe(false);
    expect('repsTexto' in plancha).toBe(false);
    expect(banca).toMatchObject({ repeticiones: 10 });
    expect('segundos' in banca).toBe(false);
  });

  test('vacío vale y se guarda como null', async () => {
    const onGuardado = jest.fn();
    await render(
      <EditorRutina
        inicial={{ nombre: 'Core', ejercicios: [{ ...PLANCHA, repeticiones: null, segundos: true }] }}
        rutinas={[]}
        onGuardado={onGuardado}
        onCancelar={jest.fn()}
      />
    );
    expect(screen.getByLabelText('Segundos de Plancha isométrica abdominal').props.value).toBe('');
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar rutina' }));
    await waitFor(() => expect(onGuardado).toHaveBeenCalled());
    expect(onGuardado.mock.calls[0][0][0].ejercicios[0]).toMatchObject({ segundos: true, repeticiones: null });
  });
});

describe('CA-2: textoSeriesRutina en segundos', () => {
  test('«3 series · 30 s», «1 serie · 30 s» y sin segundos «3 series»', () => {
    expect(textoSeriesRutina({ series: 3, repeticiones: 30, segundos: true })).toBe('3 series · 30 s');
    expect(textoSeriesRutina({ series: 1, repeticiones: 30, segundos: true })).toBe('1 serie · 30 s');
    expect(textoSeriesRutina({ series: 3, repeticiones: null, segundos: true })).toBe('3 series');
    expect(textoSeriesRutina({ series: 3, repeticiones: 10, pesoKg: 60 })).toBe('3 series · 10 reps · 60 kg');
  });
});

describe('CA-3 y CA-4: progreso sin peso', () => {
  const montar = async (nombre, entrenamientos) => {
    await render(
      <ModalProgresoEjercicio visible nombreEjercicio={nombre} entrenamientos={entrenamientos} onCerrar={jest.fn()} hoy={HOY} />
    );
    await vaciar();
  };

  test('dominadas: «Peso corporal × 10», sin pestañas de peso, sin «1RM» por fila ni su nota', async () => {
    await montar('Dominadas', [
      reg('d1', 'Dominadas', AYER, [s(0, 8)], { implemento: 'Corporal' }),
      reg('d2', 'Dominadas', HOY, [s(0, 10)], { implemento: 'Corporal' }),
    ]);
    expect(screen.getByText('Peso corporal × 10')).toBeTruthy();
    expect(screen.getByText('Peso corporal × 8')).toBeTruthy();
    expect(screen.getByLabelText(/: peso corporal por 10\. Abrir sesión$/)).toBeTruthy();
    expect(screen.queryByLabelText(/1RM/)).toBeNull();
    expect(screen.queryByRole('radio', { name: '1RM estimado' })).toBeNull();
    expect(screen.queryByRole('radio', { name: 'Peso máximo' })).toBeNull();
    expect(screen.queryByRole('radio', { name: 'Volumen' })).toBeNull();
    expect(screen.getByRole('radio', { name: 'Repeticiones' })).toBeChecked();
    expect(screen.queryByText('1RM —')).toBeNull();
    expect(screen.queryByText(/^1RM: el peso que podrías levantar/)).toBeNull();
  });

  test('press banca sigue igual: pestañas de peso, «80 kg × 8», «1RM …» y la nota', async () => {
    await montar('Press banca', [reg('b1', 'Press banca', AYER, [s(77.5, 8)]), reg('b2', 'Press banca', HOY, [s(80, 8)])]);
    expect(screen.getByText('80 kg × 8')).toBeTruthy();
    expect(screen.getByRole('radio', { name: '1RM estimado' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Peso máximo' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Volumen' })).toBeTruthy();
    expect(screen.getAllByText(/^1RM \d/).length).toBe(2);
    expect(screen.getByText(/^1RM: el peso que podrías levantar/)).toBeTruthy();
    expect(screen.getByLabelText(/: 80 kilos por 8, 1RM .+\. Abrir sesión$/)).toBeTruthy();
  });
});

describe('CA-5: récords de la tarjeta «Rutina terminada»', () => {
  const ANTES = reg('a0', 'Press inclinado', AYER, [s(30, 9)]);
  const hoy = (series, id = 'a1', creadoEn = 1000) => reg(id, 'Press inclinado', HOY, series, { creadoEn });
  const resumen = { fecha: HOY, nombre: 'Empuje', minutos: 30, ejercicios: 1, series: 1, volumen: 270, records: [], ids: ['a1'] };

  test('editar a una serie mejor añade el récord; sin ids, lo guardado', () => {
    expect(recordsResumenRutina(resumen, [ANTES, hoy([s(30, 9)])])).toEqual([]);
    expect(recordsResumenRutina(resumen, [ANTES, hoy([s(32.5, 8)])])).toEqual(['Press inclinado']);
    const { ids: _ids, ...antiguo } = { ...resumen, records: ['Remo'] };
    expect(recordsResumenRutina(antiguo, [ANTES, hoy([s(32.5, 8)])])).toEqual(['Remo']);
  });

  test('sin repetir ejercicio, en el orden en que se hicieron y sin los ids borrados', () => {
    const remoAntes = reg('r0', 'Remo', AYER, [s(50, 8)]);
    const remo = reg('r1', 'Remo', HOY, [s(55, 8)], { creadoEn: 500 });
    const lista = [ANTES, remoAntes, hoy([s(32.5, 8)], 'a1', 1000), hoy([s(35, 6)], 'a2', 1100), remo];
    const conIds = { ...resumen, ids: ['a1', 'a2', 'r1', 'borrado'] };
    expect(recordsResumenRutina(conIds, lista)).toEqual(['Remo', 'Press inclinado']);
  });

  test('la tarjeta muestra «Récords: Press inclinado» tras la edición', async () => {
    await render(<TarjetaResumenRutina resumen={resumen} entrenamientos={[ANTES, hoy([s(32.5, 8)])]} onCerrar={jest.fn()} />);
    await vaciar();
    expect(screen.getByText('Récords: Press inclinado')).toBeTruthy();
  });
});

describe('CA-6: análisis desactualizado al cambiar las series', () => {
  const R1 = reg('e1', 'Sentadilla', HOY, [s(80, 8), s(80, 8)], { grupoMuscular: 'Piernas' });
  const R2 = reg('e2', 'Remo', HOY, [s(50, 10)]);
  const ANALISIS = { resumen: 'Buena sesión.', puntos: ['Igualas la última vez.'], sugerencia: null };

  test('firmaSeriesSesion cambia con el peso o las reps y no al reordenar', () => {
    const base = firmaSeriesSesion([R1, R2]);
    expect(typeof base).toBe('string');
    expect(firmaSeriesSesion([R2, R1])).toBe(base);
    expect(firmaSeriesSesion([reg('e1', 'Sentadilla', HOY, [s(82.5, 8), s(80, 8)]), R2])).not.toBe(base);
    expect(firmaSeriesSesion([reg('e1', 'Sentadilla', HOY, [s(80, 7), s(80, 8)]), R2])).not.toBe(base);
    expect(firmaSeriesSesion([reg('e1', 'Sentadilla', HOY, [s(80, 8, { tipo: 'fallo' }), s(80, 8)]), R2])).not.toBe(base);
  });

  test('esAnalisisSesionValido acepta con y sin firmaSeries y rechaza una que no es texto', () => {
    const entrada = { fecha: HOY, analisis: ANALISIS, creadoEn: 1 };
    expect(esAnalisisSesionValido(entrada)).toBe(true);
    expect(esAnalisisSesionValido({ ...entrada, firmaSeries: 'x' })).toBe(true);
    expect(esAnalisisSesionValido({ ...entrada, firmaSeries: 123 })).toBe(false);
  });

  const montar = async (extra) => {
    await AsyncStorage.setItem(
      claveAnalisisSesion(HOY),
      JSON.stringify({ fecha: HOY, analisis: ANALISIS, creadoEn: 1, firma: firmaSesion([R1, R2]), ...extra })
    );
    const editados = [reg('e1', 'Sentadilla', HOY, [s(82.5, 8), s(80, 8)], { grupoMuscular: 'Piernas' }), R2];
    await render(<TarjetaAnalisisSesion fecha={HOY} registrosDelDia={editados} entrenamientos={editados} />);
    await vaciar();
  };

  test('con firmaSeries distinta: nota nueva y «Volver a analizar», sin llamar a la IA', async () => {
    const espia = jest.spyOn(gemini, 'analizarSesionEntrenoConGemini');
    await montar({ firmaSeries: firmaSeriesSesion([R1, R2]) });
    expect(screen.getByText('Cambiaste los ejercicios o las series de este día después del análisis.')).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Volver a analizar mi sesión con IA/ })).toBeTruthy();
    expect(espia).not.toHaveBeenCalled();
  });

  test('un análisis guardado antes, sin firmaSeries, no se marca por series', async () => {
    await montar({});
    expect(screen.queryByText(/Cambiaste los ejercicios/)).toBeNull();
  });
});

describe('CA-7: «Explicar mi progreso» con la última sesión', () => {
  const PUNTOS = [
    { fecha: '2026-11-20', valor: 80 },
    { fecha: HOY, valor: 82.5 },
  ];
  const ULTIMA = {
    fecha: HOY,
    seriesTodas: [s(40, 10, { tipo: 'calentamiento' }), s(80, 8), s(80, 8), s(82.5, 6)],
  };

  test('sin última sesión, el contexto es igual que antes', () => {
    const c = construirContextoProgreso({ nombre: 'Press banca', metrica: 'pesoMaximo', puntos: PUNTOS });
    expect(c).toEqual({ ejercicio: 'Press banca', metrica: 'pesoMaximo', puntos: PUNTOS, agrupado: null });
    expect(construirPromptExplicacionProgreso(c)).not.toContain('ÚLTIMA SESIÓN');
  });

  test('con última sesión: series que cuentan, peso corporal, segundos y como mucho 10', () => {
    const c = construirContextoProgreso({ nombre: 'Press banca', metrica: 'pesoMaximo', puntos: PUNTOS, ultimaSesion: ULTIMA });
    expect(c.ultimaSesion).toEqual({
      fecha: HOY,
      series: [
        { peso: 80, repeticiones: 8 },
        { peso: 80, repeticiones: 8 },
        { peso: 82.5, repeticiones: 6 },
      ],
    });
    const muchas = { fecha: HOY, seriesTodas: Array.from({ length: 14 }, () => s(60, 10)) };
    expect(construirContextoProgreso({ nombre: 'Press banca', metrica: 'pesoMaximo', puntos: PUNTOS, ultimaSesion: muchas }).ultimaSesion.series).toHaveLength(10);
    const plancha = ultimaSesionEjercicio(
      [reg('p1', 'Plancha isométrica abdominal', HOY, [s(0, 40, { segundos: true })], { implemento: 'Corporal' })],
      'Plancha isométrica abdominal'
    );
    expect(
      construirContextoProgreso({ nombre: 'Plancha isométrica abdominal', metrica: 'maxSegundos', puntos: PUNTOS, ultimaSesion: plancha })
        .ultimaSesion.series
    ).toEqual([{ peso: 0, repeticiones: 40, segundos: true }]);
    expect(construirContextoProgreso({ nombre: 'Press banca', metrica: 'pesoMaximo', puntos: PUNTOS, ultimaSesion: { fecha: 'x', seriesTodas: [] } })).not.toHaveProperty('ultimaSesion');
  });

  test('el prompt escribe la última sesión y pide un consejo con cifras', () => {
    const c = construirContextoProgreso({ nombre: 'Press banca', metrica: 'mejor1RM', puntos: PUNTOS, ultimaSesion: ULTIMA });
    const prompt = construirPromptExplicacionProgreso({
      ...c,
      ultimaSesion: { fecha: HOY, series: [...c.ultimaSesion.series, { peso: 0, repeticiones: 10 }, { peso: 0, repeticiones: 40, segundos: true }] },
    });
    expect(prompt).toContain('ÚLTIMA SESIÓN (');
    expect(prompt).toContain('80 kg × 8, 80 kg × 8, 82,5 kg × 6, peso corporal × 10, 40 s');
    expect(prompt).toContain('2,5 kg');
    expect(prompt).toContain('Nunca un consejo sin cifras como «mantén la constancia» o «cuida la técnica».');
    expect(prompt.match(/mantén la constancia/g)).toHaveLength(1);
    expect(prompt).toContain('No inventes datos');
    expect(prompt).toContain('El valor es un 1RM estimado');
    expect(prompt).toMatch(/nada médico/);
  });

  test('explicarProgreso pasa la última sesión al contexto', async () => {
    const pedir = jest.fn(async () => ({ explicacion: { resumen: 'Subes poco a poco.', consejo: 'Prueba 82,5 kg × 8.' } }));
    await explicarProgreso({ nombre: 'Press banca', metrica: 'pesoMaximo', puntos: PUNTOS, ultimaSesion: ULTIMA, pedir });
    expect(pedir.mock.calls[0][0].ultimaSesion.series).toHaveLength(3);
  });
});
