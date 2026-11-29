/**
 * Spec 097: cardio por tiempo. Lógica pura y almacenamiento (CA-1 a CA-4, CA-9 y CA-11).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen } from '@testing-library/react-native';
import CatalogoEjerciciosModal from '../src/components/CatalogoEjerciciosModal';
import {
  MENSAJES_CARDIO,
  actividadCardioDeBusqueda,
  esCardio,
  formatearKm,
  formularioCardioCambiado,
  formularioCardioInicial,
  minutosCardio,
  sanearDatosCardio,
  soloFuerza,
  textoCardio,
  textoEntrenoDia,
  validarCardio,
} from '../src/utils/cardio';
import {
  STORAGE_KEY,
  actualizarCardio,
  actualizarEntrenamiento,
  cargarEntrenamientos,
  eliminarEntrenamiento,
  guardarCardio,
  obtenerDiasConActividad,
  obtenerResumenAnualHabitos,
  restaurarEntrenamiento,
} from '../src/services/storage';
import { calcularAreasDia } from '../src/utils/waterGlassEngine';
import { resumenSemanaEntrenos, fechasEntreno } from '../src/utils/motivacionEntrenos';
import { hayActividad } from '../src/utils/actividadDias';
import {
  historialEjercicio,
  indexarHistoriales,
  registroEsRecord,
  seriesDeRegistro,
  ultimaSesionEjercicio,
} from '../src/utils/progresoEjercicio';
import { ejercicioEstancado } from '../src/utils/objetivoSerie';
import { resumenParaCompartir } from '../src/utils/tarjetaCompartir';
import { construirPromptCambioFisico } from '../src/services/gemini';

jest.mock('../src/components/MiniaturaEjercicio', () => () => null);

const FECHA = '2026-11-27';

const fuerza = (id, fecha, ejercicio, peso, reps, creadoEn = 1) => ({
  id,
  ejercicio,
  fecha,
  creadoEn,
  grupoMuscular: 'Espalda',
  implemento: 'Máquina',
  series: 1,
  repeticiones: reps,
  peso,
  pesoMaximo: peso,
  volumenTotal: peso * reps,
  seriesDetalle: [{ serie: 1, peso, repeticiones: reps }],
});

const cardio = (id, fecha, extra = {}) => ({
  id,
  tipo: 'cardio',
  actividad: 'correr',
  ejercicio: 'Correr',
  minutos: 30,
  distanciaKm: 2.5,
  grupoMuscular: 'Cardio',
  implemento: 'Ninguno',
  series: 0,
  repeticiones: 0,
  peso: 0,
  pesoMaximo: 0,
  volumenTotal: 0,
  seriesDetalle: [],
  fecha,
  creadoEn: 2,
  ...extra,
});

const base = { actividad: 'caminar', nombreOtra: '', minutosTexto: '30', distanciaTexto: '' };

beforeEach(async () => {
  jest.restoreAllMocks();
  await AsyncStorage.clear();
});

describe('CA-1: validarCardio', () => {
  test('Spec 106 (CA-10): el mensaje sale de las constantes', () => {
    expect(MENSAJES_CARDIO.minutos).toBe('Escribe los minutos en números enteros, de 1 a 720.');
    expect(MENSAJES_CARDIO.distancia).toBe('La distancia va de 0,1 a 200 km.');
  });

  test.each(['30', ' 45 ', '700', '720'])('minutos válidos: «%s»', (minutosTexto) => {
    const r = validarCardio({ ...base, minutosTexto });
    expect(r.valido).toBe(true);
    expect(r.datos.minutos).toBe(Number(minutosTexto.trim()));
  });

  test.each(['0', '721', '12,5', '3 0', '', 'abc'])('minutos inválidos: «%s»', (minutosTexto) => {
    const r = validarCardio({ ...base, minutosTexto });
    expect(r.valido).toBe(false);
    expect(r.errores.minutos).toBe(MENSAJES_CARDIO.minutos);
  });

  test('distancia vacía da null; coma y punto dan 2.5; los extremos se aceptan', () => {
    expect(validarCardio({ ...base, distanciaTexto: '' }).datos.distanciaKm).toBeNull();
    expect(validarCardio({ ...base, distanciaTexto: '2,5' }).datos.distanciaKm).toBe(2.5);
    expect(validarCardio({ ...base, distanciaTexto: '2.5' }).datos.distanciaKm).toBe(2.5);
    expect(validarCardio({ ...base, distanciaTexto: '0,1' }).datos.distanciaKm).toBe(0.1);
    expect(validarCardio({ ...base, distanciaTexto: '200' }).datos.distanciaKm).toBe(200);
    expect(validarCardio({ ...base, distanciaTexto: '3,456' }).datos.distanciaKm).toBe(3.46);
  });

  test.each(['0,05', '200,1', '1e3', '-1', 'abc'])('distancia inválida: «%s»', (distanciaTexto) => {
    const r = validarCardio({ ...base, distanciaTexto });
    expect(r.valido).toBe(false);
    expect(r.errores.distancia).toBe(MENSAJES_CARDIO.distancia);
  });

  test('«Otra»: nombre obligatorio de 1 a 40 caracteres recortados', () => {
    expect(validarCardio({ ...base, actividad: 'otra', nombreOtra: 'Remo' }).datos.ejercicio).toBe('Remo');
    expect(validarCardio({ ...base, actividad: 'otra', nombreOtra: '  Remo  ' }).datos.ejercicio).toBe('Remo');
    expect(validarCardio({ ...base, actividad: 'otra', nombreOtra: '   ' }).errores.nombre).toBe(MENSAJES_CARDIO.nombre);
    expect(validarCardio({ ...base, actividad: 'otra', nombreOtra: 'a'.repeat(41) }).valido).toBe(false);
    expect(validarCardio({ ...base, actividad: 'otra', nombreOtra: 'a'.repeat(40) }).valido).toBe(true);
  });

  test('sin «Otra», ejercicio es la etiqueta de la actividad; una actividad desconocida da error', () => {
    expect(validarCardio({ ...base, actividad: 'correr', nombreOtra: 'ignorado' }).datos).toEqual({
      actividad: 'correr',
      ejercicio: 'Correr',
      minutos: 30,
      distanciaKm: null,
    });
    expect(validarCardio({ ...base, actividad: 'patinar' }).valido).toBe(false);
  });

  test('sanearDatosCardio revalida datos ya convertidos', () => {
    expect(sanearDatosCardio({ actividad: 'bici', minutos: 45, distanciaKm: 12.5 })).toEqual({
      actividad: 'bici',
      ejercicio: 'Bici',
      minutos: 45,
      distanciaKm: 12.5,
    });
    expect(sanearDatosCardio({ actividad: 'bici', minutos: 12.5, distanciaKm: null })).toBeNull();
    expect(sanearDatosCardio({ actividad: 'bici', minutos: 30, distanciaKm: '2' })).toBeNull();
    expect(sanearDatosCardio(null)).toBeNull();
  });
});

describe('CA-2: almacenamiento', () => {
  test('guardarCardio deja el registro en el índice 0 con sus campos', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([fuerza('f1', FECHA, 'Remo', 50, 10)]));
    const lista = await guardarCardio({ actividad: 'correr', ejercicio: 'Correr', minutos: 30, distanciaKm: 2.5 }, FECHA);
    expect(lista).toHaveLength(2);
    expect(lista[0]).toEqual(
      expect.objectContaining({
        tipo: 'cardio',
        actividad: 'correr',
        ejercicio: 'Correr',
        minutos: 30,
        distanciaKm: 2.5,
        fecha: FECHA,
        seriesDetalle: [],
        series: 0,
        peso: 0,
        pesoMaximo: 0,
        volumenTotal: 0,
      })
    );
    expect(typeof lista[0].id).toBe('string');
    expect(typeof lista[0].creadoEn).toBe('number');
    expect((await cargarEntrenamientos())[0]).toEqual(lista[0]);
  });

  test('guardarCardio lanza si setItem falla, si los datos son inválidos o si la fecha es inválida', async () => {
    const datos = { actividad: 'caminar', minutos: 30, distanciaKm: null };
    await expect(guardarCardio({ ...datos, minutos: 0 }, FECHA)).rejects.toThrow();
    await expect(guardarCardio(datos, '2026-02-30')).rejects.toThrow();
    await expect(guardarCardio(datos, undefined)).rejects.toThrow();
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('lleno'));
    await expect(guardarCardio(datos, FECHA)).rejects.toThrow('lleno');
    expect(await cargarEntrenamientos()).toEqual([]);
  });

  test('actualizarCardio conserva id, fecha y creadoEn; lanza si no existe o no es cardio', async () => {
    const original = cardio('k1', FECHA);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([original, fuerza('f1', FECHA, 'Remo', 50, 10)]));
    const lista = await actualizarCardio('k1', { actividad: 'nadar', minutos: 45, distanciaKm: null });
    expect(lista[0]).toEqual({
      ...original,
      actividad: 'nadar',
      ejercicio: 'Nadar',
      minutos: 45,
      distanciaKm: null,
    });
    await expect(actualizarCardio('nada', { actividad: 'nadar', minutos: 45 })).rejects.toThrow();
    await expect(actualizarCardio('f1', { actividad: 'nadar', minutos: 45 })).rejects.toThrow('no es de cardio');
    await expect(actualizarCardio('k1', { actividad: 'nadar', minutos: 0 })).rejects.toThrow();
  });

  test('actualizarEntrenamiento rechaza un cardio', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([cardio('k1', FECHA)]));
    await expect(actualizarEntrenamiento('k1', [{ serie: 1, peso: 10, repeticiones: 5 }])).rejects.toThrow(
      'Este registro es de cardio.'
    );
  });

  test('borrar y restaurar (Spec 094) devuelve el cardio tal cual y en su índice', async () => {
    const lista = [fuerza('f1', FECHA, 'Remo', 50, 10), cardio('k1', FECHA)];
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
    let borrado = null;
    await eliminarEntrenamiento('k1', { alBorrar: (d) => { borrado = d; } });
    expect(borrado.indice).toBe(1);
    await restaurarEntrenamiento(borrado.item, borrado.indice);
    expect(await cargarEntrenamientos()).toEqual(lista);
  });
});

describe('CA-3: cuenta como entreno', () => {
  beforeEach(async () => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([cardio('k1', FECHA)]));
  });

  test('días con actividad, mapa de calor, semana y hayActividad', async () => {
    expect(await obtenerDiasConActividad()).toContain(FECHA);
    const resumen = await obtenerResumenAnualHabitos(2026, { metaAgua: 2000, agua: {}, sesionesEstudio: [] });
    expect(resumen[FECHA].hasWorkout).toBe(true);
    expect(calcularAreasDia(resumen[FECHA], {}).entreno).toBe(1);
    expect(hayActividad(resumen[FECHA])).toBe(true);
    const lista = await cargarEntrenamientos();
    expect(fechasEntreno(lista)).toEqual([FECHA]);
    expect(resumenSemanaEntrenos(lista, '2026-11-28', 3).diasEntrenados).toBe(1);
  });
});

describe('CA-4: la fuerza queda intacta', () => {
  const remo = fuerza('f1', FECHA, 'Remo', 60, 8, 1);
  const otraRemo = cardio('k1', FECHA, { actividad: 'otra', ejercicio: 'Remo', creadoEn: 5 });
  const anterior = fuerza('f0', '2026-11-20', 'Remo', 50, 8, 1);
  const lista = [otraRemo, remo, anterior];

  test('el historial, «Ver progreso» y «Última vez» ignoran el cardio', () => {
    expect(seriesDeRegistro(otraRemo)).toEqual([]);
    const historial = historialEjercicio(lista, 'Remo');
    expect(historial.map((d) => d.fecha)).toEqual(['2026-11-20', FECHA]);
    expect(historial[1].series).toBe(1);
    expect(indexarHistoriales([otraRemo]).size).toBe(0);
    // Spec 121 (B2): la última vez lleva además `seriesTodas` e `implemento`.
    expect(ultimaSesionEjercicio(lista, 'Remo')).toMatchObject({ fecha: FECHA, series: [{ peso: 60, repeticiones: 8 }] });
    expect(ultimaSesionEjercicio([otraRemo], 'Remo')).toBeNull();
  });

  test('un cardio nunca es récord', () => {
    expect(registroEsRecord(lista, otraRemo)).toBe(false);
    expect(registroEsRecord(lista, { ...otraRemo, seriesDetalle: [{ serie: 1, peso: 200, repeticiones: 5 }] })).toBe(false);
  });

  test('ejercicioEstancado no elige el cardio ni toma su nombre', () => {
    const estancado = [
      fuerza('a', '2026-11-01', 'Remo', 80, 5),
      fuerza('b', '2026-11-08', 'Remo', 77.5, 5),
      fuerza('c', '2026-11-15', 'Remo', 77.5, 5),
      fuerza('d', '2026-11-22', 'Remo', 75, 5),
    ];
    const conCardio = [...estancado, cardio('k', '2026-11-25', { actividad: 'otra', ejercicio: 'REMO' })];
    expect(ejercicioEstancado(conCardio, '2026-11-28')).toEqual({ nombre: 'Remo' });
    expect(ejercicioEstancado([cardio('k', '2026-11-25')], '2026-11-28')).toBeNull();
  });

  test('los recientes del catálogo no muestran el cardio', async () => {
    await render(
      <CatalogoEjerciciosModal
        visible
        onCerrar={jest.fn()}
        onSeleccionarEjercicio={jest.fn()}
        entrenamientos={[cardio('k', FECHA, { ejercicio: 'Caminar', creadoEn: 9 }), remo]}
      />
    );
    await act(async () => {});
    expect(screen.getByRole('button', { name: 'Ejercicio reciente: Remo' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Ejercicio reciente: Caminar' })).toBeNull();
  });

  test('compartir y soloFuerza dejan fuera el cardio', () => {
    const r = resumenParaCompartir({ registros: [otraRemo, remo] });
    expect(r.ejercicios).toBe(1);
    expect(r.filas.map((f) => f.id)).toEqual(['f1']);
    expect(r.volumen).toBe(480);
    expect(soloFuerza([otraRemo, remo])).toEqual([remo]);
    expect(soloFuerza(null)).toEqual([]);
    expect(esCardio(remo)).toBe(false);
    expect(esCardio(otraRemo)).toBe(true);
  });
});

describe('Spec 105 (CA-f3): buscar cardio', () => {
  test('actividadCardioDeBusqueda reconoce las palabras sin acentos ni mayúsculas', () => {
    expect(actividadCardioDeBusqueda('caminar')).toBe('caminar');
    expect(actividadCardioDeBusqueda('Caminata')).toBe('caminar');
    expect(actividadCardioDeBusqueda('pasear')).toBe('caminar');
    expect(actividadCardioDeBusqueda('  andar ')).toBe('caminar');
    expect(actividadCardioDeBusqueda('trotar')).toBe('correr');
    expect(actividadCardioDeBusqueda('Carrera')).toBe('correr');
    expect(actividadCardioDeBusqueda('Ciclismo')).toBe('bici');
    expect(actividadCardioDeBusqueda('bicicleta estática')).toBe('bici');
    expect(actividadCardioDeBusqueda('natación')).toBe('nadar');
    expect(actividadCardioDeBusqueda('press')).toBeNull();
    expect(actividadCardioDeBusqueda('remo')).toBeNull();
    expect(actividadCardioDeBusqueda('')).toBeNull();
  });

  test('formularioCardioInicial usa la actividad inicial solo al crear', () => {
    expect(formularioCardioInicial(null, 'nadar').actividad).toBe('nadar');
    expect(formularioCardioInicial(null, 'inventada').actividad).toBe('caminar');
    const editando = { id: 'k', tipo: 'cardio', actividad: 'correr', minutos: 20 };
    expect(formularioCardioInicial(editando, 'nadar').actividad).toBe('correr');
  });
});

describe('CA-9: textos del día', () => {
  test('textoEntrenoDia suma los minutos y cuenta solo la fuerza', () => {
    expect(textoEntrenoDia([])).toBe('0 ejercicios');
    expect(textoEntrenoDia([fuerza('a', FECHA, 'Remo', 50, 8)])).toBe('1 ejercicio');
    expect(textoEntrenoDia([cardio('k', FECHA)])).toBe('30 min de cardio');
    expect(
      textoEntrenoDia([
        fuerza('a', FECHA, 'Remo', 50, 8),
        cardio('k1', FECHA, { minutos: 20 }),
        fuerza('b', FECHA, 'Press', 50, 8),
        cardio('k2', FECHA, { minutos: 10 }),
      ])
    ).toBe('2 ejercicios y 30 min de cardio');
    expect(minutosCardio(null)).toBe(0);
  });

  test('textoCardio y formatearKm', () => {
    expect(textoCardio(cardio('k', FECHA, { ejercicio: 'Caminar' }))).toBe('Caminar · 30 min · 2,5 km');
    expect(textoCardio(cardio('k', FECHA, { ejercicio: 'Caminar', distanciaKm: null }))).toBe('Caminar · 30 min');
    expect(formatearKm(10)).toBe('10');
    expect(formatearKm(2.25)).toBe('2,25');
  });

  test('formulario inicial y detección de cambios (enganche de la Spec 096)', () => {
    const vacio = formularioCardioInicial(null);
    expect(vacio).toEqual({ actividad: 'caminar', nombreOtra: '', minutosTexto: '', distanciaTexto: '' });
    const otra = formularioCardioInicial(cardio('k', FECHA, { actividad: 'otra', ejercicio: 'Remo' }));
    expect(otra).toEqual({ actividad: 'otra', nombreOtra: 'Remo', minutosTexto: '30', distanciaTexto: '2,5' });
    expect(formularioCardioCambiado(otra, { ...otra })).toBe(false);
    expect(formularioCardioCambiado(otra, { ...otra, minutosTexto: '31' })).toBe(true);
  });
});

describe('CA-11: contexto para Gemini', () => {
  test('el prompt de análisis físico describe el cardio por tiempo y sin «undefined»', () => {
    const prompt = construirPromptCambioFisico(
      {
        entrenamientosHoy: [cardio('k', FECHA), cardio('k2', FECHA, { ejercicio: 'Nadar', minutos: 20, distanciaKm: null }), fuerza('f', FECHA, 'Remo', 50, 8)],
        comidasHoy: [],
      },
      1
    );
    expect(prompt).toContain('Correr: 30 min, 2,5 km (cardio)');
    expect(prompt).toContain('Nadar: 20 min (cardio)');
    expect(prompt).toContain('Remo: 1 series x 8 reps con 50 kg');
    expect(prompt).not.toContain('undefined');
  });
});
