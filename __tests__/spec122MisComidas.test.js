/**
 * Spec 122: CA-4, servicio de Mis comidas y respaldo (B1).
 */
import '../test-utils/setupComponentes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AVISO_TOPE_MIS_COMIDAS,
  ErrorTopeMisComidas,
  MAX_MIS_COMIDAS,
  STORAGE_KEY_MIS_COMIDAS,
  cargarMisComidas,
  esMiComidaValida,
  guardarEnMisComidas,
  quitarDeMisComidas,
  restaurarEnMisComidas,
} from '../src/services/misComidas';
import { construirRespaldo, restaurarRespaldo, validarRespaldo, ERRORES_RESPALDO } from '../src/services/respaldo';
import { PREFIJO_CLAVES_APP } from '../src/services/borrarTodo';

const COMIDA = { nombre: 'Bowl de pollo', calorias: 540.4, proteinas: 40.26, carbohidratos: 50, grasas: 18 };
const envolver = (datos) => ({ app: 'mi-fitness-app', version: 1, creado: '2026-11-29 10:00', plataforma: 'android', datos, fotos: [] });
const valida = (i) => ({ id: `id-${i}`, nombre: `Plato ${i}`, kcal: 100, proteinas: 1, carbohidratos: 2, grasas: 3, creadoEn: 1 });

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('CA-4: guardar, tope, quitar y deshacer', () => {
  test('«Guardar en Mis comidas» crea la entrada con valores redondeados', async () => {
    const { lista, accion } = await guardarEnMisComidas(COMIDA);
    expect(accion).toBe('creada');
    expect(lista).toHaveLength(1);
    expect(lista[0]).toMatchObject({ nombre: 'Bowl de pollo', kcal: 540, proteinas: 40.3, carbohidratos: 50, grasas: 18 });
    expect(await cargarMisComidas()).toEqual(lista);
  });

  test('el mismo nombre (otra grafía) actualiza en vez de duplicar', async () => {
    await guardarEnMisComidas(COMIDA);
    const { lista, accion } = await guardarEnMisComidas({ ...COMIDA, nombre: 'BOWL DE PÓLLO', calorias: 600 });
    expect(accion).toBe('actualizada');
    expect(lista).toHaveLength(1);
    expect(lista[0].kcal).toBe(600);
  });

  test('la número 51 lanza el aviso y no se guarda', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY_MIS_COMIDAS,
      JSON.stringify(Array.from({ length: MAX_MIS_COMIDAS }, (_, i) => valida(i)))
    );
    await expect(guardarEnMisComidas(COMIDA)).rejects.toBeInstanceOf(ErrorTopeMisComidas);
    await expect(guardarEnMisComidas(COMIDA)).rejects.toThrow(AVISO_TOPE_MIS_COMIDAS);
    expect(await cargarMisComidas()).toHaveLength(MAX_MIS_COMIDAS);
    // Con 50, actualizar una que ya existe sí se puede.
    const { accion } = await guardarEnMisComidas({ nombre: 'Plato 3', calorias: 10 });
    expect(accion).toBe('actualizada');
  });

  test('quitar y deshacer la deja en su sitio', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_MIS_COMIDAS, JSON.stringify([valida(0), valida(1), valida(2)]));
    const { lista, item, indice } = await quitarDeMisComidas('id-1');
    expect(indice).toBe(1);
    expect(lista.map((c) => c.id)).toEqual(['id-0', 'id-2']);
    const restaurada = await restaurarEnMisComidas(item, indice);
    expect(restaurada.map((c) => c.id)).toEqual(['id-0', 'id-1', 'id-2']);
    // Deshacer dos veces no la duplica.
    expect((await restaurarEnMisComidas(item, indice)).length).toBe(3);
  });

  test('dos guardados a la vez no se pisan (cola)', async () => {
    await Promise.all([guardarEnMisComidas({ nombre: 'A', calorias: 1 }), guardarEnMisComidas({ nombre: 'B', calorias: 2 })]);
    expect((await cargarMisComidas()).map((c) => c.nombre).sort()).toEqual(['A', 'B']);
  });

  test('la carga descarta lo no válido y tolera un JSON roto', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_MIS_COMIDAS, JSON.stringify([valida(0), { id: 'x', nombre: '', kcal: 5 }, 7]));
    expect(await cargarMisComidas()).toHaveLength(1);
    await AsyncStorage.setItem(STORAGE_KEY_MIS_COMIDAS, '{roto');
    expect(await cargarMisComidas()).toEqual([]);
  });

  test('con la clave dañada, guardar falla y no la pisa', async () => {
    await AsyncStorage.setItem(STORAGE_KEY_MIS_COMIDAS, '{roto');
    await expect(guardarEnMisComidas(COMIDA)).rejects.toThrow();
    expect(await AsyncStorage.getItem(STORAGE_KEY_MIS_COMIDAS)).toBe('{roto');
    await AsyncStorage.setItem(STORAGE_KEY_MIS_COMIDAS, JSON.stringify({ a: 1 }));
    await expect(quitarDeMisComidas('x')).rejects.toThrow();
    expect(await AsyncStorage.getItem(STORAGE_KEY_MIS_COMIDAS)).toBe(JSON.stringify({ a: 1 }));
  });

  test('esMiComidaValida', () => {
    expect(esMiComidaValida(valida(1))).toBe(true);
    expect(esMiComidaValida({ ...valida(1), kcal: 10001 })).toBe(false);
    expect(esMiComidaValida({ ...valida(1), grasas: -1 })).toBe(false);
    expect(esMiComidaValida({ ...valida(1), nombre: 'x'.repeat(81) })).toBe(false);
    expect(esMiComidaValida({ ...valida(1), id: 3 })).toBe(false);
  });
});

describe('CA-4 (B1): respaldo y «Borrar todo»', () => {
  test('el respaldo la exporta y la restaura', async () => {
    await guardarEnMisComidas(COMIDA);
    const antes = await AsyncStorage.getItem(STORAGE_KEY_MIS_COMIDAS);
    const { datos } = await construirRespaldo();
    expect(datos[STORAGE_KEY_MIS_COMIDAS]).toBe(antes);
    await AsyncStorage.clear();
    const validado = validarRespaldo(envolver(datos));
    expect(validado.ok).toBe(true);
    await restaurarRespaldo(validado);
    expect(await AsyncStorage.getItem(STORAGE_KEY_MIS_COMIDAS)).toBe(antes);
  });

  test('una entrada no válida se omite y cuenta, sin invalidar el respaldo', async () => {
    const datos = { [STORAGE_KEY_MIS_COMIDAS]: JSON.stringify([valida(0), { id: 'malo', nombre: 'x', kcal: -5 }, valida(1)]) };
    const validado = validarRespaldo(envolver(datos));
    expect(validado.ok).toBe(true);
    expect(validado.resumen.omitidos).toBe(1);
    expect(JSON.parse(validado.datos[STORAGE_KEY_MIS_COMIDAS]).map((c) => c.id)).toEqual(['id-0', 'id-1']);
  });

  test('al restaurar entran como mucho 50 y las demás cuentan como omitidas', () => {
    const lista = Array.from({ length: 60 }, (_, i) => valida(i));
    const validado = validarRespaldo(envolver({ [STORAGE_KEY_MIS_COMIDAS]: JSON.stringify(lista) }));
    expect(validado.ok).toBe(true);
    expect(validado.resumen.omitidos).toBe(10);
    expect(JSON.parse(validado.datos[STORAGE_KEY_MIS_COMIDAS])).toHaveLength(MAX_MIS_COMIDAS);
  });

  test('un objeto en lugar de una lista daña el respaldo', () => {
    const validado = validarRespaldo(envolver({ [STORAGE_KEY_MIS_COMIDAS]: JSON.stringify({ a: 1 }) }));
    expect(validado).toEqual({ ok: false, error: ERRORES_RESPALDO.danado });
  });

  test('«Borrar todo» la cubre por el prefijo de la app', () => {
    expect(STORAGE_KEY_MIS_COMIDAS.startsWith(PREFIJO_CLAVES_APP)).toBe(true);
  });
});
