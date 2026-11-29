/**
 * Respaldo con topes (Spec 105, CA-d1): al restaurar se quitan los registros fuera de rango y se cuentan.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import {
  cambioFisicoEnRango,
  comidaEnRango,
  entrenoEnRango,
  filtrarEnRango,
  sesionEstudioEnRango,
} from '../src/utils/topesRespaldo';
import { describirOmitidos } from '../src/components/SeccionRespaldo';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(() => ({ play: jest.fn(), seekTo: jest.fn(), volume: 1 })),
  setAudioModeAsync: jest.fn(async () => {}),
}));

const respaldo = require('../src/services/respaldo');

const K = {
  entrenamientos: '@fitness_tracker_entrenamientos_v1',
  comidas: '@fitness_tracker_comidas_v1',
  cambios: '@fitness_tracker_cambios_fisicos_v1',
  sesiones: '@fitness_tracker_sesiones_estudio_v1:2026-11',
  materias: '@fitness_tracker_materias_v1',
};

const fuerza = (id, series) => ({
  id,
  ejercicio: 'Press banca',
  seriesDetalle: series.map(([peso, repeticiones], i) => ({ serie: i + 1, peso, repeticiones })),
});
const cardio = (id, minutos, distanciaKm = null) => ({ id, tipo: 'cardio', actividad: 'correr', minutos, distanciaKm });

const respaldoCon = (datos) => ({ app: 'mi-fitness-app', version: 1, creado: '2026-11-29 10:00', datos, fotos: [] });

const plataformaOriginal = Platform.OS;
beforeEach(async () => {
  Platform.OS = 'android';
  await AsyncStorage.clear();
});
afterAll(() => {
  Platform.OS = plataformaOriginal;
});

describe('funciones de rango', () => {
  it('fuerza: topes de peso, reps y series con valores crudos', () => {
    expect(entrenoEnRango(fuerza('a', [[80, 8], [82.5, 6]]))).toBe(true);
    expect(entrenoEnRango(fuerza('a', [['82,5', '8']]))).toBe(true);
    expect(entrenoEnRango(fuerza('a', [[1000, 200]]))).toBe(true);
    expect(entrenoEnRango(fuerza('a', [[99999, 8]]))).toBe(false);
    expect(entrenoEnRango(fuerza('a', [[80, 201]]))).toBe(false);
    expect(entrenoEnRango(fuerza('a', [[-50, 8]]))).toBe(false);
    expect(entrenoEnRango(fuerza('a', [[80, 'abc']]))).toBe(false);
    expect(entrenoEnRango(fuerza('a', [['1e5', 8]]))).toBe(false);
    expect(entrenoEnRango(fuerza('a', Array.from({ length: 21 }, () => [50, 5])))).toBe(false);
    expect(entrenoEnRango({ id: 'x', seriesDetalle: [null] })).toBe(false);
  });

  it("'' y undefined cuentan como ausentes (no omiten)", () => {
    expect(entrenoEnRango(fuerza('a', [['', 10]]))).toBe(true);
    expect(entrenoEnRango({ id: 'a', seriesDetalle: [{ serie: 1, repeticiones: 10 }] })).toBe(true);
    expect(comidaEnRango({ id: 'c', nombre: 'Agua', calorias: '' })).toBe(true);
    expect(cambioFisicoEnRango({ id: 'f' })).toBe(true);
    expect(sesionEstudioEnRango({ id: 's' })).toBe(true);
  });

  it('fuerza antigua sin seriesDetalle: peso, reps y series sueltos', () => {
    expect(entrenoEnRango({ id: 'l', peso: 60, repeticiones: 10, series: 3 })).toBe(true);
    expect(entrenoEnRango({ id: 'l', peso: 60, repeticiones: 10, series: 25 })).toBe(false);
    expect(entrenoEnRango({ id: 'l', peso: 2000, repeticiones: 10, series: 3 })).toBe(false);
  });

  it('con seriesDetalle, las reps sumadas del registro pueden pasar de 200', () => {
    const r = { ...fuerza('a', [[50, 100], [50, 100], [50, 100]]), repeticiones: 300, series: 3 };
    expect(entrenoEnRango(r)).toBe(true);
  });

  it('cardio: minutos 1–720 y distancia 0,1–200 si tiene (Spec 106, CA-10)', () => {
    expect(entrenoEnRango(cardio('c', 30))).toBe(true);
    expect(entrenoEnRango(cardio('c', 700))).toBe(true);
    expect(entrenoEnRango(cardio('c', 720))).toBe(true);
    expect(entrenoEnRango(cardio('c', 30, 0))).toBe(true);
    expect(entrenoEnRango(cardio('c', 30, 5.2))).toBe(true);
    expect(entrenoEnRango(cardio('c', 721))).toBe(false);
    expect(entrenoEnRango(cardio('c', 0))).toBe(false);
    expect(entrenoEnRango(cardio('c', 30, 0.05))).toBe(false);
    expect(entrenoEnRango(cardio('c', 30, 201))).toBe(false);
  });

  it('comida, físico y estudio', () => {
    expect(comidaEnRango({ calorias: 10000, proteinas: 1000 })).toBe(true);
    expect(comidaEnRango({ calorias: 999999 })).toBe(false);
    expect(comidaEnRango({ calorias: 300, proteinas: -50 })).toBe(false);
    expect(comidaEnRango({ calorias: 300, macros: { grasas: 1001 } })).toBe(false);
    expect(cambioFisicoEnRango({ pesoKg: 500 })).toBe(false);
    expect(cambioFisicoEnRango({ pesoKg: 19 })).toBe(false);
    expect(cambioFisicoEnRango({ pesoKg: 80 })).toBe(true);
    expect(sesionEstudioEnRango({ minutos: 800 })).toBe(false);
    expect(sesionEstudioEnRango({ minutos: 720 })).toBe(true);
    expect(sesionEstudioEnRango({ minutos: 30.5 })).toBe(false);
  });

  it('filtrarEnRango conserva el orden y la misma lista si no omite nada', () => {
    const lista = [{ minutos: 10 }, { minutos: 800 }, { minutos: 20 }];
    expect(filtrarEnRango(sesionEstudioEnRango, lista)).toEqual({ lista: [lista[0], lista[2]], omitidos: 1 });
    const buena = [{ minutos: 10 }];
    expect(filtrarEnRango(sesionEstudioEnRango, buena).lista).toBe(buena);
  });
});

describe('validarRespaldo con topes (CA-d1)', () => {
  const ENTRENOS = [fuerza('e1', [[80, 8]]), fuerza('e2', [[99999, 8]]), fuerza('e3', [[60, 10]])];
  const COMIDAS = [
    { id: 'c1', calorias: 999999 },
    { id: 'c2', calorias: 400, proteinas: -50 },
    { id: 'c3', calorias: 500, proteinas: 30 },
  ];
  const FISICOS = [{ id: 'f1', pesoKg: 500 }, { id: 'f2', pesoKg: 80 }];
  const SESIONES = [{ id: 's1', minutos: 800 }, { id: 's2', minutos: 45 }];

  it('quita los 5 registros fuera de rango y deja el resto en su orden', () => {
    const v = respaldo.validarRespaldo(
      respaldoCon({
        [K.entrenamientos]: JSON.stringify(ENTRENOS),
        [K.comidas]: JSON.stringify(COMIDAS),
        [K.cambios]: JSON.stringify(FISICOS),
        [K.sesiones]: JSON.stringify(SESIONES),
      })
    );
    expect(v.ok).toBe(true);
    expect(v.resumen.omitidos).toBe(5);
    expect(JSON.parse(v.datos[K.entrenamientos]).map((r) => r.id)).toEqual(['e1', 'e3']);
    expect(JSON.parse(v.datos[K.comidas]).map((r) => r.id)).toEqual(['c3']);
    expect(JSON.parse(v.datos[K.cambios]).map((r) => r.id)).toEqual(['f2']);
    expect(JSON.parse(v.datos[K.sesiones]).map((r) => r.id)).toEqual(['s2']);
    expect(v.resumen.entrenamientos).toBe(2);
    expect(v.resumen.comidas).toBe(1);
  });

  it('cardio de 721 min, 0,05 km, peso −50 y reps «abc» también se omiten', () => {
    const lista = [
      cardio('k1', 721),
      cardio('k2', 30, 0.05),
      cardio('k3', 30, 5),
      fuerza('n1', [[-50, 8]]),
      fuerza('n2', [[60, 'abc']]),
    ];
    const v = respaldo.validarRespaldo(respaldoCon({ [K.entrenamientos]: JSON.stringify(lista) }));
    expect(v.ok).toBe(true);
    expect(v.resumen.omitidos).toBe(4);
    expect(JSON.parse(v.datos[K.entrenamientos]).map((r) => r.id)).toEqual(['k3']);
  });

  it('sin registros malos: 0 omitidos y los mismos textos de entrada', () => {
    const datos = {
      [K.entrenamientos]: JSON.stringify([fuerza('e1', [[80, 8]]), cardio('k', 30)]),
      [K.comidas]: JSON.stringify([{ id: 'c', calorias: 500 }]),
      [K.cambios]: JSON.stringify([{ id: 'f', pesoKg: 80 }]),
      [K.sesiones]: JSON.stringify([{ id: 's', minutos: 30 }]),
      [K.materias]: JSON.stringify([{ id: 'm', nombre: 'Física' }]),
    };
    const v = respaldo.validarRespaldo(respaldoCon(datos));
    expect(v.resumen.omitidos).toBe(0);
    expect(v.datos).toEqual(datos);
  });

  it('las fotos que solo usaba un registro de Físico omitido no se restauran ni se cuentan', () => {
    const B64 = 'QUJD';
    const fisicos = [
      { id: 'malo', pesoKg: 500, urisFotos: ['foto-doc:fotos/fisico/malo.jpg', 'foto-doc:fotos/fisico/comun.jpg'] },
      { id: 'bueno', pesoKg: 80, urisFotos: ['foto-doc:fotos/fisico/bueno.jpg', 'foto-doc:fotos/fisico/comun.jpg'] },
    ];
    const v = respaldo.validarRespaldo({
      ...respaldoCon({ [K.cambios]: JSON.stringify(fisicos) }),
      fotos: ['malo', 'bueno', 'comun'].map((n) => ({ ruta: `fotos/fisico/${n}.jpg`, base64: B64 })),
    });
    expect(v.ok).toBe(true);
    expect(v.fotos.map((f) => f.ruta)).toEqual(['fotos/fisico/bueno.jpg', 'fotos/fisico/comun.jpg']);
    expect(v.resumen.fotos).toBe(2);
  });

  it('en la web, la miniatura de un registro omitido tampoco viaja', () => {
    Platform.OS = 'web';
    const miniatura = 'data:image/jpeg;base64,QUJD';
    const fisicos = [
      { id: 'malo', pesoKg: 500, urisFotos: ['foto-local:1-malo'] },
      { id: 'bueno', pesoKg: 80, urisFotos: ['foto-local:2-bueno'] },
    ];
    const v = respaldo.validarRespaldo(
      respaldoCon({
        [K.cambios]: JSON.stringify(fisicos),
        '@fitness_tracker_foto_v1:1-malo': miniatura,
        '@fitness_tracker_foto_v1:2-bueno': miniatura,
      })
    );
    expect(v.ok).toBe(true);
    expect(v.datos['@fitness_tracker_foto_v1:1-malo']).toBeUndefined();
    expect(v.datos['@fitness_tracker_foto_v1:2-bueno']).toBe(miniatura);
    expect(v.resumen.fotos).toBe(1);
  });

  it('construirRespaldo exporta igual un registro fuera de rango', async () => {
    const lista = JSON.stringify([fuerza('e2', [[99999, 8]])]);
    await AsyncStorage.setItem(K.entrenamientos, lista);
    const r = await respaldo.construirRespaldo();
    expect(r.datos[K.entrenamientos]).toBe(lista);
  });

  it('frase del diálogo solo con omitidos', () => {
    expect(describirOmitidos(5)).toBe(' 5 registros fuera de rango no se restaurarán.');
    expect(describirOmitidos(1)).toBe(' 1 registro fuera de rango no se restaurará.');
    expect(describirOmitidos(0)).toBe('');
    expect(describirOmitidos(undefined)).toBe('');
  });
});
