/**
 * Spec 125: estado del plan «Empiezo de cero» (servicio, respaldo y «Borrar todo»). CA-2, CA-3 y CA-6.
 */
import '../test-utils/setupComponentes';
import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('expo-file-system', () => {
  class Directory {
    get exists() {
      return false;
    }
    delete() {}
    list() {
      return [];
    }
  }
  return { Directory, File: class {}, Paths: { document: 'doc', cache: 'cache' } };
});

/* eslint-disable import/first */
import {
  STORAGE_KEY_PLAN_CERO,
  cargarPlanCero,
  dejarPlanCero,
  empezarPlanCero,
  marcarSesionHecha,
} from '../src/services/planCero';
import { construirRespaldo, esClavePermitida, restaurarRespaldo, validarRespaldo } from '../src/services/respaldo';
import { PREFIJO_CLAVES_APP, borrarTodosLosDatos } from '../src/services/borrarTodo';
import { STORAGE_KEY, STORAGE_KEY_AGUA } from '../src/services/storage';
/* eslint-enable import/first */

const INICIO = '2026-11-01';
const leer = async () => JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_PLAN_CERO));
const BASE = { app: 'mi-fitness-app', version: 1, creado: '2026-11-29', fotos: [] };

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('servicio', () => {
  test('empezar guarda el plan con la fecha de inicio; cargar tolera datos dañados', async () => {
    expect(await cargarPlanCero()).toBeNull();
    await empezarPlanCero('cero-casa', INICIO);
    expect(await leer()).toEqual({ planId: 'cero-casa', inicio: INICIO, sesionesHechas: 0, ultimaFecha: null });
    expect(await cargarPlanCero()).toEqual(expect.objectContaining({ planId: 'cero-casa' }));
    await AsyncStorage.setItem(STORAGE_KEY_PLAN_CERO, '{roto');
    expect(await cargarPlanCero()).toBeNull();
    await AsyncStorage.setItem(STORAGE_KEY_PLAN_CERO, JSON.stringify({ planId: 'otro', inicio: INICIO }));
    expect(await cargarPlanCero()).toBeNull();
    await expect(empezarPlanCero('otro', INICIO)).rejects.toThrow();
  });

  test('CA-2: terminar la rutina del plan dos veces el mismo día suma una sola sesión', async () => {
    await empezarPlanCero('cero-casa', INICIO);
    await marcarSesionHecha('2026-11-02', 'cero-casa-A-s1');
    await marcarSesionHecha('2026-11-02', 'cero-casa-A-s1');
    expect(await leer()).toEqual(expect.objectContaining({ sesionesHechas: 1, ultimaFecha: '2026-11-02' }));
    // Otro día, la rutina que toca ya es la B.
    await marcarSesionHecha('2026-11-04', 'cero-casa-A-s1');
    expect((await leer()).sesionesHechas).toBe(1);
    await marcarSesionHecha('2026-11-04', 'cero-casa-B-s1');
    expect(await leer()).toEqual(expect.objectContaining({ sesionesHechas: 2, ultimaFecha: '2026-11-04' }));
  });

  test('sin plan no hace nada, y una rutina que no es la del plan no cuenta', async () => {
    expect(await marcarSesionHecha('2026-11-02', 'cero-casa-A-s1')).toBeNull();
    expect(await AsyncStorage.getItem(STORAGE_KEY_PLAN_CERO)).toBeNull();
    await empezarPlanCero('cero-gimnasio', INICIO);
    await marcarSesionHecha('2026-11-02', 'cero-casa-A-s1');
    await marcarSesionHecha('2026-11-02', 'plantilla-torso');
    expect((await leer()).sesionesHechas).toBe(0);
    // Pasada la semana 6 tampoco suma.
    await marcarSesionHecha('2026-12-20', 'cero-gimnasio-A-s6');
    expect((await leer()).sesionesHechas).toBe(0);
  });

  test('CA-3: dejar el plan borra solo su estado', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([{ id: 'e1' }]));
    await empezarPlanCero('cero-caminar', INICIO);
    await dejarPlanCero();
    expect(await AsyncStorage.getItem(STORAGE_KEY_PLAN_CERO)).toBeNull();
    expect(JSON.parse(await AsyncStorage.getItem(STORAGE_KEY))).toEqual([{ id: 'e1' }]);
  });
});

describe('CA-6: respaldo y «Borrar todo»', () => {
  test('el estado viaja en el respaldo y se restaura', async () => {
    expect(esClavePermitida(STORAGE_KEY_PLAN_CERO)).toBe(true);
    await empezarPlanCero('cero-casa', INICIO);
    await marcarSesionHecha('2026-11-02', 'cero-casa-A-s1');
    const { datos } = await construirRespaldo();
    expect(JSON.parse(datos[STORAGE_KEY_PLAN_CERO])).toEqual(expect.objectContaining({ sesionesHechas: 1 }));
    await AsyncStorage.clear();
    const validado = validarRespaldo({ ...BASE, datos });
    expect(validado.ok).toBe(true);
    await restaurarRespaldo(validado);
    expect(await cargarPlanCero()).toEqual(
      expect.objectContaining({ planId: 'cero-casa', inicio: INICIO, sesionesHechas: 1, ultimaFecha: '2026-11-02' })
    );
  });

  test.each([
    ['plan desconocido', JSON.stringify({ planId: 'x', inicio: INICIO, sesionesHechas: 0, ultimaFecha: null })],
    ['número suelto', '5'],
    ['lista', '[]'],
    ['sesiones negativas', JSON.stringify({ planId: 'cero-casa', inicio: INICIO, sesionesHechas: -2, ultimaFecha: null })],
  ])('un estado no válido (%s) se omite sin invalidar el resto', async (_caso, valor) => {
    await empezarPlanCero('cero-gimnasio', INICIO);
    const validado = validarRespaldo({
      ...BASE,
      datos: { [STORAGE_KEY_PLAN_CERO]: valor, [STORAGE_KEY_AGUA]: JSON.stringify({ '2026-11-29': 500 }) },
    });
    expect(validado.ok).toBe(true);
    expect(validado.datos[STORAGE_KEY_PLAN_CERO]).toBeUndefined();
    await restaurarRespaldo(validado);
    expect(await cargarPlanCero()).toBeNull();
    expect(JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_AGUA))['2026-11-29']).toBe(500);
  });

  test('«Borrar todo» elimina el estado del plan', async () => {
    expect(STORAGE_KEY_PLAN_CERO.startsWith(PREFIJO_CLAVES_APP)).toBe(true);
    await empezarPlanCero('cero-casa', INICIO);
    await borrarTodosLosDatos();
    expect(await AsyncStorage.getItem(STORAGE_KEY_PLAN_CERO)).toBeNull();
  });
});
