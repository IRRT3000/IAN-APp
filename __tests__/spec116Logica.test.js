/**
 * Spec 116: lógica pura de la constancia (ventana, logros de regreso, semana pasada, clave y respaldo)
 * y la validación de «Explicar mi semana». Fechas locales fijas; nada de `new Date("YYYY-MM-DD")`.
 */
import {
  CLAVE_CONSTANCIA,
  MAX_SEMANAS_EXPLICACION,
  contarDiasConActividadTotal,
  datosSemanaPasada,
  lineasSemanaPasada,
  logrosRegreso,
  lunesSemanaPasada,
  necesitaAnioAnterior,
  sanearConstancia,
  sugerenciaSemana,
  textoVentana,
  ultimaActividadAntesDe,
  ultimoRecord,
  ventanaActividad,
  cambioTendencia,
  minutosEstudioMes,
  fechasConActividad,
} from '../src/utils/constancia';
import { construirContextoSemana, construirPromptExplicacionSemana, validarExplicacionSemana } from '../src/utils/explicacionSemana';
import { sumarDias } from '../src/utils/tendenciaPeso';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(() => ({ play: jest.fn(), seekTo: jest.fn(), remove: jest.fn() })),
  setAudioModeAsync: jest.fn(() => Promise.resolve()),
}));

const HOY = '2026-11-30'; // lunes
const activo = { comidasCount: 1 };
const resumenCon = (fechas, extra = {}) => Object.fromEntries(fechas.map((f) => [f, { ...activo, ...extra }]));

describe('CA-1: ventana de 14 días', () => {
  test('9 de los últimos 14', () => {
    const fechas = [0, 1, 2, 4, 5, 7, 9, 11, 13].map((d) => sumarDias(HOY, -d));
    const v = ventanaActividad({ fechas: [...fechas, sumarDias(HOY, -30)], hoy: HOY });
    expect(v).toEqual({ activos: 9, total: 14, desdeInicio: false });
    expect(textoVentana(v)).toBe('Activo 9 de los últimos 14 días');
  });

  // Spec 282 (CA-4): sin denominador mientras la ventana es corta.
  test('historial corto: 3 días desde tu primer registro', () => {
    const fechas = [sumarDias(HOY, -4), sumarDias(HOY, -2), HOY];
    expect(textoVentana(ventanaActividad({ fechas, hoy: HOY }))).toBe('Activo 3 días desde tu primer registro');
  });

  test('el primer registro da «Activo hoy» (Spec 136)', () => {
    expect(textoVentana(ventanaActividad({ fechas: [HOY], hoy: HOY }))).toBe('Activo hoy');
  });

  test('con 0 días no aparece (nunca «0 de 14»)', () => {
    expect(textoVentana(ventanaActividad({ fechas: [], hoy: HOY }))).toBeNull();
    const vieja = ventanaActividad({ fechas: [sumarDias(HOY, -40)], hoy: HOY });
    expect(vieja.activos).toBe(0);
    expect(textoVentana(vieja)).toBeNull();
  });

  test('`primera` de todo el historial manda sobre lo que hay en el resumen', () => {
    // El resumen solo trae 2 días recientes, pero el historial empezó hace meses.
    const v = ventanaActividad({ fechas: [sumarDias(HOY, -1), HOY], hoy: HOY, primera: '2026-03-01' });
    expect(textoVentana(v)).toBe('Activo 2 de los últimos 14 días');
  });

  test('Entrenos usa su verbo y el mismo criterio', () => {
    const fechas = [sumarDias(HOY, -3), sumarDias(HOY, -1)];
    expect(textoVentana(ventanaActividad({ fechas, hoy: HOY }), 'Entrenaste')).toBe('Entrenaste 2 días desde tu primer registro'); // Spec 282 (CA-4)
  });

  test('fechas futuras o inválidas no cuentan', () => {
    const v = ventanaActividad({ fechas: [HOY, sumarDias(HOY, 2), '2026-02-30', 'x'], hoy: HOY });
    expect(v).toEqual({ activos: 1, total: 1, desdeInicio: true });
  });

  test('cambio de año: el 5 de enero cuenta los días de diciembre', () => {
    const hoy = '2027-01-05';
    const fechas = ['2026-12-23', '2026-12-28', '2026-12-30', '2027-01-02', hoy];
    expect(textoVentana(ventanaActividad({ fechas, hoy, primera: '2026-06-01' }))).toBe('Activo 5 de los últimos 14 días');
    expect(necesitaAnioAnterior(hoy)).toBe(true);
    expect(necesitaAnioAnterior('2027-01-21')).toBe(true);
    expect(necesitaAnioAnterior('2027-01-22')).toBe(false);
    expect(necesitaAnioAnterior('2027-02-05')).toBe(false);
  });

  test('fechasConActividad usa hayActividad (descanso y fotos solas no cuentan)', () => {
    const resumen = {
      '2026-11-20': { isRestDay: true },
      '2026-11-21': { hasPhoto: true, fotosCount: 1 },
      '2026-11-22': { aguaMl: 250 },
      '2026-11-23': { animo: 3 },
    };
    expect(fechasConActividad(resumen, HOY).sort()).toEqual(['2026-11-22', '2026-11-23']);
  });
});

describe('B2: días con actividad de todo el historial', () => {
  test('un solo pase, sin mirar el año, con el mismo criterio que hayActividad', () => {
    const r = contarDiasConActividadTotal(
      {
        entrenamientos: [{ fecha: '2024-05-01' }, { fecha: '2024-05-01' }],
        comidas: [{ fecha: '2025-12-31' }],
        agua: { '2026-01-01': 250, '2026-01-02': 0 },
        sesionesEstudio: [{ fecha: '2026-11-29', minutos: 30 }, { fecha: '2026-11-28', minutos: 0 }],
        checkins: { '2026-11-27': { suenoHoras: 7 }, '2026-11-26': {}, __proto__: { animo: 3 } },
      },
      { hoy: HOY }
    );
    expect(r).toEqual({ total: 5, primera: '2024-05-01', ultimaAntesDeHoy: '2026-11-29', hoyContado: false });
  });

  test('hoy contado y fechas futuras fuera', () => {
    const r = contarDiasConActividadTotal({ comidas: [{ fecha: HOY }, { fecha: sumarDias(HOY, 1) }] }, { hoy: HOY });
    expect(r).toEqual({ total: 1, primera: HOY, ultimaAntesDeHoy: null, hoyContado: true });
  });
});

describe('B2: el total coincide con el resumen anual', () => {
  test('mismos datos: total de contarDiasConActividadTotal = días de fechasConActividad(obtenerResumenAnualHabitos)', async () => {
    const AsyncStorage = require('@react-native-async-storage/async-storage');
    const storage = require('../src/services/storage');
    await AsyncStorage.clear();
    // Descanso y una foto sola: tienen entrada en el resumen pero no cuentan como actividad.
    await AsyncStorage.setItem(storage.STORAGE_KEY_DIAS_DESCANSO, JSON.stringify(['2026-03-03']));
    await AsyncStorage.setItem(
      storage.STORAGE_KEY_CAMBIOS_FISICOS,
      JSON.stringify([{ id: 'f1', fecha: '2026-03-04', pesoKg: 80, urisFotos: [], cantidadFotos: 1, creadoEn: 1 }])
    );
    const listas = {
      entrenamientos: [{ id: 'e1', ejercicio: 'Remo', fecha: '2026-02-01', seriesDetalle: [{ peso: 40, repeticiones: 8 }] }, { id: 'e2', tipo: 'cardio', ejercicio: 'Caminar', fecha: '2026-02-02', minutos: 30 }],
      comidas: [{ id: 'c1', fecha: '2026-02-01', calorias: 500 }, { id: 'c2', fecha: '2026-02-05', calorias: 0 }],
      agua: { '2026-02-06': 250, '2026-02-07': 0 },
      sesionesEstudio: [{ id: 's1', fecha: '2026-02-08', minutos: 20 }, { id: 's2', fecha: '2026-02-09', minutos: 0 }],
      checkins: { '2026-02-10': { animo: 4 }, '2026-02-11': { suenoHoras: 7 }, '2026-02-12': {} },
    };
    const resumen = await storage.obtenerResumenAnualHabitos(2026, { metaKcal: 2000, metaAgua: 2000, ...listas });
    const { total } = contarDiasConActividadTotal(listas, { hoy: HOY });
    expect(total).toBe(fechasConActividad(resumen, HOY).length);
    expect(total).toBe(7);
  });
});

describe('CA-2: logros de «Bienvenido de vuelta»', () => {
  const entrenos = [
    { id: 'a', ejercicio: 'Press banca', fecha: '2026-10-01', creadoEn: 1, seriesDetalle: [{ peso: 60, repeticiones: 8 }] },
    { id: 'b', ejercicio: 'Press banca', fecha: '2026-10-08', creadoEn: 2, seriesDetalle: [{ peso: 62.5, repeticiones: 8 }] },
    { id: 'c', ejercicio: 'Sentadilla', fecha: '2026-10-02', creadoEn: 3, seriesDetalle: [{ peso: 80, repeticiones: 5 }] },
    { id: 'd', ejercicio: 'Sentadilla', fecha: '2026-11-10', creadoEn: 4, seriesDetalle: [{ peso: 70, repeticiones: 5 }] },
    { id: 'x', tipo: 'cardio', ejercicio: 'Caminar', fecha: '2026-11-20', minutos: 30 },
  ];

  test('el récord más reciente entre todos los ejercicios', () => {
    expect(ultimoRecord(entrenos)).toEqual({ ejercicio: 'Press banca', pesoKg: 62.5, fecha: '2026-10-08' });
    expect(ultimoRecord([entrenos[0]])).toBeNull();
    // Un récord solo de 1RM (más repeticiones con menos peso) no cuenta: nunca se muestra un peso menor.
    const conRecord1RM = [...entrenos, { id: 'f', ejercicio: 'Press banca', fecha: '2026-11-12', creadoEn: 9, seriesDetalle: [{ peso: 60, repeticiones: 12 }] }];
    expect(ultimoRecord(conRecord1RM)).toEqual({ ejercicio: 'Press banca', pesoKg: 62.5, fecha: '2026-10-08' });
    expect(ultimoRecord([])).toBeNull();
  });

  test('hasta 2 logros, en orden, sin ceros', () => {
    const logros = logrosRegreso({
      diasTotales: 23,
      record: ultimoRecord(entrenos),
      cambioPesoKg: -2.4,
      objetivo: 'Definición',
      minutosMes: 300,
    });
    expect(logros).toEqual(['Llevas 23 días registrados en total', 'Tu último récord: Press banca 62,5\u00A0kg']);
    logros.forEach((l) => expect(l).not.toMatch(/(^|\D)0( |,|$)/));
  });

  test('el peso solo en la dirección del objetivo', () => {
    expect(logrosRegreso({ cambioPesoKg: -2.4, objetivo: 'Definición' })).toEqual(['Has bajado 2,4\u00A0kg desde que empezaste']);
    expect(logrosRegreso({ cambioPesoKg: 1.2, objetivo: 'Volumen' })).toEqual(['Has subido 1,2\u00A0kg desde que empezaste']);
    expect(logrosRegreso({ cambioPesoKg: 1.2, objetivo: 'Definición' })).toEqual([]);
    expect(logrosRegreso({ cambioPesoKg: -1.2, objetivo: 'Mantenimiento' })).toEqual([]);
    expect(logrosRegreso({ cambioPesoKg: -1.2, objetivo: 'Recomposición' })).toEqual([]);
    expect(logrosRegreso({ cambioPesoKg: -0.04, objetivo: 'Definición' })).toEqual([]);
  });

  test('estudio del mes en horas o minutos; 0 no sale', () => {
    expect(logrosRegreso({ minutosMes: 150 })).toEqual(['2,5\u00A0h de estudio este mes']);
    expect(logrosRegreso({ minutosMes: 45 })).toEqual(['45\u00A0min de estudio este mes']);
    expect(logrosRegreso({ minutosMes: 0 })).toEqual([]);
  });

  test('un usuario nuevo sin logros: lista vacía', () => {
    expect(logrosRegreso({})).toEqual([]);
    expect(logrosRegreso({ diasTotales: 1 })).toEqual(['Llevas 1 día registrado en total']);
  });

  test('tendencia, minutos del mes y fecha de la última actividad', () => {
    expect(cambioTendencia([{ fecha: '2026-10-01', pesoKg: 80 }])).toBeNull();
    expect(cambioTendencia([{ fecha: '2026-10-01', pesoKg: 80 }, { fecha: '2026-10-02', pesoKg: 79 }])).toBe(-0.1);
    expect(minutosEstudioMes({ '2026-11-02': { minutosEstudio: 30 }, '2026-10-30': { minutosEstudio: 90 } }, HOY)).toBe(30);
    expect(ultimaActividadAntesDe(HOY, 4)).toBe('2026-11-26');
    expect(ultimaActividadAntesDe(HOY, null)).toBeNull();
  });
});

describe('CA-3: semana pasada', () => {
  const lunes = '2026-11-23';
  const dia = (i) => sumarDias(lunes, i);

  test('la semana empieza el lunes (también un miércoles)', () => {
    expect(lunesSemanaPasada(HOY)).toBe(lunes);
    expect(lunesSemanaPasada('2026-12-02')).toBe('2026-11-23');
    expect(lunesSemanaPasada('2026-11-29')).toBe('2026-11-16');
  });

  test('sin actividad la semana pasada: null', () => {
    expect(datosSemanaPasada({ resumenPorFecha: resumenCon([HOY, '2026-11-15']), hoy: HOY })).toBeNull();
  });

  test('días activos, kcal (con 3 días o más), peso (con 2 pesos) y estudio, con tope de 3', () => {
    const resumen = {
      [dia(0)]: { comidasCount: 3, calorias: 1800, minutosEstudio: 30 },
      [dia(1)]: { comidasCount: 2, calorias: 2000 },
      [dia(3)]: { comidasCount: 3, calorias: 2200 },
      [dia(5)]: { aguaMl: 500 },
    };
    const puntos = [
      { fecha: '2026-11-10', pesoKg: 81 },
      { fecha: dia(0), pesoKg: 80.6 },
      { fecha: dia(6), pesoKg: 79.8 },
      { fecha: HOY, pesoKg: 70 },
    ];
    const datos = datosSemanaPasada({ resumenPorFecha: resumen, metaKcal: 2000, puntosPeso: puntos, hoy: HOY });
    expect(datos.lunes).toBe(lunes);
    expect(datos.diasActivos).toBe(4);
    expect(datos.kcal).toEqual({ media: 2000, meta: 2000, dias: 3 });
    expect(datos.peso.pesos).toBe(2);
    expect(datos.peso.cambioKg).toBeLessThan(0);
    expect(datos.estudioMin).toBe(30);
    const lineas = lineasSemanaPasada(datos);
    expect(lineas).toHaveLength(3);
    expect(lineas[0]).toBe('Activo 4 de 7 días');
    expect(lineas[1]).toBe('Media de 2000\u00A0kcal frente a una meta de 2000\u00A0kcal');
    expect(lineas[2]).toMatch(/^Tu tendencia de peso bajó 0,\d\u00A0kg$/);
    expect(sugerenciaSemana(datos)).toBe('Intenta sumar un día activo más que la semana pasada.');
  });

  test('con un solo dato sale ese dato y la sugerencia', () => {
    const datos = datosSemanaPasada({ resumenPorFecha: resumenCon([dia(2)], { comidasCount: 0, aguaMl: 250 }), hoy: HOY });
    expect(lineasSemanaPasada(datos)).toEqual(['Activo 1 de 7 días']);
    expect(sugerenciaSemana(datos)).toMatch(/3 días/);
  });

  test('kcal con menos de 3 días no sale; estudio sí', () => {
    const datos = datosSemanaPasada({
      resumenPorFecha: { [dia(0)]: { comidasCount: 1, calorias: 900 }, [dia(1)]: { minutosEstudio: 95 } },
      metaKcal: 2000,
      hoy: HOY,
    });
    expect(datos.kcal).toBeNull();
    expect(lineasSemanaPasada(datos)).toEqual(['Activo 2 de 7 días', '1,6\u00A0h de estudio']);
  });

  test('cambio de año: el lunes 4 de enero mira la última semana de diciembre', () => {
    const hoy = '2027-01-04';
    const datos = datosSemanaPasada({ resumenPorFecha: resumenCon(['2026-12-28', '2026-12-31', '2027-01-03']), hoy });
    expect(datos.lunes).toBe('2026-12-28');
    expect(datos.diasActivos).toBe(3);
  });

  test('sugerencias sin regaños', () => {
    const base = { lunes, diasActivos: 5, kcal: null, peso: null, estudioMin: null };
    expect(sugerenciaSemana(base)).toMatch(/Buen ritmo/);
    expect(sugerenciaSemana({ ...base, kcal: { media: 1500, meta: 2000, dias: 4 } })).toMatch(/Anotar cada comida/);
    expect(sugerenciaSemana({ ...base, kcal: { media: 2500, meta: 2000, dias: 4 } })).toMatch(/más ligera/);
    expect(sugerenciaSemana(null)).toBeNull();
  });
});

describe('clave de constancia y respaldo', () => {
  test('sanea fechas, lunes, explicaciones y __proto__', () => {
    const crudo = JSON.parse(
      '{"regresoCerradoTrasActividad":"2026-02-30","semanaSaltada":"2026-11-24","explicaciones":{"__proto__":{"explicacion":"x","sugerencia":"y"},"2026-11-23":{"explicacion":"Bien.","sugerencia":"Sigue."},"2026-11-24":{"explicacion":"No es lunes.","sugerencia":"x"},"2026-11-16":{"explicacion":"","sugerencia":"x"}}}'
    );
    const s = sanearConstancia(crudo);
    expect(s.regresoCerradoTrasActividad).toBeNull();
    expect(s.semanaSaltada).toBeNull();
    expect(Object.keys(s.explicaciones)).toEqual(['2026-11-23']);
    expect(Object.getPrototypeOf(s.explicaciones)).toBe(Object.prototype);
    expect(sanearConstancia(null)).toEqual({ regresoCerradoTrasActividad: null, semanaSaltada: null, explicaciones: {} });
    expect(sanearConstancia([1])).toEqual({ regresoCerradoTrasActividad: null, semanaSaltada: null, explicaciones: {} });
  });

  test('tope de 12 semanas: quedan las más recientes', () => {
    const explicaciones = {};
    for (let i = 0; i < 15; i += 1) explicaciones[sumarDias('2026-11-30', -7 * i)] = { explicacion: `S${i}`, sugerencia: 'x' };
    const s = sanearConstancia({ explicaciones });
    expect(Object.keys(s.explicaciones)).toHaveLength(MAX_SEMANAS_EXPLICACION);
    expect(s.explicaciones['2026-11-30']).toBeTruthy();
    expect(s.explicaciones[sumarDias('2026-11-30', -7 * 12)]).toBeUndefined();
  });

  test('respaldo de ida y vuelta: viaja y se sanea al restaurar', async () => {
    const AsyncStorage = require('@react-native-async-storage/async-storage');
    const { construirRespaldo, validarRespaldo } = require('../src/services/respaldo');
    await AsyncStorage.clear();
    const valor = { regresoCerradoTrasActividad: '2026-11-20', semanaSaltada: '2026-11-23', explicaciones: { '2026-11-23': { explicacion: 'Bien.', sugerencia: 'Sigue.' } } };
    await AsyncStorage.setItem(CLAVE_CONSTANCIA, JSON.stringify(valor));
    const respaldo = await construirRespaldo({ incluirFotos: false });
    expect(JSON.parse(respaldo.datos[CLAVE_CONSTANCIA])).toEqual(valor);
    const hostil = { ...respaldo, datos: { ...respaldo.datos, [CLAVE_CONSTANCIA]: JSON.stringify({ ...valor, semanaSaltada: '2026-13-01' }) } };
    const r = validarRespaldo(hostil);
    expect(r.ok).toBe(true);
    expect(JSON.parse(r.datos[CLAVE_CONSTANCIA]).semanaSaltada).toBeNull();
  });
});

describe('CA-4: validación de «Explicar mi semana»', () => {
  test('corta a 300/140 y rechaza solo si falta un campo o el tipo no es texto', () => {
    const largo = validarExplicacionSemana({ explicacion: 'a'.repeat(400), sugerencia: 'b'.repeat(200) });
    expect(largo.explicacion.length).toBe(300);
    expect(largo.sugerencia.length).toBe(140);
    expect(validarExplicacionSemana({ explicacion: 'Bien.' })).toBeNull();
    expect(validarExplicacionSemana({ explicacion: 3, sugerencia: 'x' })).toBeNull();
    expect(validarExplicacionSemana({ explicacion: '  ', sugerencia: 'x' })).toBeNull();
    expect(validarExplicacionSemana(null)).toBeNull();
    expect(validarExplicacionSemana([])).toBeNull();
  });

  test('el prompt lleva solo números agregados y la etiqueta del objetivo', () => {
    const c = construirContextoSemana(
      { lunes: '2026-11-23', diasActivos: 4, kcal: { media: 1900, meta: 2000, dias: 4 }, peso: { cambioKg: -0.4, pesos: 3 }, estudioMin: 120 },
      'Definición'
    );
    const prompt = construirPromptExplicacionSemana(c);
    expect(prompt).toContain('4 de 7');
    expect(prompt).toContain('1900 kcal');
    expect(prompt).toContain('-0,4 kg');
    expect(prompt).toContain('Bajar de peso');
    expect(prompt).not.toMatch(/Definición/);
    expect(construirContextoSemana(null)).toBeNull();
    expect(construirContextoSemana({ lunes: 'x', diasActivos: 1 }, '<script>').objetivo).toBeNull();
  });
});
