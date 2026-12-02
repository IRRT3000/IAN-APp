/**
 * Spec 121: guardar, cargar, editar y el borrador con tipos de serie; respaldo compatible (CA-1, CA-2, CA-8).
 */
import '../test-utils/setupComponentes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  STORAGE_KEY,
  STORAGE_KEY_SESION_ACTIVA_DRAFT,
  actualizarEntrenamiento,
  cargarEntrenamientos,
  cargarSesionActivaDraft,
  guardarEntrenamiento,
  guardarSesionActivaDraft,
} from '../src/services/storage';
import { construirRespaldo, restaurarRespaldo, validarRespaldo } from '../src/services/respaldo';
import { CLAVE_PREFERENCIAS } from '../src/services/sonidos';
import { cargarAnotarRPE, guardarAnotarRPE } from '../src/services/preferenciaRPE';
import { entrenoEnRango } from '../src/utils/topesRespaldo';
import { estimar1RM } from '../src/utils/progresoEjercicio';

const BASE_RESPALDO = { app: 'mi-fitness-app', version: 1, creado: '2026-11-29 18:00', plataforma: 'android', fotos: [] };

const CA2 = [
  { serie: 1, peso: 40, repeticiones: 10, tipo: 'calentamiento' },
  { serie: 2, peso: 80, repeticiones: 5 },
  { serie: 3, peso: 80, repeticiones: 5, rpe: 8 },
];

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('CA-1 y CA-2: guardar y editar', () => {
  test('40×10 de calentamiento y 80×5 ×2: máximo 80, volumen 800, 10 reps, 3 series y 1RM 93,5', async () => {
    const [r] = await guardarEntrenamiento({ ejercicio: 'Press de banca', implemento: 'Barra', seriesDetalle: CA2 });
    expect(r).toMatchObject({ pesoMaximo: 80, peso: 80, volumenTotal: 800, repeticiones: 10, series: 3 });
    expect(r.seriesDetalle).toEqual(CA2);
    expect(estimar1RM(80, 5)).toBe(93.5);
  });

  test('al guardar se quitan los opcionales no válidos', async () => {
    const [r] = await guardarEntrenamiento({
      ejercicio: 'Remo',
      implemento: 'Barra',
      seriesDetalle: [
        { serie: 1, peso: 60, repeticiones: 8, tipo: 'x' },
        { serie: 2, peso: 60, repeticiones: 8, rpe: 11 },
        { serie: 3, peso: 60, repeticiones: 8, rpe: 7.3 },
        { serie: 4, peso: 60, repeticiones: 8, asistida: 'sí' },
        { serie: 5, peso: 60, repeticiones: 8, asistida: true },
      ],
    });
    r.seriesDetalle.forEach((s) => expect(Object.keys(s).sort()).toEqual(['peso', 'repeticiones', 'serie']));
  });

  test('dominada asistida 40×10: máximo 0 y volumen 0', async () => {
    const [r] = await guardarEntrenamiento({
      ejercicio: 'Dominadas',
      implemento: 'Corporal',
      seriesDetalle: [{ serie: 1, peso: 40, repeticiones: 10, asistida: true }],
    });
    expect(r).toMatchObject({ pesoMaximo: 0, volumenTotal: 0, repeticiones: 10, series: 1 });
    expect(r.seriesDetalle[0].asistida).toBe(true);
  });

  test('editar el registro conserva las 3 series con su tipo y su RPE (B1)', async () => {
    const [r] = await guardarEntrenamiento({ ejercicio: 'Press de banca', implemento: 'Barra', seriesDetalle: CA2 });
    const lista = await actualizarEntrenamiento(r.id, CA2.map((s) => ({ ...s })));
    expect(lista[0].seriesDetalle).toEqual(CA2);
    expect(lista[0]).toMatchObject({ pesoMaximo: 80, volumenTotal: 800, series: 3 });
  });

  test('un registro antiguo cargado y guardado de nuevo no gana claves nuevas', async () => {
    const viejo = {
      id: 'v1',
      ejercicio: 'Sentadilla',
      grupoMuscular: 'Piernas',
      implemento: 'Barra',
      series: 2,
      repeticiones: 16,
      peso: 100,
      pesoMaximo: 100,
      volumenTotal: 1600,
      seriesDetalle: [
        { serie: 1, peso: 100, repeticiones: 8 },
        { serie: 2, peso: 100, repeticiones: 8 },
      ],
      fecha: '2026-10-01',
      creadoEn: 1,
    };
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([viejo]));
    const [cargado] = await cargarEntrenamientos();
    expect(cargado).toEqual(viejo);
    const [editado] = await actualizarEntrenamiento('v1', cargado.seriesDetalle);
    expect(editado).toEqual(viejo);
  });

  test('al cargar se quitan solo los opcionales no válidos, sin tocar peso ni reps', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        {
          id: 'a',
          ejercicio: 'Remo',
          implemento: 'Barra',
          seriesDetalle: [
            { serie: 1, peso: '62,5', repeticiones: 8, tipo: 'x', rpe: 7.3, asistida: true },
            { serie: 2, peso: 60, repeticiones: 8, tipo: 'fallo', rpe: 9.5 },
          ],
        },
      ])
    );
    const [r] = await cargarEntrenamientos();
    expect(r.seriesDetalle).toEqual([
      { serie: 1, peso: '62,5', repeticiones: 8 },
      { serie: 2, peso: 60, repeticiones: 8, tipo: 'fallo', rpe: 9.5 },
    ]);
  });
});

describe('borrador', () => {
  test('conserva tipo, RPE y asistida al reanudar; Spec 194: también `hecha: true`', async () => {
    await guardarSesionActivaDraft({
      ejercicio: 'Dominadas',
      implemento: 'Corporal',
      seriesDetalle: [
        { serie: 1, peso: '', repeticiones: '10', tipo: 'calentamiento', hecha: true },
        { serie: 2, peso: '20', repeticiones: '8', asistida: true, rpe: 8 },
      ],
    });
    const b = await cargarSesionActivaDraft();
    expect(b.seriesDetalle).toEqual([
      { serie: 1, peso: '', repeticiones: '10', tipo: 'calentamiento', hecha: true },
      { serie: 2, peso: '20', repeticiones: '8', rpe: 8, asistida: true },
    ]);
  });

  test('Spec 194: al cargar, `hecha` solo vuelve si es exactamente true', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY_SESION_ACTIVA_DRAFT,
      JSON.stringify({ ejercicio: 'Remo', implemento: 'Barra', seriesDetalle: [{ serie: 1, peso: '50', repeticiones: '8', hecha: 'si' }, { serie: 2, peso: '50', repeticiones: '8', hecha: true }] })
    );
    const b = await cargarSesionActivaDraft();
    expect(b.seriesDetalle[0]).not.toHaveProperty('hecha');
    expect(b.seriesDetalle[1].hecha).toBe(true);
  });

  test('al cargar un borrador se quitan los opcionales no válidos', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY_SESION_ACTIVA_DRAFT,
      JSON.stringify({ ejercicio: 'Remo', implemento: 'Barra', seriesDetalle: [{ serie: 1, peso: '60', repeticiones: '8', tipo: 'x', asistida: true }] })
    );
    const b = await cargarSesionActivaDraft();
    expect(b.seriesDetalle).toEqual([{ serie: 1, peso: '60', repeticiones: '8' }]);
  });
});

describe('respaldo', () => {
  test('un respaldo antiguo se restaura igual', async () => {
    const viejo = [{ id: 'e1', ejercicio: 'Sentadilla', seriesDetalle: [{ serie: 1, peso: 100, repeticiones: 5 }] }];
    const v = validarRespaldo({ ...BASE_RESPALDO, datos: { [STORAGE_KEY]: JSON.stringify(viejo) } });
    expect(v.ok).toBe(true);
    await restaurarRespaldo(v);
    expect(JSON.parse(await AsyncStorage.getItem(STORAGE_KEY))).toEqual(viejo);
  });

  test('uno con series tipadas pasa `entrenoEnRango` y hace ida y vuelta sin cambios', async () => {
    const registro = {
      id: 't1',
      ejercicio: 'Dominadas',
      implemento: 'Corporal',
      fecha: '2026-11-20',
      seriesDetalle: [
        { serie: 1, peso: 0, repeticiones: 10, tipo: 'calentamiento' },
        { serie: 2, peso: 20, repeticiones: 8, asistida: true, rpe: 8.5 },
      ],
    };
    expect(entrenoEnRango(registro)).toBe(true);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([registro]));
    const r = await construirRespaldo();
    await AsyncStorage.clear();
    const v = validarRespaldo(JSON.parse(JSON.stringify(r)));
    expect(v.ok).toBe(true);
    await restaurarRespaldo(v);
    expect(JSON.parse(await AsyncStorage.getItem(STORAGE_KEY))).toEqual([registro]);
  });

  test('uno con opcionales no válidos no se rechaza y se sanean al cargar', async () => {
    const registro = {
      id: 'x1',
      ejercicio: 'Remo',
      implemento: 'Barra',
      seriesDetalle: [{ serie: 1, peso: 60, repeticiones: 8, tipo: 'x', rpe: 11 }],
    };
    expect(entrenoEnRango(registro)).toBe(true);
    const v = validarRespaldo({ ...BASE_RESPALDO, datos: { [STORAGE_KEY]: JSON.stringify([registro]) } });
    expect(v.ok).toBe(true);
    await restaurarRespaldo(v);
    const [cargado] = await cargarEntrenamientos();
    expect(cargado.seriesDetalle).toEqual([{ serie: 1, peso: 60, repeticiones: 8 }]);
  });
});

describe('CA-8: «Anotar esfuerzo (RPE)»', () => {
  test('empieza apagado y al cambiarlo se guarda sin tocar el resto de preferencias', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ sonidos: false }));
    expect(await cargarAnotarRPE()).toBe(false);
    await guardarAnotarRPE(true);
    expect(await cargarAnotarRPE()).toBe(true);
    expect(JSON.parse(await AsyncStorage.getItem(CLAVE_PREFERENCIAS))).toEqual({ sonidos: false, anotarRPE: true });
  });

  test('un valor no booleano se quita al restaurar', async () => {
    const v = validarRespaldo({
      ...BASE_RESPALDO,
      datos: { [CLAVE_PREFERENCIAS]: JSON.stringify({ sonidos: true, anotarRPE: 'sí' }) },
    });
    expect(v.ok).toBe(true);
    await restaurarRespaldo(v);
    expect(JSON.parse(await AsyncStorage.getItem(CLAVE_PREFERENCIAS))).toEqual({ sonidos: true });
    expect(await cargarAnotarRPE()).toBe(false);
  });
});
