/**
 * Spec 123: preferencia «Qué cuenta en tu día», respaldo, motor del mapa y textos (CA-1, CA-2, CA-4, CA-9).
 */
import '../test-utils/setupComponentes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AREAS_SALUD,
  TODAS_LAS_AREAS,
  cargarAreas,
  guardarAreas,
  recargarAreas,
  sanearAreas,
  suscribirAreas,
} from '../src/services/preferenciaAreas';
import { cargarMetaCuenta, guardarMetaSemanalCuenta } from '../src/services/preferenciaMetaSemanal';
import { CLAVE_PREFERENCIAS } from '../src/services/sonidos';
import { restaurarRespaldo, validarRespaldo } from '../src/services/respaldo';
import { suscribirCambioHabitos } from '../src/utils/avisoHabitos';
import {
  calcularAreasDia,
  calcularContextoHabitos,
  calcularScoreVaso,
  contextoDeFecha,
  obtenerNivelColor,
  textoAreasDelDia,
} from '../src/utils/waterGlassEngine';
import { obtenerResumenAnualHabitos } from '../src/services/storage';
import { borrarTodosLosDatos } from '../src/services/borrarTodo';

const BASE_RESPALDO = { app: 'mi-fitness-app', version: 1, creado: '2026-11-29 18:00', plataforma: 'android', fotos: [] };

beforeEach(async () => {
  await AsyncStorage.clear();
  await recargarAreas();
});

describe('CA-1: sanearAreas y la preferencia', () => {
  test('falta o no es válida: las seis; quita desconocidas y repetidas; nunca vacía; orden de AREAS_DEL_DIA', () => {
    expect(sanearAreas(undefined)).toEqual(TODAS_LAS_AREAS);
    expect(sanearAreas('agua')).toEqual(TODAS_LAS_AREAS);
    expect(sanearAreas([])).toEqual(TODAS_LAS_AREAS);
    expect(sanearAreas(['pesas', 'nada'])).toEqual(TODAS_LAS_AREAS);
    expect(sanearAreas(['sueno', 'agua', 'agua', 'pesas', 'comida'])).toEqual(['comida', 'agua', 'sueno']);
  });

  test('por defecto las seis; guardar conserva el resto de preferencias y avisa al mapa', async () => {
    expect(await cargarAreas()).toEqual(TODAS_LAS_AREAS);
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ sonidos: false }));
    const oyente = jest.fn();
    const avisoMapa = jest.fn();
    const baja = suscribirAreas(oyente);
    const bajaMapa = suscribirCambioHabitos(avisoMapa);
    await guardarAreas(['sueno', 'comida']);
    baja();
    bajaMapa();
    expect(oyente).toHaveBeenCalledWith(['comida', 'sueno']);
    expect(avisoMapa).toHaveBeenCalled();
    expect(JSON.parse(await AsyncStorage.getItem(CLAVE_PREFERENCIAS))).toEqual({
      sonidos: false,
      areasDelDia: ['comida', 'sueno'],
    });
    expect(await cargarAreas()).toEqual(['comida', 'sueno']);
  });

  test('una lista vacía no se guarda', async () => {
    await expect(guardarAreas([])).rejects.toThrow('Deja al menos un área.');
    expect(await AsyncStorage.getItem(CLAVE_PREFERENCIAS)).toBeNull();
  });

  test('la cola común: áreas y cuenta de la meta guardadas a la vez no se pisan', async () => {
    await Promise.all([guardarAreas([...AREAS_SALUD]), guardarMetaSemanalCuenta('estudio')]);
    const guardadas = JSON.parse(await AsyncStorage.getItem(CLAVE_PREFERENCIAS));
    expect(guardadas.areasDelDia).toEqual(AREAS_SALUD);
    expect(guardadas.metaSemanalCuenta).toBe('estudio');
    expect(await cargarMetaCuenta()).toBe('estudio');
  });

  test('restaurar un respaldo con areasDelDia: [] deja las seis y quita una cuenta no válida', async () => {
    const v = validarRespaldo({
      ...BASE_RESPALDO,
      datos: { [CLAVE_PREFERENCIAS]: JSON.stringify({ sonidos: true, areasDelDia: [], metaSemanalCuenta: 'gimnasio' }) },
    });
    expect(v.ok).toBe(true);
    await restaurarRespaldo(v);
    expect(JSON.parse(await AsyncStorage.getItem(CLAVE_PREFERENCIAS))).toEqual({
      sonidos: true,
      areasDelDia: TODAS_LAS_AREAS,
    });
    expect(await recargarAreas()).toEqual(TODAS_LAS_AREAS);
    expect(await cargarMetaCuenta()).toBe('entreno');
  });
});

// CA-2: 3 comidas, 2 L de agua (meta 2 L), ánimo y 7 h de sueño; sin entreno ni estudio ese día. Agua, estudio,
// ánimo y sueño ya se registraron antes, así que todas las áreas cuentan.
const DIA = '2026-08-29';
const ANTES = '2026-08-01';
const datosCA2 = () => ({
  entrenamientos: [],
  comidas: [1, 2, 3].map((n) => ({ id: `c${n}`, fecha: DIA, calorias: 500 })),
  agua: { [ANTES]: 500, [DIA]: 2000 },
  sesionesEstudio: [{ id: 's1', fecha: ANTES, minutos: 30 }],
  checkins: { [ANTES]: { animo: 3, suenoHoras: 6 }, [DIA]: { animo: 4, suenoHoras: 7 } },
  metaAgua: 2000,
  metaKcal: 2000,
});

describe('CA-2: motor del mapa con áreas activas', () => {
  test('con las seis: 4/6 = 0,67 y nivel 3; con «Solo cuidar mi salud»: 1 y nivel 4', () => {
    const datos = datosCA2();
    const dia = { comidasCount: 3, calorias: 1500, aguaMl: 2000, animo: 4, suenoHoras: 7, minutosEstudio: 0 };
    const seis = contextoDeFecha(calcularContextoHabitos(datos), DIA);
    expect(calcularScoreVaso(dia, seis)).toBe(0.67);
    expect(obtenerNivelColor(calcularScoreVaso(dia, seis))).toBe(3);
    const salud = contextoDeFecha(calcularContextoHabitos({ ...datos, areasActivas: AREAS_SALUD }), DIA);
    expect(calcularAreasDia(dia, salud)).toEqual({ entreno: null, comida: 1, agua: 1, estudio: null, animo: 1, sueno: 1 });
    expect(calcularScoreVaso(dia, salud)).toBe(1);
    expect(obtenerNivelColor(calcularScoreVaso(dia, salud))).toBe(4);
  });

  test('sin areasActivas, el contexto es idéntico al de antes (igualdad exacta)', () => {
    const datos = datosCA2();
    const ctx = calcularContextoHabitos(datos);
    expect(ctx).toStrictEqual({
      primeraFechaAgua: ANTES,
      primeraFechaEstudio: ANTES,
      primeraFechaAnimo: ANTES,
      primeraFechaSueno: ANTES,
      metaKcal: 2000,
      metaAgua: 2000,
    });
    expect(contextoDeFecha(ctx, DIA)).toStrictEqual({
      metaKcal: 2000,
      metaAgua: 2000,
      aguaCuenta: true,
      estudioCuenta: true,
      animoCuenta: true,
      suenoCuenta: true,
    });
  });

  test('si ninguna área marcada cuenta todavía ese día, el score es 0', () => {
    const ctx = contextoDeFecha(calcularContextoHabitos({ areasActivas: ['agua', 'estudio'] }), DIA);
    expect(calcularAreasDia({ comidasCount: 3 }, ctx)).toEqual({
      entreno: null,
      comida: null,
      agua: null,
      estudio: null,
      animo: null,
      sueno: null,
    });
    expect(calcularScoreVaso({ comidasCount: 3 }, ctx)).toBe(0);
  });

  test('un día de hace 3 meses cambia al vuelo y no se escribe nada en el almacenamiento (CA-9)', async () => {
    const datos = datosCA2();
    AsyncStorage.setItem.mockClear();
    const seis = await obtenerResumenAnualHabitos(2026, datos);
    const salud = await obtenerResumenAnualHabitos(2026, { ...datos, areasActivas: [...AREAS_SALUD] });
    expect(seis[DIA].score).toBe(0.67);
    expect(seis[DIA].nivelColor).toBe(3);
    expect(salud[DIA].score).toBe(1);
    expect(salud[DIA].nivelColor).toBe(4);
    // Los datos de las áreas desmarcadas siguen en el resumen (no se borra nada).
    expect(salud[ANTES].minutosEstudio).toBe(30);
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
  });
});

describe('CA-4: textoAreasDelDia', () => {
  test('sin argumentos, el texto de siempre', () => {
    expect(textoAreasDelDia()).toBe('Cada día suma 6 áreas: entreno o descanso, comida, agua, estudio, ánimo y sueño.');
  });
  test('con «Solo cuidar mi salud», con 1, 2 y 3 áreas', () => {
    expect(textoAreasDelDia(['comida', 'agua', 'animo', 'sueno'])).toBe(
      'Cada día suma 4 áreas: comida, agua, ánimo y sueño.'
    );
    expect(textoAreasDelDia(['estudio'])).toBe('Cada día suma 1 área: estudio.');
    expect(textoAreasDelDia(['agua', 'comida'])).toBe('Cada día suma 2 áreas: comida y agua.');
    expect(textoAreasDelDia(['sueno', 'entreno', 'estudio'])).toBe(
      'Cada día suma 3 áreas: entreno o descanso, estudio y sueño.'
    );
  });
});

describe('«Borrar todo» (revisión de código, B1)', () => {
  test('tras borrar, un suscriptor de áreas recibe las seis y la meta vuelve a contar entrenos', async () => {
    await guardarAreas([...AREAS_SALUD]);
    await guardarMetaSemanalCuenta('estudio');
    const oyente = jest.fn();
    const baja = suscribirAreas(oyente);
    await borrarTodosLosDatos();
    baja();
    expect(oyente).toHaveBeenLastCalledWith(TODAS_LAS_AREAS);
    expect(await cargarAreas()).toEqual(TODAS_LAS_AREAS);
    expect(await cargarMetaCuenta()).toBe('entreno');
  });
});
