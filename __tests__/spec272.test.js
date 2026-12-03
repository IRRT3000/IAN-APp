/**
 * Spec 272: «Mi próxima sesión», el porqué redactado con IA. Contexto, prompt, esquema y validación (puros), la
 * llamada con `fetch` simulado, la caché con llamada única y la tarjeta en pantalla. Claves falsas; nunca hay
 * llamadas reales a Gemini.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as gemini from '../src/services/gemini';
import * as alertas from '../src/utils/alertUtils';
import ModalProgresoEjercicio from '../src/components/entrenamientos/ModalProgresoEjercicio';
import { decidirProgresion, limpiarSesiones, sesionesDeEjercicio } from '../src/utils/progresionSugerida';
import {
  ESQUEMA_PROGRESION_IA,
  LARGO_PORQUE,
  PREFIJO_PROGRESION_IA,
  claveProgresionIA,
  construirContextoProgresion,
  construirPromptProgresion,
  esProgresionIAValida,
  firmaProgresionIA,
  validarProgresionIA,
} from '../src/utils/progresionIA';
import { leerProgresionIA, olvidarProgresionIAEnCurso, redactarProgresion } from '../src/services/progresionIA';
import { avanzarGeneracionDatos } from '../src/utils/generacionDatos';
import { borrarTodosLosDatos } from '../src/services/borrarTodo';
import * as servicioProgresion from '../src/services/progresionIA';
import { esClavePermitida } from '../src/services/respaldo';

// CA-9: el módulo de Gemini se simula para poder hacer que `redactarProgresionConGemini` lance; por defecto llama
// a la función real (que solo usa `fetch` simulado).
jest.mock('../src/services/gemini', () => {
  const real = jest.requireActual('../src/services/gemini');
  return { ...real, redactarProgresionConGemini: jest.fn(real.redactarProgresionConGemini) };
});
const realGemini = jest.requireActual('../src/services/gemini');

const CLAVE = 'clave-de-prueba-1234567890';
const HOY = '2026-11-30';
const ENTORNO = { ahora: () => 0, esperar: async () => {}, aleatorio: () => 0.5 };
const ADULTO = {
  onboardingCompletado: true,
  fechaNacimiento: '1995-05-05',
  nombre: 'Andrés',
  peso: 81.3,
  pesoCorporal: 81.3,
  objetivo: 'Volumen',
  diasEntrenoSemana: 4,
  notas: 'nota privada',
};

let n = 0;
const reg = (fecha, series, extra = {}) => ({
  id: `r${(n += 1)}`,
  ejercicio: 'Press banca',
  fecha,
  grupoMuscular: 'Pecho',
  implemento: 'Barra',
  notas: 'nota de la sesión',
  series: series.length,
  seriesDetalle: series.map(([peso, repeticiones], i) => ({ serie: i + 1, peso, repeticiones })),
  ...extra,
});
const x3 = (peso, reps = 8) => [[peso, reps], [peso, reps], [peso, reps]];
// 4 sesiones con 80 kg × 8 completas: la regla sugiere subir a 82,5 kg (adulto).
const LISTA = [
  reg('2026-11-20', x3(77.5)),
  reg('2026-11-23', x3(80)),
  reg('2026-11-26', x3(80)),
  reg('2026-11-29', x3(80)),
];
const sesionesValidas = (lista) => limpiarSesiones(sesionesDeEjercicio(lista, 'Press banca')).validas;
const decisionDe = (lista, menor = false) => decidirProgresion({ entrenamientos: lista, nombre: 'Press banca', menor });
const contextoDe = (lista = LISTA, perfil = ADULTO, menor = false) =>
  construirContextoProgresion({ nombre: 'Press banca', decision: decisionDe(lista, menor), sesiones: sesionesValidas(lista), perfil });
const CLAVE_CACHE = `${PREFIJO_PROGRESION_IA}press banca:2026-11-29`;
const PORQUE = 'Completaste 3 series de 8 con 80 kg en tus 2 últimas sesiones, así que toca 82,5 kg.';

const vaciar = async () => {
  await act(async () => {});
  await act(async () => {});
  await act(async () => {});
};
const montar = (lista = LISTA) =>
  render(
    <ModalProgresoEjercicio
      visible
      nombreEjercicio="Press banca"
      entrenamientos={lista}
      onCerrar={jest.fn()}
      hoy={HOY}
      perfil={ADULTO}
    />
  );
const respuestaFetch = (obj) =>
  jest.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] } }] }),
  }));

const espias = [];
const espiar = (obj, metodo) => {
  const e = jest.spyOn(obj, metodo);
  espias.push(e);
  return e;
};
let espiaAlerta;
beforeEach(async () => {
  await AsyncStorage.clear();
  olvidarProgresionIAEnCurso();
  gemini.redactarProgresionConGemini.mockReset();
  gemini.redactarProgresionConGemini.mockImplementation((c, o) => realGemini.redactarProgresionConGemini(c, o));
  espiaAlerta = espiar(alertas, 'mostrarAlerta').mockImplementation(() => {});
  global.fetch = jest.fn();
});
afterEach(() => {
  while (espias.length) espias.pop().mockRestore();
  delete global.fetch;
});
const conClave = () => espiar(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(CLAVE);

describe('CA-1: contexto', () => {
  test('solo los campos permitidos, 3 últimas sesiones y como mucho 10 series', () => {
    const larga = [...LISTA.slice(0, 3), reg('2026-11-29', Array.from({ length: 12 }, () => [80, 8]))];
    const c = construirContextoProgresion({
      nombre: 'Press banca',
      decision: decisionDe(larga),
      sesiones: sesionesValidas(larga),
      perfil: ADULTO,
    });
    expect(Object.keys(c).sort()).toEqual(['diasEntrenoSemana', 'ejercicio', 'modo', 'objetivo', 'porque', 'series', 'sesiones', 'tipo']);
    expect(c.ejercicio).toBe('Press banca');
    expect(c.objetivo).toBe('Ganar músculo');
    expect(c.diasEntrenoSemana).toBe(4);
    expect(c.sesiones.map((s) => s.fecha)).toEqual(['2026-11-23', '2026-11-26', '2026-11-29']);
    expect(c.sesiones[2].series).toHaveLength(10);
    c.sesiones.forEach((s) => expect(Object.keys(s).sort()).toEqual(['fecha', 'series']));
    const texto = JSON.stringify(c);
    ['Andrés', '1995', '81.3', 'nota', '1RM', CLAVE, 'edad'].forEach((p) => expect(texto).not.toContain(p));
  });

  test('sin objetivo ni días válidos, null; con pocos datos, null', () => {
    const c = contextoDe(LISTA, { onboardingCompletado: true, fechaNacimiento: '1995-05-05', diasEntrenoSemana: 9 });
    expect(c.objetivo).toBeNull();
    expect(c.diasEntrenoSemana).toBeNull();
    expect(contextoDe(LISTA.slice(0, 2))).toBeNull();
    expect(decisionDe(LISTA.slice(0, 2)).tipo).toBe('pocosDatos');
  });
});

describe('CA-2 y CA-3: prompt y esquema', () => {
  test('el prompt pide explicar sin cambiar la sugerencia, con las reglas y las cifras', () => {
    const c = contextoDe();
    expect(c.tipo).toBe('subirPeso');
    const p = construirPromptProgresion(c);
    expect(p).toContain('sugerencia');
    expect(p).not.toMatch(/\bplan\b/i);
    expect(p).toContain('No cambies la sugerencia');
    ['dolor', 'lesiones', 'salud', 'medicamentos', 'suplementos', '1RM'].forEach((w) => expect(p).toContain(w));
    expect(p).toContain('82,5 kg × 8');
    expect(p).toContain('80 kg × 8');
    expect(p).toContain('el domingo 29 de noviembre');
    expect(p).not.toContain('2026-11-29');
    expect(p).toContain('Escribe los números con cifras');
    expect(p).toContain('con todas sus tildes');
    expect(p).toContain('JSON');
    expect(p).not.toContain('no hables de subir peso');
    const repetir = { ...c, tipo: 'repetir', series: [{ peso: 80, repeticiones: 8 }] };
    expect(construirPromptProgresion(repetir)).toContain('no hables de subir peso');
  });

  test('esquema en formato Gemini', () => {
    expect(ESQUEMA_PROGRESION_IA).toEqual({
      type: 'OBJECT',
      properties: { porque: { type: 'STRING' } },
      required: ['porque'],
      propertyOrdering: ['porque'],
    });
    expect(Object.isFrozen(ESQUEMA_PROGRESION_IA)).toBe(true);
  });
});

describe('CA-4: validación', () => {
  const c = contextoDe();
  test('acepta una frase con pesos del contexto y normaliza «kg»', () => {
    expect(validarProgresionIA({ porque: PORQUE }, c)).toEqual({ porque: PORQUE });
    expect(validarProgresionIA({ porque: 'Con 82.5kg y 80 kilos vas bien.' }, c)).toEqual({
      porque: 'Con 82.5 kg y 80 kg vas bien.',
    });
    expect(validarProgresionIA({ porque: 'Lo hiciste el 2026-11-29 con 80 kg.' }, c).porque).not.toContain('2026-11-29');
  });

  test.each([
    'Sin dolor, 80 kg está bien.',
    'Cuida la Lesión del hombro.',
    'Tu 1RM sube.',
    'Habla con tu médico.',
    'Toma Suplementos.',
    'Con 90 kg lo harás.',
    'Subes 2,5 kg.',
    'Con 175 lb vas bien.',
  ])('rechaza «%s»', (porque) => {
    expect(validarProgresionIA({ porque }, c)).toBeNull();
  });

  test('sin campo o vacío, null; recorta a 160', () => {
    expect(validarProgresionIA({}, c)).toBeNull();
    expect(validarProgresionIA({ porque: '   ' }, c)).toBeNull();
    expect(validarProgresionIA(null, c)).toBeNull();
    const largo = `${'Vas muy bien con 80 kg. '.repeat(12)}`;
    expect(validarProgresionIA({ porque: largo }, c).porque.length).toBeLessThanOrEqual(LARGO_PORQUE);
  });

  test('si la decisión no es subir peso, rechaza «sube»/«subir» junto a «kg»', () => {
    const r = { ...c, tipo: 'repetir', series: [{ peso: 80, repeticiones: 8 }] };
    expect(validarProgresionIA({ porque: 'Antes de subir a 80 kg, repite.' }, r)).toBeNull();
    expect(validarProgresionIA({ porque: 'Repite 80 kg × 8. Luego ya se verá si sube.' }, r)).not.toBeNull();
    expect(validarProgresionIA({ porque: 'Antes de subir a 80 kg, repite.' }, c)).not.toBeNull();
  });
});

describe('CA-5: llamada a Gemini', () => {
  test('envía el esquema y nivel low; un fallo de seguridad da el mensaje de resumen', async () => {
    conClave();
    global.fetch = respuestaFetch({ porque: PORQUE });
    const r = await realGemini.redactarProgresionConGemini(contextoDe(), { entorno: ENTORNO });
    expect(r.progresion).toEqual({ porque: PORQUE });
    const cuerpo = JSON.stringify(JSON.parse(global.fetch.mock.calls[0][1].body));
    expect(cuerpo).toContain('response_schema');
    expect(cuerpo).toContain('porque');
    expect(global.fetch.mock.calls[0][0]).not.toContain(CLAVE);
    expect(realGemini.NIVEL_RAZONAMIENTO.progresion).toBe('low');
    expect(realGemini.mensajeParaUsuario([{ clase: 'SEGURIDAD' }], 'progresion')).toBe('Gemini no pudo procesar este resumen.');
  });

  test('lanza si la respuesta no valida', async () => {
    conClave();
    global.fetch = respuestaFetch({ porque: 'Te duele: dolor.' });
    await expect(realGemini.redactarProgresionConGemini(contextoDe(), { entorno: ENTORNO })).rejects.toThrow();
  });
});

describe('CA-6 y CA-7: caché y llamada única', () => {
  const datos = () => ({ nombre: 'Press banca', decision: decisionDe(LISTA), sesiones: sesionesValidas(LISTA), perfil: ADULTO });
  test('guarda, se relee sin llamar y dos toques seguidos hacen una llamada', async () => {
    const pedir = jest.fn(async () => ({ progresion: { porque: PORQUE } }));
    const [a, b] = await Promise.all([redactarProgresion({ ...datos(), pedir }), redactarProgresion({ ...datos(), pedir })]);
    expect(pedir).toHaveBeenCalledTimes(1);
    expect(a).toBe(b);
    const firma = firmaProgresionIA(contextoDe());
    expect(claveProgresionIA('Press banca', '2026-11-29')).toBe(CLAVE_CACHE);
    expect(await leerProgresionIA('Press banca', '2026-11-29', firma)).toEqual(a);
    expect(await leerProgresionIA('Press banca', '2026-11-29', 'otra')).toBeNull();
    expect(pedir).toHaveBeenCalledTimes(1);
  });

  test('la firma cambia con la decisión o con una sesión anterior editada', () => {
    const base = firmaProgresionIA(contextoDe());
    const editada = [LISTA[0], reg('2026-11-23', x3(80, 7)), LISTA[2], LISTA[3]];
    expect(firmaProgresionIA(contextoDe(editada))).not.toBe(base);
    expect(firmaProgresionIA({ ...contextoDe(), tipo: 'repetir' })).not.toBe(base);
    expect(firmaProgresionIA(contextoDe(LISTA, { objetivo: 'Definición', ...ADULTO }))).toBe(base);
  });

  test('datos dañados dan null y nunca lanza; poda a 30', async () => {
    await AsyncStorage.setItem(CLAVE_CACHE, '{roto');
    expect(await leerProgresionIA('Press banca', '2026-11-29', 'x')).toBeNull();
    await AsyncStorage.setItem(CLAVE_CACHE, JSON.stringify({ porque: '', firma: 'x', creadoEn: 1 }));
    expect(await leerProgresionIA('Press banca', '2026-11-29', 'x')).toBeNull();
    for (let i = 0; i < 31; i += 1) {
      await AsyncStorage.setItem(`${PREFIJO_PROGRESION_IA}viejo ${i}:2026-01-01`, JSON.stringify({ porque: 'a', firma: 'x', creadoEn: i + 1 }));
    }
    await redactarProgresion({ ...datos(), pedir: async () => ({ progresion: { porque: PORQUE } }) });
    const claves = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIJO_PROGRESION_IA));
    expect(claves).toHaveLength(30);
    expect(claves).toContain(CLAVE_CACHE);
    expect(claves).not.toContain(`${PREFIJO_PROGRESION_IA}viejo 0:2026-01-01`);
    expect(esProgresionIAValida({ porque: 'a', firma: 'x', creadoEn: 1 })).toBe(true);
  });

  test('una respuesta incompleta lanza y no guarda', async () => {
    await expect(redactarProgresion({ ...datos(), pedir: async () => ({ progresion: {} }) })).rejects.toThrow();
    expect(await AsyncStorage.getItem(CLAVE_CACHE)).toBeNull();
  });
});

describe('CA-8, CA-9 y CA-11: la tarjeta', () => {
  test('sin frase guardada: porqué fijo y botón; abrir no llama a Gemini', async () => {
    conClave();
    await montar();
    await vaciar();
    expect(screen.getByText('Completaste todas las series en tus 2 últimas sesiones.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Explicar con IA mi próxima sesión' })).toBeTruthy();
    expect(gemini.redactarProgresionConGemini).not.toHaveBeenCalled();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('al tocar: una llamada, se ve la frase con la marca y sin botón; reabrir no llama', async () => {
    conClave();
    gemini.redactarProgresionConGemini.mockResolvedValue({ progresion: { porque: PORQUE }, modeloUsado: 'm' });
    const vista = await montar();
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Explicar con IA mi próxima sesión' }));
    await vaciar();
    expect(gemini.redactarProgresionConGemini).toHaveBeenCalledTimes(1);
    expect(screen.getByText(PORQUE)).toBeTruthy();
    expect(screen.getByText('Redactado con IA')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Explicar con IA mi próxima sesión' })).toBeNull();
    // CA-11: el título y el pie no cambian.
    expect(screen.getByText('Próxima vez: 82,5 kg × 8, 8, 8')).toBeTruthy();
    expect(screen.getByText('Si sientes dolor, para y consulta a un profesional.')).toBeTruthy();
    expect(screen.queryByText('Completaste todas las series en tus 2 últimas sesiones.')).toBeNull();
    await vista.unmount();
    await montar();
    await vaciar();
    expect(screen.getByText(PORQUE)).toBeTruthy();
    expect(gemini.redactarProgresionConGemini).toHaveBeenCalledTimes(1);
  });

  test('CA-9: si falla, porqué fijo, línea de aviso, sin alerta ni guardado, y el botón vuelve', async () => {
    conClave();
    gemini.redactarProgresionConGemini.mockRejectedValue(new Error('No hay conexión a internet.'));
    await montar();
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Explicar con IA mi próxima sesión' }));
    await vaciar();
    expect(screen.getByText('No se pudo redactar con IA. Te dejo la explicación de la app.')).toBeTruthy();
    expect(screen.getByText('Completaste todas las series en tus 2 últimas sesiones.')).toBeTruthy();
    expect(espiaAlerta).not.toHaveBeenCalled();
    expect((await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIJO_PROGRESION_IA))).toEqual([]);
    expect(screen.getByRole('button', { name: 'Explicar con IA mi próxima sesión' })).toBeTruthy();
  });

  test('con pocos datos no hay botón', async () => {
    conClave();
    await montar(LISTA.slice(0, 2));
    await vaciar();
    expect(screen.queryByRole('button', { name: 'Explicar con IA mi próxima sesión' })).toBeNull();
  });
});

describe('CA-10: borrar todo y respaldo', () => {
  test('una respuesta que llega tras borrar no se guarda ni se devuelve', async () => {
    let soltar;
    const pedir = () =>
      new Promise((r) => {
        soltar = () => r({ progresion: { porque: PORQUE } });
      });
    const promesa = redactarProgresion({ nombre: 'Press banca', decision: decisionDe(LISTA), sesiones: sesionesValidas(LISTA), perfil: ADULTO, pedir });
    avanzarGeneracionDatos();
    soltar();
    expect(await promesa).toBeNull();
    expect(await AsyncStorage.getItem(CLAVE_CACHE)).toBeNull();
  });

  test('«Borrar todo» olvida las llamadas en curso y la clave no entra en el respaldo', async () => {
    const espia = espiar(servicioProgresion, 'olvidarProgresionIAEnCurso');
    await borrarTodosLosDatos();
    expect(espia).toHaveBeenCalled();
    expect(esClavePermitida('@fitness_tracker_progresion_ia_v1:press banca:2026-12-07')).toBe(false);
  });
});
