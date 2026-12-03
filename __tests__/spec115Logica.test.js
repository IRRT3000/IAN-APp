/**
 * Spec 115: lógica sin pantallas. `useClaveIA` y su evento (CA-2), el análisis de la sesión (contexto, esquema,
 * validador, guardado y candado: CA-3, CA-4), la nota de privacidad (CA-6) y el respaldo.
 * Las claves son falsas ('clave-de-prueba…') y Gemini está simulado: nunca hay red real.
 */
import '../test-utils/setupComponentes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook } from '@testing-library/react-native';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as gemini from '../src/services/gemini';
import { useClaveIA, releerClaveIA } from '../src/utils/useClaveIA';
import { suscribirCambioClave } from '../src/utils/eventoClaveIA';
import {
  ESQUEMA_ANALISIS_SESION,
  LARGO_RESUMEN_SESION,
  PREFIJO_ANALISIS_SESION,
  construirContextoSesion,
  construirPromptAnalisisSesion,
  esAnalisisSesionValido,
  esFechaAnalisisValida,
  validarAnalisisSesion,
} from '../src/utils/analisisSesion';
import {
  analizarSesionDelDia,
  claveAnalisisSesion,
  guardarAnalisisSesion,
  leerAnalisisSesion,
  __reiniciarAnalisisSesionParaTests,
} from '../src/services/analisisSesion';
import { reclamarAvisoPrivacidadIA } from '../src/services/avisoPrivacidadIA';
import { sanearAvisoIA } from '../src/utils/avisoPrivacidadIA';
import { CLAVE_PREFERENCIAS } from '../src/services/sonidos';
import { avanzarGeneracionDatos } from '../src/utils/generacionDatos';
import { borrarTodosLosDatos } from '../src/services/borrarTodo';

const SecureStore = require('expo-secure-store');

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
const reg = (id, ejercicio, fecha, series, extra = {}) => ({
  id,
  ejercicio,
  fecha,
  creadoEn: Number(id.replace(/\D/g, '')) || 1,
  series: series.length,
  seriesDetalle: series.map(([peso, repeticiones], i) => ({ serie: i + 1, peso, repeticiones })),
  ...extra,
});
const HISTORIAL = [
  reg('e1', 'Sentadilla', '2026-11-22', [[80, 8], [80, 8]]),
  reg('e2', 'Sentadilla', HOY, [[85, 8], [85, 7]], { nota: 'me dolía la rodilla, Juan' }),
  reg('e3', 'Press "banca"', HOY, [[60, 10]]),
  { id: 'c1', tipo: 'cardio', ejercicio: 'Correr', fecha: HOY, minutos: 30, series: 0 },
];
const ANALISIS_OK = {
  resumen: 'Subiste el peso en sentadilla respecto a la última vez.',
  puntos: ['Sentadilla: 85 kg frente a 80 kg.', 'Press banca: primera vez.'],
  sugerencia: { ejercicio: 'Sentadilla', texto: 'Intenta 8 reps en la segunda serie.' },
};

beforeEach(async () => {
  await AsyncStorage.clear();
  SecureStore.__reiniciar();
  __reiniciarAnalisisSesionParaTests();
  delete global.fetch;
});
afterEach(() => {
  jest.restoreAllMocks();
  delete global.fetch;
});

describe('CA-2: useClaveIA cambia en vivo', () => {
  test('guardar y borrar la clave actualizan el hook sin recargar', async () => {
    const { result } = await renderHook(() => useClaveIA());
    await act(async () => {});
    expect(result.current).toEqual({ disponible: false, cargando: false });
    await act(async () => {
      expect(await apiKeyStorage.guardarApiKeyGemini(CLAVE)).toBe(true);
    });
    expect(result.current.disponible).toBe(true);
    await act(async () => {
      await apiKeyStorage.eliminarApiKeyGemini();
    });
    expect(result.current.disponible).toBe(false);
  });

  test('solo expone booleanos, nunca la clave', async () => {
    await apiKeyStorage.guardarApiKeyGemini(CLAVE);
    const { result } = await renderHook(() => useClaveIA());
    await act(async () => {});
    expect(Object.keys(result.current).sort()).toEqual(['cargando', 'disponible']);
    Object.values(result.current).forEach((v) => expect(typeof v).toBe('boolean'));
    expect(JSON.stringify(result.current)).not.toContain(CLAVE);
  });

  test('una lectura vieja que termina tarde no pisa a una más nueva', async () => {
    let resolverVieja;
    const espia = jest
      .spyOn(apiKeyStorage, 'cargarApiKeyGemini')
      .mockImplementationOnce(() => new Promise((r) => (resolverVieja = r)))
      .mockResolvedValueOnce(null);
    const { result } = await renderHook(() => useClaveIA());
    await act(async () => {
      await releerClaveIA();
    });
    expect(result.current).toEqual({ disponible: false, cargando: false });
    await act(async () => resolverVieja(CLAVE));
    expect(result.current.disponible).toBe(false);
    expect(espia).toHaveBeenCalledTimes(2);
  });

  test('el aviso sale siempre al borrar, aunque no hubiera clave, y también en «Borrar todo»', async () => {
    const oyente = jest.fn();
    const quitar = suscribirCambioClave(oyente);
    await apiKeyStorage.eliminarApiKeyGemini();
    expect(oyente).toHaveBeenCalledTimes(1);
    await borrarTodosLosDatos();
    expect(oyente).toHaveBeenCalledTimes(2);
    quitar();
  });

  test('«Borrar todo» con clave: el hook pasa a sin clave', async () => {
    await apiKeyStorage.guardarApiKeyGemini(CLAVE);
    const { result } = await renderHook(() => useClaveIA());
    await act(async () => {});
    expect(result.current.disponible).toBe(true);
    await act(async () => {
      await borrarTodosLosDatos();
    });
    expect(result.current.disponible).toBe(false);
  });
});

describe('RF-4: contexto y prompt de la sesión', () => {
  test('agrupa por ejercicio, compara con la última vez, marca el récord y deja fuera cardio y notas', () => {
    const delDia = HISTORIAL.filter((r) => r.fecha === HOY);
    const c = construirContextoSesion(delDia, HISTORIAL, HOY);
    expect(c.hayFuerza).toBe(true);
    expect(c.ejercicios.map((e) => e.nombre)).toEqual(['Sentadilla', "Press 'banca'"]);
    const [sentadilla, press] = c.ejercicios;
    expect(sentadilla.series).toEqual([{ peso: 85, reps: 8 }, { peso: 85, reps: 7 }]);
    expect(sentadilla.ultimaVez).toEqual({ fecha: '2026-11-22', series: [{ peso: 80, reps: 8 }, { peso: 80, reps: 8 }] });
    expect(sentadilla.recordPrevio.pesoMaximo).toBe(80);
    expect(sentadilla.esRecord).toBe(true);
    expect(press.ultimaVez).toBeNull();
    const prompt = construirPromptAnalisisSesion(c);
    expect(prompt).toContain('85 kg × 8');
    // Spec 146: la fecha va legible, no en formato técnico.
    expect(prompt).toMatch(/La última vez \(domingo 22 de noviembre( de 2026)?\): 80 kg × 8, 80 kg × 8/);
    expect(prompt).not.toMatch(/rodilla|Juan|Correr|undefined|NaN/);
    expect(c.firma).toBe('e2|e3');
  });

  test('un día sin fuerza no tiene nada que analizar', () => {
    const c = construirContextoSesion([HISTORIAL[3]], HISTORIAL, HOY);
    expect(c.hayFuerza).toBe(false);
    expect(c.ejercicios).toEqual([]);
  });
});

describe('RF-4: validador del esquema', () => {
  const nombres = ['Sentadilla', 'Press banca'];
  // Spec 264 (CA-4): la validación tolera hasta el límite de lectura (240).
  test('recorta el veredicto (Spec 264: 240 caracteres) y deja 3 puntos', () => {
    const v = validarAnalisisSesion({ ...ANALISIS_OK, resumen: 'a'.repeat(400), puntos: ['1', '2', '3', '4'] }, nombres);
    expect(v.resumen.length).toBe(LARGO_RESUMEN_SESION);
    expect(v.puntos).toEqual(['1', '2', '3']);
  });
  test('una sugerencia de un ejercicio que no se envió es null', () => {
    const v = validarAnalisisSesion({ ...ANALISIS_OK, sugerencia: { ejercicio: 'Peso muerto', texto: 'x' } }, nombres);
    expect(v.sugerencia).toBeNull();
    expect(validarAnalisisSesion({ ...ANALISIS_OK, sugerencia: { ejercicio: 'sentadilla', texto: 'x' } }, nombres).sugerencia).toEqual({
      ejercicio: 'Sentadilla',
      texto: 'x',
    });
  });
  test.each([[null], [[]], [{ resumen: '', puntos: [] }], [{ resumen: 'ok' }], [{ resumen: 'ok', puntos: 'uno' }]])(
    'respuesta inválida %#: null',
    (json) => {
      expect(validarAnalisisSesion(json, nombres)).toBeNull();
    }
  );
  test('fechas sin new Date: bisiestos y días imposibles', () => {
    expect(esFechaAnalisisValida('2028-02-29')).toBe(true);
    expect(esFechaAnalisisValida('2026-02-29')).toBe(false);
    expect(esFechaAnalisisValida('2026-11-31')).toBe(false);
    expect(esFechaAnalisisValida('2026-1-01')).toBe(false);
    expect(esAnalisisSesionValido({ fecha: '2026-02-30', analisis: { ...ANALISIS_OK }, creadoEn: 1 })).toBe(false);
    expect(esAnalisisSesionValido({ fecha: HOY, analisis: { ...ANALISIS_OK }, creadoEn: 1 })).toBe(true);
  });
});

describe('gemini.analizarSesionEntrenoConGemini', () => {
  const contexto = () => construirContextoSesion(HISTORIAL.filter((r) => r.fecha === HOY), HISTORIAL, HOY);

  test('manda el esquema JSON y devuelve lo validado', async () => {
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(CLAVE);
    global.fetch = jest.fn(async () => respuestaGemini({ ...ANALISIS_OK, sugerencia: { ejercicio: 'Sentadilla', texto: 'Una rep más.' } }));
    const { analisis } = await gemini.analizarSesionEntrenoConGemini(contexto(), { entorno: ENTORNO });
    expect(analisis.sugerencia).toEqual({ ejercicio: 'Sentadilla', texto: 'Una rep más.' });
    const cuerpo = JSON.parse(global.fetch.mock.calls[0][1].body);
    expect(cuerpo.generationConfig.responseMimeType ?? cuerpo.generationConfig.response_mime_type).toBe('application/json');
    expect(JSON.stringify(cuerpo)).toContain(JSON.stringify(ESQUEMA_ANALISIS_SESION.properties.resumen));
    expect(global.fetch.mock.calls[0][0]).not.toContain(CLAVE);
  });

  test('una respuesta fuera del esquema lanza el error genérico y no se guarda nada (CA-3)', async () => {
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(CLAVE);
    global.fetch = jest.fn(async () => respuestaGemini({ resumen: '', puntos: 'nada' }));
    await expect(
      analizarSesionDelDia({
        fecha: HOY,
        registrosDelDia: HISTORIAL.filter((r) => r.fecha === HOY),
        entrenamientos: HISTORIAL,
        pedir: (c) => gemini.analizarSesionEntrenoConGemini(c, { entorno: ENTORNO }),
      })
    ).rejects.toThrow('Gemini devolvió una respuesta incompleta. Inténtalo de nuevo.');
    expect(await AsyncStorage.getItem(claveAnalisisSesion(HOY))).toBeNull();
  });

  test('sin clave no hay petición', async () => {
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(null);
    global.fetch = jest.fn();
    await expect(gemini.analizarSesionEntrenoConGemini(contexto(), { entorno: ENTORNO })).rejects.toThrow();
    expect(global.fetch).not.toHaveBeenCalled();
  });
});

describe('Guardado del análisis por día', () => {
  const delDia = () => HISTORIAL.filter((r) => r.fecha === HOY);

  test('guarda con la clave del día y se relee igual (CA-3)', async () => {
    const pedir = jest.fn(async () => ({ analisis: ANALISIS_OK, modeloUsado: 'modelo' }));
    const entrada = await analizarSesionDelDia({ fecha: HOY, registrosDelDia: delDia(), entrenamientos: HISTORIAL, pedir });
    expect(entrada).toMatchObject({ fecha: HOY, analisis: ANALISIS_OK, firma: 'e2|e3' });
    expect(await leerAnalisisSesion(HOY)).toEqual(entrada);
    expect(claveAnalisisSesion(HOY)).toBe(`${PREFIJO_ANALISIS_SESION}${HOY}`);
  });

  test('dos toques seguidos comparten una sola llamada (CA-4)', async () => {
    let resolver;
    const pedir = jest.fn(() => new Promise((r) => (resolver = r)));
    const a = analizarSesionDelDia({ fecha: HOY, registrosDelDia: delDia(), entrenamientos: HISTORIAL, pedir });
    const b = analizarSesionDelDia({ fecha: HOY, registrosDelDia: delDia(), entrenamientos: HISTORIAL, pedir });
    expect(a).toBe(b);
    resolver({ analisis: ANALISIS_OK, modeloUsado: 'm' });
    await a;
    expect(pedir).toHaveBeenCalledTimes(1);
  });

  test('si se borran los datos durante la llamada no se guarda (Spec 103)', async () => {
    let resolver;
    const pedir = jest.fn(() => new Promise((r) => (resolver = r)));
    const p = analizarSesionDelDia({ fecha: HOY, registrosDelDia: delDia(), entrenamientos: HISTORIAL, pedir });
    avanzarGeneracionDatos();
    resolver({ analisis: ANALISIS_OK, modeloUsado: 'm' });
    await expect(p).resolves.toBeNull();
    expect(await AsyncStorage.getItem(claveAnalisisSesion(HOY))).toBeNull();
  });

  test('como mucho 60 días: se borran los más antiguos', async () => {
    const entrada = (fecha) => ({ fecha, analisis: ANALISIS_OK, creadoEn: 1 });
    const fechas = Array.from({ length: 61 }, (_, i) => {
      const d = new Date(2026, 0, 1 + i);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    });
    for (const f of fechas) await guardarAnalisisSesion(f, entrada(f));
    const claves = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIJO_ANALISIS_SESION));
    expect(claves).toHaveLength(60);
    expect(claves).not.toContain(claveAnalisisSesion(fechas[0]));
  });

  test('reanalizar un día antiguo con 60 guardados no borra lo recién guardado', async () => {
    const entrada = (fecha) => ({ fecha, analisis: ANALISIS_OK, creadoEn: 1 });
    const fechas = Array.from({ length: 60 }, (_, i) => {
      const d = new Date(2026, 2, 1 + i);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    });
    for (const f of fechas) await guardarAnalisisSesion(f, entrada(f));
    await guardarAnalisisSesion('2026-01-15', entrada('2026-01-15'));
    const claves = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIJO_ANALISIS_SESION));
    expect(claves).toHaveLength(60);
    expect(claves).toContain(claveAnalisisSesion('2026-01-15'));
    expect(claves).not.toContain(claveAnalisisSesion(fechas[0]));
  });

  test('un valor dañado se lee como null', async () => {
    await AsyncStorage.setItem(claveAnalisisSesion(HOY), '{"fecha":"2026-11-29","analisis":{"resumen":5}}');
    expect(await leerAnalisisSesion(HOY)).toBeNull();
  });
});

describe('Respaldo', () => {
  test('el análisis por día hace ida y vuelta; la marca de privacidad se sanea', async () => {
    const respaldo = require('../src/services/respaldo');
    const entrada = { fecha: HOY, analisis: ANALISIS_OK, creadoEn: 1, firma: 'e2|e3' };
    await AsyncStorage.setItem(claveAnalisisSesion(HOY), JSON.stringify(entrada));
    expect(respaldo.esClavePermitida(claveAnalisisSesion(HOY))).toBe(true);
    expect(respaldo.esClavePermitida(`${PREFIJO_ANALISIS_SESION}hoy`)).toBe(false);
    const { datos } = await respaldo.construirRespaldo();
    expect(JSON.parse(datos[claveAnalisisSesion(HOY)])).toEqual(entrada);

    await AsyncStorage.clear();
    const validado = respaldo.validarRespaldo({
      app: 'mi-fitness-app',
      version: 1,
      creado: '2026-11-29 10:00',
      plataforma: 'android',
      datos: {
        ...datos,
        [CLAVE_PREFERENCIAS]: JSON.stringify({ sonidos: false, iaAvisoVisto: { entrenos: true, fisico: 'si', otro: true } }),
      },
      fotos: [],
    });
    expect(validado.ok).toBe(true);
    await respaldo.restaurarRespaldo(validado);
    expect(JSON.parse(await AsyncStorage.getItem(claveAnalisisSesion(HOY)))).toEqual(entrada);
    expect(JSON.parse(await AsyncStorage.getItem(CLAVE_PREFERENCIAS))).toEqual({ sonidos: false, iaAvisoVisto: { entrenos: true } });
  });

  test('sanearAvisoIA: lista cerrada, solo booleanos, sin __proto__', () => {
    const hostil = JSON.parse('{"__proto__": {"x": true}, "inicio": true, "estudio": 1, "nutricion": false}');
    expect(sanearAvisoIA(hostil)).toEqual({ inicio: true, nutricion: false });
    expect(sanearAvisoIA('x')).toEqual({});
    expect(sanearAvisoIA([true])).toEqual({});
  });
});

describe('CA-6: nota de privacidad', () => {
  test('sale una vez por apartado, se guarda sin pisar «sonidos» y no vuelve', async () => {
    await AsyncStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ sonidos: false }));
    const [a, b] = await Promise.all([reclamarAvisoPrivacidadIA('entrenos'), reclamarAvisoPrivacidadIA('entrenos')]);
    expect([a, b].filter(Boolean)).toHaveLength(1);
    expect(await reclamarAvisoPrivacidadIA('nutricion')).toBe(true);
    expect(JSON.parse(await AsyncStorage.getItem(CLAVE_PREFERENCIAS))).toEqual({
      sonidos: false,
      iaAvisoVisto: { entrenos: true, nutricion: true },
    });
    // Otra sesión (estado de módulo reiniciado): lo guardado manda.
    require('../src/services/avisoPrivacidadIA').__reiniciarAvisoPrivacidadParaTests();
    expect(await reclamarAvisoPrivacidadIA('entrenos')).toBe(false);
    expect(await reclamarAvisoPrivacidadIA('desconocido')).toBe(false);
  });
});
