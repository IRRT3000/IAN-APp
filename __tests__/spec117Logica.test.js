/**
 * Spec 117: lógica sin pantallas. Texto del resumen del día (CA-1), voz (CA-2), validador y guardado del
 * «Resumen con IA» (CA-3), contexto y validador del plan de repaso (CA-4) y respaldo de los dos prefijos (CA-6).
 * Claves falsas y Gemini simulado: nunca hay red real.
 */
import '../test-utils/setupComponentes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as gemini from '../src/services/gemini';
import * as alertas from '../src/utils/alertUtils';
import { TEXTO_SIN_REGISTROS, datosResumenDia, textoResumenDia } from '../src/utils/resumenDia';
import {
  ESQUEMA_RESUMEN_DIA,
  LARGO_ANIMO_DIA,
  LARGO_RESUMEN_DIA,
  PREFIJO_RESUMEN_DIA,
  construirContextoResumenDia,
  construirPromptResumenDia,
  esResumenDiaValido,
  validarResumenDia,
} from '../src/utils/resumenDiaIA';
import {
  LARGO_MOTIVO_REPASO,
  MAX_ITEMS_REPASO,
  PREFIJO_PLAN_REPASO,
  contextoRepaso,
  construirPromptPlanRepaso,
  esPlanRepasoValido,
  validarPlanRepaso,
} from '../src/utils/planRepaso';
import { claveResumenDia, leerResumenDiaIA, resumirDia, __reiniciarResumenDiaParaTests } from '../src/services/resumenDia';
import { clavePlanRepaso, leerPlanRepaso, pedirPlanRepaso, __reiniciarPlanRepasoParaTests } from '../src/services/planRepaso';
import { __reiniciarVozParaTests, detener, elegirVoz, hablar, vozDisponible } from '../src/utils/voz';
import { avanzarGeneracionDatos } from '../src/utils/generacionDatos';
import { textoEjercicios } from '../src/utils/cardio';

jest.mock('expo-file-system', () => ({
  Directory: jest.fn(() => ({ exists: false, delete: jest.fn() })),
  File: jest.fn(),
  Paths: { document: 'doc', cache: 'cache' },
}));

const CLAVE = 'clave-de-prueba-1234567890';
const HOY = '2026-11-29';
const ENTORNO = { ahora: () => 0, esperar: async () => {}, aleatorio: () => 0.5 };
const respuestaGemini = (json) => ({
  ok: true,
  status: 200,
  json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(json) }] } }] }),
});
// Spec 214: el día cuenta ejercicios distintos, así que cada registro lleva su nombre.
const fuerza = (id, ejercicio = 'Sentadilla') => ({ id, ejercicio, fecha: HOY, series: 1, seriesDetalle: [{ serie: 1, peso: 80, repeticiones: 8 }] });
const DATOS_CA1 = {
  entrenamientosHoy: [fuerza('a'), fuerza('b', 'Remo'), fuerza('c', 'Press de banca')],
  ejercicios: 3,
  kcal: 1240,
  metaKcal: 2080,
  aguaMl: 1500,
  metaAgua: 2000,
  suenoHoras: 7,
  animo: null,
  minutosEstudio: 30,
  metaEstudio: 60,
};

beforeEach(async () => {
  await AsyncStorage.clear();
  __reiniciarResumenDiaParaTests();
  __reiniciarPlanRepasoParaTests();
  Speech.speak.mockClear();
  Speech.stop.mockClear();
  __reiniciarVozParaTests();
  global.fetch = jest.fn();
});
afterEach(() => {
  jest.restoreAllMocks();
  delete global.fetch;
});

describe('CA-1: texto del resumen del día', () => {
  test('el texto exacto con 3 ejercicios, kcal, agua, sueño y estudio', () => {
    expect(textoResumenDia(datosResumenDia(DATOS_CA1))).toBe(
      'Hoy: 3 ejercicios, 1240 de 2080 kcal, 1,5 L de 2 L de agua, 7 h de sueño y 30 min de estudio.'
    );
  });
  test('sin nada registrado', () => {
    const datos = datosResumenDia({ metaKcal: 2080, metaAgua: 2000, metaEstudio: 60 });
    expect(datos.hayDatos).toBe(false);
    expect(textoResumenDia(datos)).toBe(TEXTO_SIN_REGISTROS);
    expect(TEXTO_SIN_REGISTROS).toBe('Hoy aún no hay registros.');
  });
  test('12 500 kcal llevan U+00A0 de miles', () => {
    const t = textoResumenDia(datosResumenDia({ kcal: 12500, metaKcal: 2080 }));
    expect(t).toBe('Hoy: 12 500 de 2080 kcal.');
  });
  test('solo agua (sin meta, también)', () => {
    expect(textoResumenDia(datosResumenDia({ aguaMl: 750, metaAgua: 2000 }))).toBe('Hoy: 750 ml de 2 L de agua.');
    expect(textoResumenDia(datosResumenDia({ aguaMl: 1500, metaAgua: null }))).toBe('Hoy: 1,5 L de agua.');
  });
  test('solo cardio usa textoEntrenoDia; sin lista, el contador; ánimo con su etiqueta', () => {
    const cardio = { id: 'c', tipo: 'cardio', actividad: 'correr', ejercicio: 'Correr', minutos: 30, fecha: HOY, series: 0, seriesDetalle: [] };
    expect(textoResumenDia(datosResumenDia({ entrenamientosHoy: [cardio] }))).toBe('Hoy: 30 min de cardio.');
    expect(textoResumenDia(datosResumenDia({ ejercicios: 1, animo: 4, suenoHoras: 7.5 }))).toBe(
      'Hoy: 1 ejercicio, 7,5 h de sueño y ánimo bien.'
    );
    expect(textoEjercicios(2)).toBe('2 ejercicios');
  });
});

describe('CA-2: voz', () => {
  test('elegirVoz: es-MX si existe, si no es-ES; lista vacía da es-ES; sin español, null', () => {
    expect(elegirVoz([{ identifier: 'a', language: 'en-US' }, { identifier: 'b', language: 'es_MX' }])).toEqual({ language: 'es-MX', voice: 'b' });
    expect(elegirVoz([{ identifier: 'c', language: 'es-ES' }])).toEqual({ language: 'es-ES', voice: 'c' });
    expect(elegirVoz([])).toEqual({ language: 'es-ES' });
    expect(elegirVoz([{ identifier: 'a', language: 'en-US' }])).toBeNull();
  });
  test('hablar llama a Speech.speak con el texto y el idioma en español; detener a Speech.stop', async () => {
    expect(vozDisponible()).toBe(true);
    expect(await hablar('Hoy: 1 ejercicio.')).toBe(true);
    expect(Speech.speak).toHaveBeenCalledWith('Hoy: 1 ejercicio.', expect.objectContaining({ language: 'es-ES' }));
    detener();
    expect(Speech.stop).toHaveBeenCalled();
  });
  test('«Detener» mientras se esperan las voces: Speech.speak nunca se llama', async () => {
    let soltar;
    Speech.getAvailableVoicesAsync.mockImplementationOnce(() => new Promise((r) => { soltar = r; }));
    const lectura = hablar('Hoy: algo.');
    detener();
    soltar([{ identifier: 'es', language: 'es-ES' }]);
    expect(await lectura).toBe(false);
    expect(Speech.speak).not.toHaveBeenCalled();
  });
  test('la lista de voces no vacía se guarda: una segunda lectura no la vuelve a pedir', async () => {
    Speech.getAvailableVoicesAsync.mockClear();
    await hablar('Uno');
    await hablar('Dos');
    expect(Speech.getAvailableVoicesAsync).toHaveBeenCalledTimes(1);
    expect(Speech.speak).toHaveBeenCalledTimes(2);
  });
  test('sin voz en español: aviso y no habla', async () => {
    Speech.getAvailableVoicesAsync.mockResolvedValueOnce([{ identifier: 'en', language: 'en-US' }]);
    const alerta = jest.spyOn(alertas, 'mostrarAlerta').mockImplementation(() => {});
    expect(await hablar('Hola')).toBe(false);
    expect(Speech.speak).not.toHaveBeenCalled();
    expect(alerta.mock.calls[0][1]).toBe('Tu teléfono no tiene voz en español instalada.');
  });
  test('web: sin speechSynthesis no hay voz; con él, SpeechSynthesisUtterance en es-ES', async () => {
    const original = Platform.OS;
    Platform.OS = 'web';
    try {
      delete window.speechSynthesis;
      expect(vozDisponible()).toBe(false);
      const speak = jest.fn();
      const cancel = jest.fn();
      window.speechSynthesis = { speak, cancel, getVoices: () => [] };
      window.SpeechSynthesisUtterance = function Frase(t) {
        this.text = t;
      };
      expect(vozDisponible()).toBe(true);
      expect(await hablar('Hola')).toBe(true);
      // Se habla en la siguiente vuelta, después del `cancel`.
      expect(speak).not.toHaveBeenCalled();
      await new Promise((r) => setTimeout(r, 5));
      expect(speak.mock.calls[0][0]).toEqual(expect.objectContaining({ text: 'Hola', lang: 'es-ES' }));
      detener();
      expect(cancel).toHaveBeenCalled();
      // «Detener» antes de esa vuelta: no llega a hablar.
      await hablar('Otra');
      detener();
      await new Promise((r) => setTimeout(r, 5));
      expect(speak).toHaveBeenCalledTimes(1);
    } finally {
      Platform.OS = original;
      delete window.speechSynthesis;
      delete window.SpeechSynthesisUtterance;
    }
  });
});

describe('CA-3: Resumen con IA', () => {
  const contexto = () => construirContextoResumenDia(datosResumenDia(DATOS_CA1), HOY);

  test('el contexto solo lleva números y la etiqueta del ánimo; el prompt no lleva texto libre', () => {
    const c = construirContextoResumenDia(datosResumenDia({ ...DATOS_CA1, animo: 2 }), HOY);
    expect(c).toEqual(expect.objectContaining({ kcal: 1240, metaKcal: 2080, aguaMl: 1500, animo: 'Mal', minutosEstudio: 30 }));
    expect(construirPromptResumenDia(c)).toContain('280');
    expect(construirContextoResumenDia(datosResumenDia({}), HOY)).toBeNull();
  });

  test('validador: corta a 280 y 120; un campo que falta da null', () => {
    const v = validarResumenDia({ resumen: 'a'.repeat(400), animo: 'b'.repeat(200) });
    expect(v.resumen.length).toBeLessThanOrEqual(LARGO_RESUMEN_DIA);
    expect(v.animo.length).toBeLessThanOrEqual(LARGO_ANIMO_DIA);
    expect(validarResumenDia({ resumen: 'Bien' })).toBeNull();
    expect(validarResumenDia({ resumen: '  ', animo: 'x' })).toBeNull();
  });

  test('manda el esquema y guarda lo validado por día', async () => {
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(CLAVE);
    global.fetch = jest.fn(async () => respuestaGemini({ resumen: 'Buen día.', animo: 'Sigue así.' }));
    const entrada = await resumirDia({
      fecha: HOY,
      datos: datosResumenDia(DATOS_CA1),
      textoLocal: 'Hoy: algo.',
      pedir: (c) => gemini.resumirDiaConGemini(c, { entorno: ENTORNO }),
    });
    expect(entrada.resumen).toEqual({ resumen: 'Buen día.', animo: 'Sigue así.' });
    const cuerpo = JSON.parse(global.fetch.mock.calls[0][1].body);
    expect(JSON.stringify(cuerpo)).toContain(JSON.stringify(ESQUEMA_RESUMEN_DIA.properties.animo));
    expect(global.fetch.mock.calls[0][0]).not.toContain(CLAVE);
    expect((await leerResumenDiaIA(HOY)).resumen.resumen).toBe('Buen día.');
    expect(claveResumenDia(HOY)).toBe(`${PREFIJO_RESUMEN_DIA}${HOY}`);
  });

  test('una respuesta inválida da error y no se guarda', async () => {
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(CLAVE);
    global.fetch = jest.fn(async () => respuestaGemini({ resumen: 3 }));
    await expect(gemini.resumirDiaConGemini(contexto(), { entorno: ENTORNO })).rejects.toThrow();
    expect(await AsyncStorage.getItem(claveResumenDia(HOY))).toBeNull();
  });

  test('sin datos o sin clave no hay petición', async () => {
    await expect(gemini.resumirDiaConGemini(null)).rejects.toThrow('Registra algo hoy para que la IA lo resuma.');
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(null);
    await expect(gemini.resumirDiaConGemini(contexto(), { entorno: ENTORNO })).rejects.toThrow();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('si se borran los datos durante la llamada no se guarda; poda a 30 días', async () => {
    const pedir = async () => {
      avanzarGeneracionDatos();
      return { resumen: { resumen: 'a', animo: 'b' }, modeloUsado: 'm' };
    };
    expect(await resumirDia({ fecha: HOY, datos: datosResumenDia(DATOS_CA1), textoLocal: 't', pedir })).toBeNull();
    expect(await AsyncStorage.getItem(claveResumenDia(HOY))).toBeNull();

    for (let d = 1; d <= 31; d += 1) {
      const f = `2026-10-${String(d).padStart(2, '0')}`;
      await AsyncStorage.setItem(claveResumenDia(f), JSON.stringify({ fecha: f, resumen: { resumen: 'a', animo: 'b' }, creadoEn: 1 }));
    }
    const ok = async () => ({ resumen: { resumen: 'Hoy.', animo: 'Va.' }, modeloUsado: 'm' });
    await resumirDia({ fecha: HOY, datos: datosResumenDia(DATOS_CA1), textoLocal: 't', pedir: ok });
    const claves = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIJO_RESUMEN_DIA));
    expect(claves).toHaveLength(30);
    expect(claves).toContain(claveResumenDia(HOY));
  });

  test('entrada guardada: fecha real, igual a la de la clave y sin __proto__', () => {
    const e = { fecha: HOY, resumen: { resumen: 'a', animo: 'b' }, creadoEn: 1 };
    expect(esResumenDiaValido(e, claveResumenDia(HOY))).toBe(true);
    expect(esResumenDiaValido(e, claveResumenDia('2026-11-28'))).toBe(false);
    expect(esResumenDiaValido({ ...e, fecha: '2026-02-30' })).toBe(false);
    expect(esResumenDiaValido(JSON.parse(`{"__proto__":{"x":1},"fecha":"${HOY}","resumen":{"resumen":"a","animo":"b"},"creadoEn":1}`))).toBe(false);
  });
});

describe('CA-4: plan de repaso', () => {
  const MATERIAS = [{ id: 'm1', nombre: 'Física' }, { id: 'm2', nombre: 'Historia' }];
  const ses = (id, materiaId, tema, fecha, comprension = null, minutos = 30) => ({ id, materiaId, tema, fecha, comprension, minutos, apuntes: 'secreto' });
  const SESIONES = [
    ses('s1', 'm1', 'Vectores', '2026-11-28', 'No tanto'),
    ses('s2', 'm1', 'Vectores', '2026-11-20', 'Bien', 20),
    ses('s3', 'm2', 'La "Revolución"', '2026-11-16'),
    ses('s4', 'm2', 'Viejo', '2026-11-15'),
  ];

  test('contexto: 14 días, agrupa por tema, nombra la materia y no lleva apuntes', () => {
    const c = contextoRepaso(SESIONES, HOY, MATERIAS);
    expect(c.temas.map((t) => t.tema)).toEqual(['Vectores', "La 'Revolución'"]);
    expect(c.temas[0]).toEqual(expect.objectContaining({ materia: 'Física', minutos: 50, sesiones: 2, comprension: 'No tanto', diasDesde: 1 }));
    const prompt = construirPromptPlanRepaso(c);
    expect(prompt).not.toContain('secreto');
    expect(prompt).toContain('comprensión: sin indicar');
    expect(contextoRepaso([], HOY, MATERIAS).temas).toEqual([]);
  });

  test('el corte y la validación miden igual (puntos de código): un tema con emojis guardado se relee', () => {
    const tema = '\u{1F4D8}'.repeat(120);
    const c = contextoRepaso([ses('e', 'm1', tema, HOY)], HOY, MATERIAS);
    const v = validarPlanRepaso({ items: [{ materia: 'Física', tema: c.temas[0].tema, cuando: 'hoy', motivo: '\u{1F600}'.repeat(150) }] }, c.temas);
    expect(Array.from(v.items[0].motivo).length).toBeLessThanOrEqual(LARGO_MOTIVO_REPASO);
    expect(esPlanRepasoValido({ fecha: HOY, plan: v, creadoEn: 1 }, clavePlanRepaso(HOY))).toBe(true);
  });

  test('validador: descarta temas inventados, `cuando` fuera de lista y repetidos; motivo ≤ 100; 5 como mucho', () => {
    const { temas } = contextoRepaso(SESIONES, HOY, MATERIAS);
    const v = validarPlanRepaso(
      {
        items: [
          { materia: 'física', tema: 'vectores', cuando: 'hoy', motivo: 'm'.repeat(300) },
          { materia: 'Física', tema: 'Vectores', cuando: 'mañana', motivo: 'repetido' },
          { materia: 'Física', tema: 'Óptica', cuando: 'hoy', motivo: 'inventado' },
          { materia: 'Historia', tema: "La 'Revolución'", cuando: 'el lunes', motivo: 'fuera' },
          { materia: 'Historia', tema: "La 'Revolución'", cuando: 'esta semana', motivo: 'Hace días.' },
        ],
      },
      temas
    );
    expect(v.items).toHaveLength(2);
    expect(v.items[0]).toEqual(expect.objectContaining({ materia: 'Física', tema: 'Vectores', cuando: 'hoy' }));
    expect(v.items[0].motivo.length).toBeLessThanOrEqual(LARGO_MOTIVO_REPASO);
    expect(v.items[1].tema).toBe("La 'Revolución'");
    expect(validarPlanRepaso({ items: [{ materia: 'X', tema: 'Y', cuando: 'hoy', motivo: 'z' }] }, temas)).toBeNull();

    const muchos = Array.from({ length: 8 }, (_, i) => ses(`x${i}`, 'm1', `T${i}`, HOY));
    const c8 = contextoRepaso(muchos, HOY, MATERIAS);
    const v8 = validarPlanRepaso({ items: c8.temas.map((t) => ({ materia: t.materia, tema: t.tema, cuando: 'hoy', motivo: 'ok' })) }, c8.temas);
    expect(v8.items).toHaveLength(MAX_ITEMS_REPASO);
  });

  test('gemini: sin sesiones no hay petición; con respuesta simulada guarda el plan del día', async () => {
    await expect(gemini.planRepasoConGemini({ temas: [] })).rejects.toThrow('Registra una sesión de estudio para tener un plan.');
    expect(global.fetch).not.toHaveBeenCalled();
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(CLAVE);
    global.fetch = jest.fn(async () =>
      respuestaGemini({ items: [{ materia: 'Física', tema: 'Vectores', cuando: 'hoy', motivo: 'Comprensión baja.' }] })
    );
    const contexto = contextoRepaso(SESIONES, HOY, MATERIAS);
    const entrada = await pedirPlanRepaso({ fecha: HOY, contexto, pedir: (c) => gemini.planRepasoConGemini(c, { entorno: ENTORNO }) });
    expect(entrada.plan.items[0].tema).toBe('Vectores');
    expect((await leerPlanRepaso(HOY)).plan.items).toHaveLength(1);
    expect(clavePlanRepaso(HOY)).toBe(`${PREFIJO_PLAN_REPASO}${HOY}`);
  });

  test('una respuesta solo con temas inventados lanza y no guarda', async () => {
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(CLAVE);
    global.fetch = jest.fn(async () => respuestaGemini({ items: [{ materia: 'Química', tema: 'Moles', cuando: 'hoy', motivo: 'x' }] }));
    const contexto = contextoRepaso(SESIONES, HOY, MATERIAS);
    await expect(pedirPlanRepaso({ fecha: HOY, contexto, pedir: (c) => gemini.planRepasoConGemini(c, { entorno: ENTORNO }) })).rejects.toThrow();
    expect(await AsyncStorage.getItem(clavePlanRepaso(HOY))).toBeNull();
  });
});

describe('CA-6: respaldo de los dos prefijos', () => {
  const resumen = (f) => ({ fecha: f, resumen: { resumen: 'a', animo: 'b' }, creadoEn: 1 });
  const plan = (f) => ({ fecha: f, plan: { items: [{ materia: 'Física', tema: 'Vectores', cuando: 'hoy', motivo: 'x' }] }, creadoEn: 1, firma: '' });
  const envolver = (datos) => ({ app: 'mi-fitness-app', version: 1, creado: '2026-11-29 10:00', plataforma: 'android', datos, fotos: [] });

  test('ida y vuelta conserva los dos prefijos', async () => {
    const respaldo = require('../src/services/respaldo');
    await AsyncStorage.setItem(claveResumenDia(HOY), JSON.stringify(resumen(HOY)));
    await AsyncStorage.setItem(clavePlanRepaso(HOY), JSON.stringify(plan(HOY)));
    expect(respaldo.esClavePermitida(`${PREFIJO_RESUMEN_DIA}hoy`)).toBe(false);
    const { datos } = await respaldo.construirRespaldo();
    await AsyncStorage.clear();
    const validado = respaldo.validarRespaldo(envolver(datos));
    expect(validado.ok).toBe(true);
    await respaldo.restaurarRespaldo(validado);
    expect(JSON.parse(await AsyncStorage.getItem(claveResumenDia(HOY)))).toEqual(resumen(HOY));
    expect(JSON.parse(await AsyncStorage.getItem(clavePlanRepaso(HOY)))).toEqual(plan(HOY));
  });

  test('500 claves restauran solo las 30 más recientes; una dañada se descarta sin romper el respaldo', () => {
    const respaldo = require('../src/services/respaldo');
    const datos = {};
    for (let i = 0; i < 500; i += 1) {
      const [y, m, d] = [2025 + Math.floor(i / 336), 1 + (Math.floor(i / 28) % 12), 1 + (i % 28)];
      const f = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      datos[claveResumenDia(f)] = JSON.stringify(resumen(f));
    }
    datos[clavePlanRepaso(HOY)] = JSON.stringify({ ...plan(HOY), plan: { items: [{ materia: 'x', tema: 'y', cuando: 'el lunes', motivo: 'z' }] } });
    datos[clavePlanRepaso('2026-11-28')] = JSON.stringify(plan('2026-11-29'));
    const validado = respaldo.validarRespaldo(envolver(datos));
    expect(validado.ok).toBe(true);
    const claves = Object.keys(validado.datos).filter((k) => k.startsWith(PREFIJO_RESUMEN_DIA)).sort();
    expect(claves).toHaveLength(30);
    expect(claves[29] > claves[0]).toBe(true);
    expect(Object.keys(validado.datos).some((k) => k.startsWith(PREFIJO_PLAN_REPASO))).toBe(false);
    expect(esPlanRepasoValido(plan(HOY), clavePlanRepaso(HOY))).toBe(true);
  });
});
