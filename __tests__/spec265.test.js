// Spec 265: «Tu semana pasada» y «Explicar mi semana» dicen cosas coherentes.
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  datosSemanaPasada,
  lineasSemanaPasada,
  sanearConstancia,
  sugerenciaSemana,
} from '../src/utils/constancia';
import {
  construirContextoSemana,
  construirPromptExplicacionSemana,
  firmaExplicacionSemana,
} from '../src/utils/explicacionSemana';
import { explicarSemana, __reiniciarConstanciaParaTests } from '../src/services/constancia';
import { guardarAreas } from '../src/services/preferenciaAreas';
import { guardarPestanasOcultas } from '../src/services/preferenciaPestanas';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('expo-audio', () => ({
  setAudioModeAsync: jest.fn(() => Promise.resolve()),
  createAudioPlayer: jest.fn(() => ({ volume: 1, seekTo: jest.fn(), play: jest.fn(), remove: jest.fn() })),
}));

// Hoy miércoles 2026-12-02: la semana pasada va del lunes 2026-11-23 al domingo 2026-11-29.
const HOY = '2026-12-02';
const LUNES = '2026-11-23';

const reg = (id, ejercicio, fecha, series) => ({
  id,
  ejercicio,
  fecha,
  seriesDetalle: series.map(([peso, repeticiones], i) => ({ serie: i + 1, peso, repeticiones })),
});

const MAS_DIAS = 'Intenta sumar un día activo más que la semana pasada.';
const TRES_DIAS = 'prueba con 3 días';
const MANTENER = 'Registraste todos los días posibles. Mantén ese ritmo esta semana.';

describe('Spec 265 — CA-1 (días cubiertos)', () => {
  test.each([
    [4, 4],
    [2, 2],
    [7, 7],
  ])('con %i de %i días nunca pide sumar días', (activos, posibles) => {
    const s = sugerenciaSemana({ lunes: LUNES, diasActivos: activos, diasPosibles: posibles, kcal: null });
    expect(s).not.toBe(MAS_DIAS);
    expect(s).not.toContain(TRES_DIAS);
    expect([MANTENER, 'Buen ritmo. Repite lo que te funcionó la semana pasada.']).toContain(s);
  });

  test('con días por cubrir sigue como hoy', () => {
    expect(sugerenciaSemana({ diasActivos: 4, diasPosibles: 7, kcal: null })).toBe(MAS_DIAS);
    expect(sugerenciaSemana({ diasActivos: 2, diasPosibles: 7, kcal: null })).toContain(TRES_DIAS);
  });
});

describe('Spec 265 — CA-2 (comidas)', () => {
  test('todas las comidas anotadas → tentempié; con días sin comidas → anotar cada comida', () => {
    const base = { diasActivos: 4, diasPosibles: 4 };
    expect(sugerenciaSemana({ ...base, kcal: { media: 2354, meta: 3010, dias: 4 } })).toBe(
      'Suma un tentempié al día para acercarte a tu meta de kcal.'
    );
    expect(sugerenciaSemana({ ...base, kcal: { media: 2354, meta: 3010, dias: 3 } })).toBe(
      'Anotar cada comida te ayudará a acercarte a tu meta de kcal.'
    );
  });
});

const PESAJES = [
  { fecha: '2026-11-23', pesoKg: 72 },
  { fecha: '2026-11-25', pesoKg: 71.8 },
  { fecha: '2026-11-27', pesoKg: 71.5 },
  { fecha: '2026-11-29', pesoKg: 71.2 },
];
const RESUMEN_PESO = { '2026-11-23': { aguaMl: 500 }, '2026-11-25': { aguaMl: 500 } };

describe('Spec 265 — CA-3 (peso real y tendencia)', () => {
  test('primer y último pesaje en los datos y en el prompt, con la regla 9', () => {
    const datos = datosSemanaPasada({ resumenPorFecha: RESUMEN_PESO, puntosPeso: PESAJES, hoy: HOY });
    expect(datos.peso.primerKg).toBe(72);
    expect(datos.peso.ultimoKg).toBe(71.2);
    const p = construirPromptExplicacionSemana(construirContextoSemana(datos, 'Definición'));
    expect(p).toContain('primer pesaje de la semana 72 kg');
    expect(p).toContain('último 71,2 kg');
    expect(p).toContain('tendencia');
    expect(p).toContain('9. El cambio de la tendencia se nombra "la tendencia de tu peso", nunca "tu peso"');
  });
});

describe('Spec 265 — CA-4 (sin peso)', () => {
  test.each([
    ['sin pesajes', { resumenPorFecha: RESUMEN_PESO, hoy: HOY }, {}],
    ['con Físico oculto', { resumenPorFecha: RESUMEN_PESO, puntosPeso: PESAJES, hoy: HOY }, { fisicoVisible: false }],
  ])('%s el prompt no habla de peso', (_n, params, opciones) => {
    const datos = datosSemanaPasada(params);
    const p = construirPromptExplicacionSemana(construirContextoSemana(datos, null, undefined, opciones));
    expect(p).not.toContain('Peso:');
    expect(p).not.toContain('pesaje');
    expect(p).not.toContain('tendencia');
    expect(p).toContain('8. No hables de datos que no aparecen en la lista, ni para decir que faltan.');
  });
});

describe('Spec 265 — CA-5 (más contexto)', () => {
  const anterior = reg('1', 'Press banca', '2026-11-10', [[80, 5]]);
  const semana = reg('2', 'Press banca', '2026-11-24', [[82.5, 5]]);
  const zumba = { id: '3', tipo: 'cardio', actividad: 'zumba', minutos: 50, fecha: '2026-11-26' };
  const entrenamientos = [anterior, semana, zumba];
  const resumenPorFecha = {
    '2026-11-23': { suenoHoras: 7, animo: 4, aguaMl: 2000 },
    '2026-11-24': { suenoHoras: 8, animo: 4, aguaMl: 1500, entrenamientos: [semana] },
    '2026-11-26': { suenoHoras: 6.5, animo: 3, entrenamientos: [zumba] },
  };
  const datos = datosSemanaPasada({ resumenPorFecha, hoy: HOY, metaAgua: 2500, entrenamientos });

  test('agregados de la semana', () => {
    expect(datos.sueno).toEqual({ media: 7.2, dias: 3 });
    expect(datos.animo).toEqual({ media: 4, dias: 3 });
    expect(datos.agua).toEqual({ mediaMl: 1750, meta: 2500, dias: 2 });
    expect(datos.minutosCardio).toBe(50);
    expect(datos.records).toBe(1);
  });

  test('líneas del prompt, ánimo en palabras y sin nombres de ejercicios', () => {
    const p = construirPromptExplicacionSemana(construirContextoSemana(datos, null));
    expect(p).toContain('- Sueño medio: 7,2 h en 3 noches.');
    expect(p).toContain('- Ánimo medio: bien (3 días).');
    expect(p).toContain('- Agua: media de 1750 ml al día en 2 días; meta 2500 ml.');
    expect(p).toContain('- Récords de fuerza: 1.');
    expect(p).toContain('- Cardio: 50 minutos.');
    expect(p).not.toContain('Press banca');
    expect(p).not.toContain('zumba');
  });

  test('con solo Estudio activo no salen', () => {
    const p = construirPromptExplicacionSemana(construirContextoSemana(datos, null, ['estudio']));
    ['Sueño medio', 'Ánimo medio', 'Agua:', 'Récords', 'Cardio'].forEach((t) => expect(p).not.toContain(t));
  });

  test('sin los parámetros nuevos, nulos o 0', () => {
    const d = datosSemanaPasada({ resumenPorFecha: RESUMEN_PESO, hoy: HOY });
    expect(d.sueno).toBeNull();
    expect(d.animo).toBeNull();
    expect(d.agua.meta).toBeNull();
    expect(d.minutosCardio).toBeNull();
    expect(d.records).toBe(0);
  });
});

describe('Spec 265 — CA-6 (meta de estudio)', () => {
  const resumen = (n) =>
    Object.fromEntries(Array.from({ length: n }, (_, i) => [`2026-11-2${3 + i}`, { minutosEstudio: 30 }]));

  test('cumplida, en segundo lugar, y línea del prompt', () => {
    const datos = datosSemanaPasada({ resumenPorFecha: resumen(4), hoy: HOY, metaDiasEstudio: 3 });
    expect(datos.metaEstudio).toEqual({ meta: 3, dias: 4 });
    expect(lineasSemanaPasada(datos)[1]).toBe('Meta de estudio cumplida: 4 días con estudio');
    expect(construirPromptExplicacionSemana(construirContextoSemana(datos, null))).toContain(
      '- Meta semanal: 3 días con estudio; la semana pasada hubo 4.'
    );
  });

  test('sin cumplir', () => {
    const datos = datosSemanaPasada({ resumenPorFecha: resumen(2), hoy: HOY, metaDiasEstudio: 3 });
    expect(lineasSemanaPasada(datos)[1]).toBe('Estudiaste 2 de 3 días de tu meta');
  });

  test('sin el parámetro, nada', () => {
    const datos = datosSemanaPasada({ resumenPorFecha: resumen(2), hoy: HOY });
    expect(datos.metaEstudio).toBeNull();
    expect(lineasSemanaPasada(datos).join(' ')).not.toContain('meta');
    expect(construirPromptExplicacionSemana(construirContextoSemana(datos, null))).not.toContain('Meta semanal');
  });
});

describe('Spec 265 — CA-7 (caché con firma)', () => {
  test('sanearConstancia conserva la firma', () => {
    const e = sanearConstancia({ explicaciones: { [LUNES]: { explicacion: 'Bien.', sugerencia: 'Sigue.', firma: 'agua|fisico' } } });
    expect(e.explicaciones[LUNES].firma).toBe('agua|fisico');
    const sin = sanearConstancia({ explicaciones: { [LUNES]: { explicacion: 'Bien.', sugerencia: 'Sigue.' } } });
    expect(sin.explicaciones[LUNES]).toEqual({ explicacion: 'Bien.', sugerencia: 'Sigue.' });
  });

  test('firmaExplicacionSemana distingue áreas y Físico', () => {
    expect(firmaExplicacionSemana(['entreno', 'comida'], true)).toBe('entreno,comida|fisico');
    expect(firmaExplicacionSemana(['entreno'], true)).not.toBe(firmaExplicacionSemana(['entreno', 'comida'], true));
    expect(firmaExplicacionSemana(['entreno'], false)).toBe('entreno|sin-fisico');
    expect(firmaExplicacionSemana(undefined, true)).toBe('todas|fisico');
  });

  test('explicarSemana guarda la firma y, con Físico oculto, no manda el peso', async () => {
    __reiniciarConstanciaParaTests();
    await AsyncStorage.clear();
    await guardarAreas(['entreno']);
    await guardarPestanasOcultas(['fisico']);
    const datos = datosSemanaPasada({ resumenPorFecha: RESUMEN_PESO, puntosPeso: PESAJES, hoy: HOY });
    expect(datos.peso).not.toBeNull();
    const pedir = jest.fn(async () => ({ explicacion: { explicacion: 'Bien.', sugerencia: 'Sigue.' } }));
    const entrada = await explicarSemana({ lunes: datos.lunes, datos, pedir });
    expect(pedir.mock.calls[0][0].peso).toBeNull();
    expect(entrada.firma).toBe('entreno|sin-fisico');
  });
});
