/**
 * Spec 279: «Mi próxima sesión» dice lo que pasó y carga todas las series (CA-1 a CA-8).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { render, screen } from '@testing-library/react-native';
import ModalProgresoEjercicio from '../src/components/entrenamientos/ModalProgresoEjercicio';
import {
  decidirProgresion,
  limpiarSesiones,
  objetivoDesdeProgresion,
  sesionesDeEjercicio,
  textoPrevias,
  textoProgresion,
  textoSeriesSugerencia,
} from '../src/utils/progresionSugerida';
import {
  STORAGE_KEY_PROGRESION_PENDIENTE,
  guardarProgresionPendiente,
} from '../src/services/progresionPendiente';
import {
  construirContextoProgresion,
  construirPromptProgresion,
  firmaProgresionIA,
} from '../src/utils/progresionIA';

const ADULTO = { onboardingCompletado: true, fechaNacimiento: '1995-05-05' };
const FECHAS = ['2026-11-01', '2026-11-04', '2026-11-07', '2026-11-10'];
let n = 0;
const reg = (fecha, series, { ejercicio = 'Press banca', implemento = 'Barra', segundos = false } = {}) => ({
  id: `r${(n += 1)}`,
  ejercicio,
  fecha,
  grupoMuscular: 'Pecho',
  implemento,
  creadoEn: n,
  series: series.length,
  seriesDetalle: series.map(([peso, repeticiones], i) => ({
    serie: i + 1,
    peso,
    repeticiones,
    ...(segundos ? { segundos: true } : {}),
  })),
});
const ses = (lista, opciones) => lista.map((series, i) => reg(FECHAS[i], series, opciones));
const decidir = (entrenamientos, extra = {}) =>
  decidirProgresion({ entrenamientos, nombre: extra.nombre ?? 'Press banca', menor: false, ...extra });
const reps = (lista, peso = 0) => lista.map((r) => [peso, r]);

// R4-1 y R4-3: la serie corta es la 3 y la de 60,5 kg no debe perderse.
const BANCA = ses([
  [[60.5, 8], [62.5, 8], [62.5, 7]],
  [[60.5, 9], [62.5, 9], [62.5, 8]],
  [[60.5, 10], [62.5, 10], [62.5, 9]],
]);
const DOMINADAS_OPC = { ejercicio: 'Dominadas', implemento: 'Corporal' };
const DOMINADAS = ses([reps([5, 5, 4]), reps([6, 5, 4]), reps([7, 6, 4])], DOMINADAS_OPC);
const rutina = (series, repeticiones) => [
  { nombre: 'A', ejercicios: [{ ejercicio: 'Press banca', series, repeticiones }] },
];

describe('CA-1 a CA-3: la serie de la sesión y «Repite» de verdad', () => {
  it('banca 60,5 × 10 · 62,5 × 10 · 62,5 × 9: serie 3, 9 de 10, series de trabajo tal cual', () => {
    const d = decidir(BANCA);
    expect(d.tipo).toBe('repetir');
    expect(d.motivo).toMatchObject({ codigo: 'serieCorta', serie: 3, hechas: 9, meta: 10 });
    expect(d.series).toEqual([{ peso: 62.5, repeticiones: 10 }, { peso: 62.5, repeticiones: 9 }]);
    const t = textoProgresion(d);
    expect(t.porque).toBe('La última vez la serie 3 se quedó en 9 de 10 repeticiones.');
    expect(t.titulo).toMatch(/^Repite 62,5\skg × 10, 9$/);
  });

  it('dominadas 7 · 6 · 4: repite 7, 6, 4', () => {
    const d = decidir(DOMINADAS, { nombre: 'Dominadas' });
    expect(d.tipo).toBe('repetir');
    expect(d.series.map((s) => s.repeticiones)).toEqual([7, 6, 4]);
    expect(textoProgresion(d).titulo).toBe('Repite 7, 6, 4 repeticiones');
    expect(textoProgresion(d).porque).toBe('La última vez la serie 2 se quedó en 6 de 7 repeticiones.');
  });

  it('en tiempo, la unidad en cada serie', () => {
    const lista = ses([[[0, 45], [0, 45]], [[0, 45], [0, 45]], [[0, 45], [0, 40]]], {
      ejercicio: 'Plancha',
      implemento: 'Corporal',
      segundos: true,
    });
    const d = decidir(lista, { nombre: 'Plancha' });
    expect(d.series).toEqual([
      { peso: 0, repeticiones: 45, segundos: true },
      { peso: 0, repeticiones: 40, segundos: true },
    ]);
    const t = textoProgresion(d);
    expect(t.titulo).toMatch(/^Repite 45\ss, 40\ss$/);
    expect(t.porque).toMatch(/^La última vez la serie 2 se quedó en 40 de 45\ss\.$/);
  });

  it('rutina de 4 series y la última de 3 con una corta: rellena la cuarta con el objetivo', () => {
    const lista = ses([reps([10, 10, 10, 10], 60), reps([10, 10, 10, 10], 60), reps([10, 10, 9], 60)]);
    const d = decidir(lista, { rutinas: rutina(4, 10) });
    expect(d.series.map((s) => s.repeticiones)).toEqual([10, 10, 9, 10]);
    expect(d.series.every((s) => s.peso === 60)).toBe(true);
  });

  it('rutina de 2 series y la última de 3 con una corta: las 2 primeras tal cual', () => {
    const lista = ses([reps([10, 10, 10], 60), reps([10, 10, 10], 60), reps([10, 9, 10], 60)]);
    const d = decidir(lista, { rutinas: rutina(2, 10) });
    expect(d.tipo).toBe('repetir');
    expect(d.series).toEqual([{ peso: 60, repeticiones: 10 }, { peso: 60, repeticiones: 9 }]);
  });

  it('falta una serie: «La última vez hiciste 2 de 3 series.»', () => {
    const lista = ses([reps([10, 10, 10], 60), reps([10, 10, 10], 60), reps([10, 10], 60)]);
    const d = decidir(lista, { rutinas: rutina(3, 10) });
    expect(d.motivo).toMatchObject({ codigo: 'serieCorta', faltanSeries: true, hechas: 2, objetivo: 3 });
    expect(textoProgresion(d).porque).toBe('La última vez hiciste 2 de 3 series.');
    expect(textoProgresion(d).porque).not.toMatch(/quedaste corto/);
  });

  it('topeReps (menor): las series no cambian y el título las nombra todas', () => {
    const lista = ses([reps([15, 15, 15], 80), reps([15, 15, 15], 80), reps([15, 15, 15], 80)]);
    const d = decidir(lista, { menor: true });
    expect(d.motivo.codigo).toBe('topeReps');
    expect(d.series).toEqual(reps([15, 15, 15], 80).map(([peso, repeticiones]) => ({ peso, repeticiones })));
    expect(textoProgresion(d).titulo).toMatch(/^Repite 80\skg × 15, 15, 15$/);
  });
});

describe('CA-4 y CA-5: series de menos peso (previas)', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('banca: previas 60,5 × 10 y su línea', () => {
    const d = decidir(BANCA);
    expect(d.previas).toEqual([{ peso: 60.5, repeticiones: 10 }]);
    expect(textoPrevias(d)).toMatch(/^Antes, como la última vez: 60,5\skg × 10\.$/);
  });

  it('vacías en descarga, peso corporal y con rutina; sin línea', () => {
    const x = (p) => [[60, 8], [p, 8], [p, 8], [p, 8]];
    const descarga = decidir(ses([x(80), x(80), x(80), x(80)]));
    expect(descarga.tipo).toBe('descarga');
    expect(descarga.previas).toEqual([]);
    expect(decidir(DOMINADAS, { nombre: 'Dominadas' }).previas).toEqual([]);
    const conRutina = decidir(BANCA, { rutinas: rutina(3, 10) });
    expect(conRutina.previas).toEqual([]);
    expect(textoPrevias(conRutina)).toBeNull();
  });

  it('objetivoDesdeProgresion trae las previas delante', () => {
    const lista = ses([
      [[60.5, 8], [62.5, 8], [62.5, 8]],
      [[60.5, 9], [62.5, 9], [62.5, 8]],
      [[60.5, 10], [62.5, 10], [62.5, 10]],
    ]);
    const d = decidir(lista);
    expect(d.tipo).toBe('subirReps');
    expect(objetivoDesdeProgresion(d, { fecha: d.basadaEn }).series).toEqual([
      { peso: 60.5, repeticiones: 10 },
      { peso: 62.5, repeticiones: 11 },
      { peso: 62.5, repeticiones: 10 },
    ]);
  });

  it('guardarProgresionPendiente guarda las 3 series y el aviso las nombra', async () => {
    await guardarProgresionPendiente('Press banca', decidir(BANCA));
    const mapa = JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_PROGRESION_PENDIENTE));
    const guardada = Object.values(mapa)[0];
    expect(guardada.series).toEqual([
      { peso: 60.5, repeticiones: 10 },
      { peso: 62.5, repeticiones: 10 },
      { peso: 62.5, repeticiones: 9 },
    ]);
    expect(textoSeriesSugerencia(guardada)).toMatch(/^60,5\skg × 10, 62,5\skg × 10, 62,5\skg × 9$/);
  });

  it('topeReps (menor) con una serie de menos peso: previas y 4 series guardadas', async () => {
    const lista = ses([
      reps([15, 15, 15], 80),
      reps([15, 15, 15], 80),
      [[60, 15], [80, 15], [80, 15], [80, 15]],
    ]);
    const d = decidir(lista, { menor: true });
    expect(d.motivo.codigo).toBe('topeReps');
    expect(d.previas).toEqual([{ peso: 60, repeticiones: 15 }]);
    expect(d.series).toEqual(reps([15, 15, 15], 80).map(([peso, repeticiones]) => ({ peso, repeticiones })));
    await guardarProgresionPendiente('Press banca', d);
    const guardada = Object.values(JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_PROGRESION_PENDIENTE)))[0];
    expect(guardada.series).toHaveLength(4);
    expect(guardada.series[0]).toEqual({ peso: 60, repeticiones: 15 });
  });
});

describe('CA-5 y CA-6: tarjeta', () => {
  const montar = (entrenamientos, nombre = 'Press banca') =>
    render(
      <ModalProgresoEjercicio visible nombreEjercicio={nombre} entrenamientos={entrenamientos} onCerrar={jest.fn()} perfil={ADULTO} />
    );
  let fetchOriginal;
  beforeEach(async () => {
    await AsyncStorage.clear();
    fetchOriginal = global.fetch;
    global.fetch = jest.fn();
  });
  afterEach(() => {
    global.fetch = fetchOriginal;
  });

  it('banca: la línea de las series de menos peso', async () => {
    await montar(BANCA);
    expect(await screen.findByText(/^Antes, como la última vez: 60,5\skg × 10\.$/)).toBeTruthy();
  });

  it('sin previas no hay línea', async () => {
    await montar(DOMINADAS, 'Dominadas');
    expect(await screen.findByText('Repite 7, 6, 4 repeticiones')).toBeTruthy();
    expect(screen.queryByText(/^Antes, como la última vez/)).toBeNull();
  });

  it('dominadas con 2 sesiones: el objetivo de Live Mode y cuántas llevas', async () => {
    await montar(DOMINADAS.slice(0, 2), 'Dominadas');
    expect(await screen.findByText('Próxima vez: Mi peso × 7 · Mi peso × 6 · Mi peso × 5')).toBeTruthy();
    expect(
      screen.getByText('Una repetición más que la última vez · Con 3 sesiones te doy una sugerencia completa: llevas 2.')
    ).toBeTruthy();
    expect(screen.queryByText('Necesito más sesiones para recomendarte')).toBeNull();
    expect(screen.queryByRole('button', { name: /Usar en mi próxima sesión/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Explicar con IA mi próxima sesión/ })).toBeNull();
  });

  it('plancha con 2 sesiones: el texto de siempre', async () => {
    const lista = ses([[[0, 45]], [[0, 45]]], { ejercicio: 'Plancha', implemento: 'Corporal', segundos: true });
    await montar(lista, 'Plancha');
    expect(await screen.findByText('Necesito más sesiones para recomendarte')).toBeTruthy();
  });
});

describe('CA-7 y CA-8: IA', () => {
  const contextoDe = (entrenamientos, nombre) => {
    const decision = decidir(entrenamientos, { nombre });
    const sesiones = limpiarSesiones(sesionesDeEjercicio(entrenamientos, nombre)).validas;
    return construirContextoProgresion({ nombre, decision, sesiones, perfil: ADULTO });
  };

  it('dominadas: motivo de la app y sin 7, 7, 7', () => {
    const c = contextoDe(DOMINADAS, 'Dominadas');
    expect(c.porque).toBe('La última vez la serie 2 se quedó en 6 de 7 repeticiones.');
    const prompt = construirPromptProgresion(c);
    expect(prompt).toContain('MOTIVO DE LA APP: La última vez la serie 2 se quedó en 6 de 7 repeticiones.');
    expect(prompt).toContain('repetir las mismas series de la última vez');
    expect(prompt).toContain('Explica la sugerencia con ese motivo; no des otro');
    expect(prompt).not.toMatch(/7, 7, 7/);
  });

  it('banca: las series del contexto llevan las previas delante', () => {
    const c = contextoDe(BANCA, 'Press banca');
    expect(c.series).toEqual([
      { peso: 60.5, repeticiones: 10 },
      { peso: 62.5, repeticiones: 10 },
      { peso: 62.5, repeticiones: 9 },
    ]);
  });

  it('la firma cambia si cambia el porqué', () => {
    const c = contextoDe(DOMINADAS, 'Dominadas');
    expect(firmaProgresionIA({ ...c, porque: 'Otro motivo.' })).not.toBe(firmaProgresionIA(c));
  });
});
