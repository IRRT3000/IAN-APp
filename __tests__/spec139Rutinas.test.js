/**
 * Spec 139: rutinas con valores reales en las filas, «Subir a X kg» fuera del plan y el resumen «Rutina terminada».
 * Funciones puras (rutina en curso, `sumarHecho`, `resumenRutina`), el servicio y Entrenos completo con AsyncStorage
 * simulado (solo el catálogo, la calculadora y las miniaturas se sustituyen).
 */
import '../test-utils/setupComponentes';
import React, { useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import EntrenamientosView from '../src/components/EntrenamientosView';
import * as storage from '../src/services/storage';
import * as alertUtils from '../src/utils/alertUtils';
import * as sonidos from '../src/services/sonidos';
import { anunciar } from '../src/utils/accesibilidad';
import { STORAGE_KEY_RUTINAS } from '../src/services/rutinas';
import {
  CLAVE_RESUMEN_RUTINA,
  borrarResumenRutina,
  guardarResumenRutina,
  leerResumenRutina,
} from '../src/services/resumenRutina';
import { expandirSuperseries, resumenRutina, sanearRutinaEnCurso, sumarHecho } from '../src/utils/rutinas';
import { textoResumenRutina } from '../src/components/entrenamientos/TarjetaResumenRutina';

jest.mock('../src/components/CatalogoEjerciciosModal', () => () => null);
jest.mock('../src/components/CalculadoraPesoModal', () => () => null);
jest.mock('../src/components/MiniaturaEjercicio', () => () => null);
jest.mock('../src/utils/accesibilidad', () => ({
  ...jest.requireActual('../src/utils/accesibilidad'),
  anunciar: jest.fn(),
  anunciarError: jest.fn(),
}));

const HOY = storage.obtenerFechaLocal();
const haceDias = (n) => {
  const d = new Date();
  return storage.obtenerFechaLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate() - n));
};
const BANCA = 'Press de banca plano con barra';
const INCLINADO = 'Press inclinado con mancuernas';
const DOMINADAS = 'Dominadas';

const ej = (ejercicio, series = 3, repeticiones = 10, implemento = 'Barra') => ({
  ejercicio,
  grupoMuscular: 'Pecho',
  implemento,
  series,
  repeticiones,
});
const rutina = (ejercicios, nombre = 'Pecho') => ({ id: 'r139', nombre, ejercicios, creadoEn: 1, actualizadoEn: 1 });
const previo = (ejercicio, detalle, { dias = 3, implemento = 'Barra', id = 'p1' } = {}) => ({
  id,
  ejercicio,
  grupoMuscular: 'Pecho',
  implemento,
  fecha: haceDias(dias),
  creadoEn: 1,
  series: detalle.length,
  seriesDetalle: detalle.map(([peso, repeticiones], i) => ({ serie: i + 1, peso, repeticiones })),
});

const vaciar = () =>
  act(async () => {
    for (let i = 0; i < 25; i += 1) await Promise.resolve();
  });

function Entrenos({ inicial }) {
  const [lista, setLista] = useState(inicial);
  return <EntrenamientosView entrenamientos={lista} onEntrenamientosActualizados={setLista} />;
}

const montar = async ({ lista = [], rutinas = [], resumen = null } = {}) => {
  await AsyncStorage.setItem(storage.STORAGE_KEY, JSON.stringify(lista));
  if (rutinas.length) await AsyncStorage.setItem(STORAGE_KEY_RUTINAS, JSON.stringify(rutinas));
  if (resumen) await AsyncStorage.setItem(CLAVE_RESUMEN_RUTINA, JSON.stringify(resumen));
  const vista = await render(<Entrenos inicial={lista} />);
  await vaciar();
  return vista;
};
const pulsar = async (name) => {
  await fireEvent.press(screen.getByRole('button', { name }));
  await vaciar();
};
const empezar = async (nombre = 'Pecho') => {
  await pulsar('Rutinas: abrir la lista');
  await pulsar(`Empezar rutina ${nombre}`);
};
const peso = (n) => screen.getByLabelText(`Peso en kilogramos, serie ${n}`);
const reps = (n) => screen.getByLabelText(`Repeticiones, serie ${n}`);
const filas = () => screen.queryAllByLabelText(/^Peso en kilogramos, serie \d+$/);
const valores = () => filas().map((f, i) => `${f.props.value}/${reps(i + 1).props.value}`);
const casilla = (n) => screen.getByRole('checkbox', { name: `Serie ${n} hecha` });
const ultimaAlerta = () => espiaAlerta.mock.calls.at(-1);
const responder = async (texto) => {
  const boton = ultimaAlerta()[2].find((b) => b.text === texto);
  await act(async () => {
    await boton.onPress();
  });
  await vaciar();
};
const guardados = async () => JSON.parse(await AsyncStorage.getItem(storage.STORAGE_KEY));

let espiaAlerta;
beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  espiaAlerta = jest.spyOn(alertUtils, 'mostrarAlerta').mockImplementation(() => {});
  jest.spyOn(sonidos, 'reproducirSonido').mockImplementation(() => {});
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(false);
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe('funciones puras', () => {
  const base = { id: 'r1', nombre: ' Pecho ', ejercicios: [ej(BANCA)], indice: 0 };

  test('sanearRutinaEnCurso conserva iniciadaEn y hechos válidos y no añade undefined', () => {
    const sinCampos = sanearRutinaEnCurso(base);
    expect('iniciadaEn' in sinCampos).toBe(false);
    expect('hechos' in sinCampos).toBe(false);
    const hecho = { ejercicio: BANCA, series: 3, volumen: 1500, record: true };
    const rc = sanearRutinaEnCurso({
      ...base,
      iniciadaEn: 1000,
      hechos: [hecho, { ejercicio: '', series: 1, volumen: 0, record: false }, { ...hecho, series: -1 }, null],
    });
    expect(rc.iniciadaEn).toBe(1000);
    expect(rc.hechos).toEqual([hecho]);
    expect(rc.hechos[0]).not.toBe(hecho);
    expect('iniciadaEn' in sanearRutinaEnCurso({ ...base, iniciadaEn: 0 })).toBe(false);
    expect('iniciadaEn' in sanearRutinaEnCurso({ ...base, iniciadaEn: 1.5 })).toBe(false);
    expect(sanearRutinaEnCurso({ ...base, hechos: [] }).hechos).toEqual([]);
    const muchos = Array.from({ length: 15 }, (_, i) => ({ ...hecho, ejercicio: `E${i}` }));
    expect(sanearRutinaEnCurso({ ...base, hechos: muchos }).hechos).toHaveLength(12);
  });

  test('sumarHecho acumula por nombre normalizado (superserie: ejercicios distintos, no pasos) y hace OR del récord', () => {
    // CA-14: superserie de 2 ejercicios × 3 rondas = 6 pasos, 2 ejercicios.
    const pasos = expandirSuperseries([{ ...ej('Remo', 3, 8), superserie: true }, ej('Curl', 3, 8)]);
    expect(pasos).toHaveLength(6);
    let hechos = [];
    pasos.forEach((p, i) => {
      hechos = sumarHecho(hechos, { ejercicio: p.ejercicio, series: 1, volumen: 100, record: i === 2 });
    });
    expect(hechos).toEqual([
      { ejercicio: 'Remo', series: 3, volumen: 300, record: true },
      { ejercicio: 'Curl', series: 3, volumen: 300, record: false },
    ]);
    expect(sumarHecho(hechos, { ejercicio: 'remo ', series: 1, volumen: 0, record: false })[0].series).toBe(4);
    // Inmutable: la lista de antes no cambia.
    expect(hechos[0].series).toBe(3);
  });

  test('resumenRutina: minutos, totales y récords; sin hora o con más de 5 horas, sin tiempo', () => {
    const rc = {
      nombre: 'Pecho',
      iniciadaEn: 1_000_000,
      hechos: [
        { ejercicio: BANCA, series: 3, volumen: 1500, record: true },
        // CA-2: corporal y segundos suman 0 de volumen.
        { ejercicio: DOMINADAS, series: 3, volumen: 0, record: false },
      ],
    };
    expect(resumenRutina(rc, 1_000_000 + 42 * 60000)).toEqual({
      nombre: 'Pecho',
      minutos: 42,
      ejercicios: 2,
      series: 6,
      volumen: 1500,
      records: [BANCA],
    });
    expect(resumenRutina(rc, 1_000_000 + 300 * 60000).minutos).toBe(300);
    expect(resumenRutina(rc, 1_000_000 + 301 * 60000).minutos).toBeNull();
    expect(resumenRutina({ ...rc, iniciadaEn: undefined }, 5).minutos).toBeNull();
    expect(resumenRutina({ nombre: 'X' }, 5)).toMatchObject({ ejercicios: 0, series: 0, volumen: 0, records: [] });
  });

  test('Spec 176: sin pesas (0 kg) el resumen no habla de kilos movidos', () => {
    const texto = textoResumenRutina({ nombre: 'Casa', minutos: 20, ejercicios: 3, series: 9, volumen: 0, records: [] });
    expect(texto).not.toMatch(/kilos/);
  });

  test('textoResumenRutina lleva todo el resumen (CA-11)', () => {
    const texto = textoResumenRutina({ nombre: 'Pecho', minutos: 42, ejercicios: 2, series: 6, volumen: 1500, records: [] });
    expect(texto).toMatch(/^Rutina terminada: Pecho/);
    expect(texto).toContain('42 minutos');
    expect(texto).toContain('2 ejercicios');
    expect(texto).toContain('6 series');
    expect(texto).toContain('Sin récords hoy');
    expect(textoResumenRutina({ nombre: 'P', minutos: null, ejercicios: 1, series: 1, volumen: 0, records: ['A'] })).not.toMatch(
      /minuto/
    );
  });
});

describe('servicio resumenRutina', () => {
  test('guarda, lee y borra; un valor dañado se lee como null', async () => {
    const resumen = { nombre: 'Pecho', minutos: 10, ejercicios: 1, series: 3, volumen: 100, records: [] };
    expect(await guardarResumenRutina(HOY, resumen)).toEqual({ fecha: HOY, ...resumen });
    expect(await leerResumenRutina()).toEqual({ fecha: HOY, ...resumen });
    await borrarResumenRutina();
    expect(await leerResumenRutina()).toBeNull();
    await AsyncStorage.setItem(CLAVE_RESUMEN_RUTINA, '{roto');
    expect(await leerResumenRutina()).toBeNull();
    expect(await guardarResumenRutina('2026-13-40', resumen)).toBeNull();
  });
});

describe('filas rellenas en Live Mode', () => {
  // Spec 261 (CA-3): las reps también salen de la última vez (antes, las de la rutina: 10).
  test('CA-1: con sesión previa de 60/8, 60/8 y 57,5/6, las filas son 60/8, 60/8 y 57,5/6 como valores', async () => {
    await montar({ lista: [previo(BANCA, [[60, 8], [60, 8], [57.5, 6]])], rutinas: [rutina([ej(BANCA)])] });
    await empezar();
    expect(valores()).toEqual(['60/8', '60/8', '57,5/6']);
    expect(screen.queryByRole('header', { name: /La última vez/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Repetir(?! ese entreno)/ })).toBeNull(); // Spec 318: el vacío de detrás ofrece «Repetir ese entreno»
    expect(screen.queryByRole('button', { name: /^Usar objetivo/ })).toBeNull();
  });

  test('con menos series la vez anterior, las que faltan toman el peso de la última', async () => {
    await montar({ lista: [previo(BANCA, [[60, 8], [55, 8]])], rutinas: [rutina([ej(BANCA, 3)])] });
    await empezar();
    // Spec 261 (CA-3): y también sus reps.
    expect(valores()).toEqual(['60/8', '55/8', '55/8']);
  });

  test('CA-2: en peso corporal, solo las reps (sin peso)', async () => {
    await montar({
      lista: [previo(DOMINADAS, [[0, 8], [0, 8]], { implemento: 'Corporal' })],
      rutinas: [rutina([ej(DOMINADAS, 2, 8, 'Corporal')])],
    });
    await empezar();
    expect(valores()).toEqual(['/8', '/8']);
  });

  test('CA-3: sin sesión previa, las reps y el peso vacío', async () => {
    await montar({ rutinas: [rutina([ej(BANCA)])] });
    await empezar();
    expect(valores()).toEqual(['/10', '/10', '/10']);
  });

  test('CA-4: tocando o marcando solo las dos primeras filas, pregunta «¿Guardar la serie 3?»', async () => {
    await montar({ lista: [previo(BANCA, [[60, 8], [60, 8], [60, 8]])], rutinas: [rutina([ej(BANCA)])] });
    await empezar();
    await fireEvent.changeText(reps(1), '9');
    await fireEvent.press(casilla(2));
    await pulsar('Terminar y guardar ejercicio');
    const [titulo, , botones] = ultimaAlerta();
    expect(titulo).toBe('¿Hiciste la serie 3?');
    expect(botones.map((b) => b.text)).toEqual(['Cancelar', 'Sí, guardar 3 series', 'Guardar solo 2 series']);
    await responder('Guardar solo 2 series');
    await waitFor(async () => expect(await guardados()).toHaveLength(2));
    const nuevo = (await guardados()).find((r) => r.fecha === HOY);
    expect(nuevo.seriesDetalle).toHaveLength(2);
  });

  test('CA-5: «Saltar ejercicio» con las filas como las rellenó la app salta sin preguntar', async () => {
    await montar({
      lista: [previo(BANCA, [[60, 8], [60, 8], [60, 8]])],
      rutinas: [rutina([ej(BANCA), ej(INCLINADO)])],
    });
    await empezar();
    await pulsar(`Saltar ${BANCA}`);
    expect(espiaAlerta).not.toHaveBeenCalledWith('Saltar ejercicio', expect.anything(), expect.anything());
    expect(screen.getByText(INCLINADO)).toBeTruthy();
  });

  test('«Saltar ejercicio» con una fila marcada como hecha sí pregunta', async () => {
    await montar({
      lista: [previo(BANCA, [[60, 8], [60, 8], [60, 8]])],
      rutinas: [rutina([ej(BANCA), ej(INCLINADO)])],
    });
    await empezar();
    await fireEvent.press(casilla(1));
    await pulsar(`Saltar ${BANCA}`);
    expect(espiaAlerta).toHaveBeenCalledWith('Saltar ejercicio', expect.anything(), expect.anything());
  });

  test('CA-6: con objetivo de peso por doble progresión, «Subir a X kg» cambia el peso de las filas', async () => {
    await montar({ lista: [previo(BANCA, [[60, 12], [60, 12], [60, 12]])], rutinas: [rutina([ej(BANCA)])] });
    await empezar();
    // Spec 261 (CA-3): las reps de la última vez (12), no las de la rutina.
    expect(valores()).toEqual(['60/12', '60/12', '60/12']);
    await pulsar(/^Subir a 62,5 kg/);
    expect(filas().map((f) => f.props.value)).toEqual(['62,5', '62,5', '62,5']);
    expect(screen.queryByTestId('aviso-subir-peso')).toBeNull();
  });

  test('CA-13: sin historial, con peso en 2 de 3 filas se guardan 2 series sin error', async () => {
    await montar({ rutinas: [rutina([ej(BANCA)])] });
    await empezar();
    await fireEvent.changeText(peso(1), '50');
    await fireEvent.changeText(peso(2), '50');
    await pulsar('Terminar y guardar ejercicio');
    await waitFor(async () => expect(await guardados()).toHaveLength(1));
    expect((await guardados())[0].seriesDetalle).toHaveLength(2);
    expect(espiaAlerta).not.toHaveBeenCalledWith('Error', expect.anything());
  });

  test('CA-13 tras reanudar: la fila rellenada sin peso sigue contando como vacía', async () => {
    // Borrador tal como lo deja Live Mode tras escribir el peso de las filas 1 y 2 (la 3 la rellenó la app).
    await storage.guardarSesionActivaDraft({
      idEjercicio: 'r139-0',
      ejercicio: BANCA,
      grupoMuscular: 'Pecho',
      implemento: 'Barra',
      seriesDetalle: [
        { serie: 1, peso: '50', repeticiones: '10' },
        { serie: 2, peso: '50', repeticiones: '10' },
        { serie: 3, peso: '', repeticiones: '10', copiaAuto: true },
      ],
      fecha: HOY,
      rutina: { id: 'r139', nombre: 'Pecho', ejercicios: [ej(BANCA)], indice: 0, iniciadaEn: Date.now(), hechos: [] },
    });
    await montar({ rutinas: [rutina([ej(BANCA)])] });
    await waitFor(() => expect(peso(1).props.value).toBe('50'));
    await pulsar('Terminar y guardar ejercicio');
    await waitFor(async () => expect(await guardados()).toHaveLength(1));
    expect((await guardados())[0].seriesDetalle).toHaveLength(2);
  });

  test('el borrador solo devuelve copiaAuto si es exactamente true', async () => {
    await AsyncStorage.setItem(
      storage.STORAGE_KEY_SESION_ACTIVA_DRAFT,
      JSON.stringify({
        ejercicio: BANCA,
        seriesDetalle: [
          { serie: 1, peso: '', repeticiones: '8', copiaAuto: true },
          { serie: 2, peso: '', repeticiones: '8', copiaAuto: 'sí' },
        ],
      })
    );
    const leido = await storage.cargarSesionActivaDraft();
    expect(leido.seriesDetalle[0].copiaAuto).toBe(true);
    expect('copiaAuto' in leido.seriesDetalle[1]).toBe(false);
    // Y al guardar también: solo `true` se escribe.
    await storage.guardarSesionActivaDraft({ ...leido, seriesDetalle: [{ ...leido.seriesDetalle[0] }, { serie: 2, peso: '', repeticiones: '8', copiaAuto: 1 }] });
    const crudo = JSON.parse(await AsyncStorage.getItem(storage.STORAGE_KEY_SESION_ACTIVA_DRAFT));
    expect(crudo.seriesDetalle[0].copiaAuto).toBe(true);
    expect('copiaAuto' in crudo.seriesDetalle[1]).toBe(false);
  });

  test('una fila marcada como hecha y sin peso sigue dando error', async () => {
    await montar({ rutinas: [rutina([ej(BANCA)])] });
    await empezar();
    await fireEvent.changeText(peso(1), '50');
    await fireEvent.press(casilla(2));
    await fireEvent.changeText(peso(2), '');
    await pulsar('Terminar y guardar ejercicio');
    expect(await guardados()).toHaveLength(0);
    expect(screen.getByText(/Serie 2/)).toBeTruthy();
  });
});

describe('«Rutina terminada» en Entrenos', () => {
  const MIA = rutina([ej('Remo', 2, 8), ej('Curl', 2, 8)], 'Mía');

  const hacerRutina = async ({ lista = [] } = {}) => {
    await montar({ lista, rutinas: [MIA] });
    await empezar('Mía');
    await fireEvent.changeText(peso(1), '60');
    await fireEvent.changeText(peso(2), '60');
    await pulsar(/^Guardar y seguir/);
    await fireEvent.changeText(peso(1), '20');
    await fireEvent.changeText(peso(2), '20');
    await pulsar('Terminar y guardar ejercicio');
    await waitFor(() => expect(screen.getByTestId('resumen-rutina')).toBeTruthy());
  };

  test('CA-7, CA-10 y CA-11: tarjeta con nombre, minutos, ejercicios, series, volumen y récords; IA dentro', async () => {
    await hacerRutina({ lista: [previo('Remo', [[50, 8], [50, 8]])] });
    expect(screen.getByText('Rutina terminada')).toBeTruthy();
    expect(screen.getByText('Mía')).toBeTruthy();
    const etiqueta = screen.getByTestId('resumen-rutina').props.accessibilityLabel;
    expect(etiqueta).toMatch(/^Rutina terminada: Mía/);
    expect(etiqueta).toContain('0 minutos');
    expect(etiqueta).toContain('2 ejercicios');
    expect(etiqueta).toContain('4 series');
    // Misma cuenta que el resumen del día: 60×8×2 + 20×8×2.
    expect(etiqueta).toContain('kilos movidos 1280 kg');
    expect(screen.getByText('Récords: Remo')).toBeTruthy();
    expect(anunciar).toHaveBeenCalledWith(etiqueta);
    // CA-10: «Analizar mi sesión» una sola vez (dentro de la tarjeta).
    await waitFor(() => expect(screen.getAllByTestId('boton-analizar-sesion')).toHaveLength(1));
    // El récord va dentro del anuncio del resumen, no aparte (no se pisan).
    expect(anunciar).not.toHaveBeenCalledWith('Nuevo récord en Curl');
    await waitFor(async () =>
      expect(JSON.parse(await AsyncStorage.getItem(CLAVE_RESUMEN_RUTINA))).toMatchObject({ fecha: HOY, nombre: 'Mía' })
    );
  });

  test('sin récords: «Sin récords hoy»; «Cerrar» la quita y el análisis vuelve al pie', async () => {
    // Con un ejercicio repetido y sin récords (Spec 278: sin historial de estos ejercicios sería «Primera vez…»).
    await hacerRutina({ lista: [previo('Remo', [[80, 8], [80, 8]])] });
    expect(screen.getByText('Sin récords hoy')).toBeTruthy();
    await pulsar('Cerrar el resumen de la rutina');
    expect(screen.queryByTestId('resumen-rutina')).toBeNull();
    await waitFor(() => expect(screen.getAllByTestId('boton-analizar-sesion')).toHaveLength(1));
    await waitFor(async () => expect(await AsyncStorage.getItem(CLAVE_RESUMEN_RUTINA)).toBeNull());
  });

  test('Spec 278 (CA-6): primera vez con estos ejercicios', async () => {
    await hacerRutina({ lista: [previo('Sentadilla', [[100, 5]])] });
    expect(screen.getByText('Primera vez con estos ejercicios')).toBeTruthy();
    expect(screen.queryByText('Sin récords hoy')).toBeNull();
    expect(screen.queryByText('Primera sesión hecha')).toBeNull();
    await waitFor(async () =>
      expect(JSON.parse(await AsyncStorage.getItem(CLAVE_RESUMEN_RUTINA))).toMatchObject({ primeraRutina: true })
    );
  });

  test('Spec 182: sin entrenos de otros días, «Primera sesión hecha» (y se guarda)', async () => {
    await hacerRutina();
    expect(screen.getByText('Primera sesión hecha')).toBeTruthy();
    expect(screen.queryByText('Sin récords hoy')).toBeNull();
    await waitFor(async () => expect(JSON.parse(await AsyncStorage.getItem(CLAVE_RESUMEN_RUTINA)).primera).toBe(true));
  });

  test('Spec 180 (F5): la tarjeta va antes que el resto de la lista de Entrenos', async () => {
    const resumen = { fecha: HOY, nombre: 'Mía', minutos: 30, ejercicios: 2, series: 4, volumen: 1280, records: [] };
    await montar({ resumen });
    // Orden de aparición en el árbol (recorrido en profundidad).
    const nodos = [];
    const recorrer = (n) => {
      nodos.push(n);
      (n.children ?? []).forEach((h) => typeof h === 'object' && h && recorrer(h));
    };
    recorrer(screen.root);
    const posTarjeta = nodos.indexOf(screen.getByTestId('resumen-rutina'));
    // Las métricas del día (antes iban por encima de la tarjeta).
    const metricas = screen.getAllByText(/^(Series|Minutos)$/).map((n) => nodos.indexOf(n));
    expect(posTarjeta).toBeGreaterThan(-1);
    expect(metricas.length).toBeGreaterThan(0);
    metricas.forEach((pos) => expect(posTarjeta).toBeLessThan(pos));
  });

  test('CA-9: sigue tras reiniciar la app; al día siguiente ya no sale y se borra', async () => {
    const resumen = { fecha: HOY, nombre: 'Mía', minutos: 30, ejercicios: 2, series: 4, volumen: 1280, records: [] };
    const vista = await montar({ resumen });
    expect(screen.getByTestId('resumen-rutina')).toBeTruthy();
    vista.unmount();
    await AsyncStorage.clear();
    await montar({ resumen: { ...resumen, fecha: haceDias(1) } });
    expect(screen.queryByTestId('resumen-rutina')).toBeNull();
    await waitFor(async () => expect(await AsyncStorage.getItem(CLAVE_RESUMEN_RUTINA)).toBeNull());
  });

  test('CA-8: el tiempo cuenta desde que empezó, también tras reanudar el borrador', async () => {
    const iniciadaEn = Date.now() - 25 * 60000;
    const pasos = expandirSuperseries(MIA.ejercicios);
    const borrador = {
      idEjercicio: 'r139-1',
      ejercicio: 'Curl',
      grupoMuscular: 'Pecho',
      implemento: 'Barra',
      seriesDetalle: [{ serie: 1, peso: '20', repeticiones: '8' }],
      iniciadoEn: Date.now(),
      fecha: HOY,
      rutina: {
        id: MIA.id,
        nombre: MIA.nombre,
        ejercicios: pasos,
        indice: 1,
        iniciadaEn,
        hechos: [{ ejercicio: 'Remo', series: 2, volumen: 960, record: false }],
      },
    };
    await AsyncStorage.setItem(storage.STORAGE_KEY_SESION_ACTIVA_DRAFT, JSON.stringify(borrador));
    await montar({ rutinas: [MIA] });
    await waitFor(() => expect(peso(1)).toBeTruthy());
    await pulsar('Terminar y guardar ejercicio');
    await waitFor(() => expect(screen.getByTestId('resumen-rutina')).toBeTruthy());
    const etiqueta = screen.getByTestId('resumen-rutina').props.accessibilityLabel;
    expect(etiqueta).toContain('25 minutos');
    expect(etiqueta).toContain('2 ejercicios');
    expect(etiqueta).toContain('3 series');
  });

  test('saltar el último ejercicio cierra sin resumen', async () => {
    await montar({ rutinas: [MIA] });
    await empezar('Mía');
    await fireEvent.changeText(peso(1), '60');
    await fireEvent.changeText(peso(2), '60');
    await pulsar(/^Guardar y seguir/);
    await pulsar('Saltar Curl');
    expect(screen.queryByTestId('resumen-rutina')).toBeNull();
    expect(await AsyncStorage.getItem(CLAVE_RESUMEN_RUTINA)).toBeNull();
  });
});
