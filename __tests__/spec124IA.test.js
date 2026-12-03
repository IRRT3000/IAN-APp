/**
 * Spec 124 (CA-5): «Explicar mi progreso» con clave y Gemini simulados, caché por ejercicio, métrica y fecha del
 * último punto, botón apagado sin clave, respuesta inválida sin guardar, y el respaldo (sufijo estricto, tope de
 * 30 y poda por `creadoEn` al guardar y al restaurar). Claves falsas; `fetch` solo lo llama el motor real.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as gemini from '../src/services/gemini';
import * as alertas from '../src/utils/alertUtils';
import ModalProgresoEjercicio from '../src/components/entrenamientos/ModalProgresoEjercicio';
import {
  ESQUEMA_EXPLICACION_PROGRESO,
  PREFIJO_EXPLICACION_PROGRESO,
  claveExplicacionProgreso,
  construirContextoProgreso,
  construirPromptExplicacionProgreso,
  esExplicacionProgresoValida,
  firmaPuntos,
  nombreParaClave,
  validarExplicacionProgreso,
} from '../src/utils/explicacionProgreso';
import {
  explicarProgreso,
  leerExplicacionProgreso,
  olvidarExplicacionProgresoEnCurso,
} from '../src/services/explicacionProgreso';
import { avanzarGeneracionDatos } from '../src/utils/generacionDatos';

const CLAVE = 'clave-de-prueba-1234567890';
const HOY = '2026-11-30';
const ENTORNO = { ahora: () => 0, esperar: async () => {}, aleatorio: () => 0.5 };
const EXPLICACION = { resumen: 'Tu 1RM subió de 93,5 a 99 kilos en un mes.', consejo: 'Prueba a subir 2,5 kg la próxima sesión.' };

const reg = (id, fecha, peso, reps) => ({
  id,
  ejercicio: 'Press banca',
  fecha,
  implemento: 'Barra',
  series: 1,
  seriesDetalle: [{ serie: 1, peso, repeticiones: reps }],
});
const LISTA = [reg('1', '2026-11-01', 80, 5), reg('2', '2026-11-05', 82.5, 5), reg('3', '2026-11-12', 90, 3)];
const CLAVE_ESPERADA = `${PREFIJO_EXPLICACION_PROGRESO}press banca:mejor1RM:2026-11-12`;

const vaciar = async () => {
  await act(async () => {});
  await act(async () => {});
  await act(async () => {});
};
const montar = () =>
  render(<ModalProgresoEjercicio visible nombreEjercicio="Press banca" entrenamientos={LISTA} onCerrar={jest.fn()} hoy={HOY} />);

const espias = [];
const espiar = (obj, metodo) => {
  const e = jest.spyOn(obj, metodo);
  espias.push(e);
  return e;
};
let espiaAlerta;
beforeEach(async () => {
  await AsyncStorage.clear();
  olvidarExplicacionProgresoEnCurso();
  espiaAlerta = espiar(alertas, 'mostrarAlerta').mockImplementation(() => {});
  global.fetch = jest.fn();
});
afterEach(() => {
  while (espias.length) espias.pop().mockRestore();
  delete global.fetch;
});
const conClave = () => espiar(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(CLAVE);

describe('CA-5 en pantalla', () => {
  test('con clave: muestra resumen y consejo, lo guarda y al reabrir no vuelve a llamar', async () => {
    conClave();
    const espia = espiar(gemini, 'explicarProgresoConGemini').mockResolvedValue({ explicacion: EXPLICACION, modeloUsado: 'm' });
    const vista = await montar();
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Explicar mi progreso con IA' }));
    await vaciar();
    expect(screen.getByText(EXPLICACION.resumen)).toBeTruthy();
    expect(screen.getByText(EXPLICACION.consejo)).toBeTruthy();
    expect(espia).toHaveBeenCalledTimes(1);
    expect(espia.mock.calls[0][0]).toEqual({
      ejercicio: 'Press banca',
      metrica: 'mejor1RM',
      puntos: [
        { fecha: '2026-11-01', valor: 93.5 },
        { fecha: '2026-11-05', valor: 96.5 },
        { fecha: '2026-11-12', valor: 99 },
      ],
      agrupado: null,
      // Spec 268 (CA-7): también las series de la última sesión.
      ultimaSesion: { fecha: '2026-11-12', series: [{ peso: 90, repeticiones: 3 }] },
    });
    const guardado = JSON.parse(await AsyncStorage.getItem(CLAVE_ESPERADA));
    expect(guardado).toEqual(expect.objectContaining({ ...EXPLICACION, rango: 'ultimas', firma: firmaPuntos(espia.mock.calls[0][0].puntos) }));
    expect(typeof guardado.creadoEn).toBe('number');
    await vista.unmount();

    await montar();
    await vaciar();
    expect(screen.getByText(EXPLICACION.resumen)).toBeTruthy();
    expect(espia).toHaveBeenCalledTimes(1);
  });

  test('sin clave: el botón está apagado y hay 0 llamadas', async () => {
    const espia = espiar(gemini, 'explicarProgresoConGemini');
    await montar();
    await vaciar();
    const boton = screen.getByRole('button', { name: 'Explicar mi progreso con IA. No disponible: activa la IA gratis en Configuración.' });
    await fireEvent.press(boton);
    await vaciar();
    expect(espia).not.toHaveBeenCalled();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test('una respuesta fuera del esquema muestra el error y no guarda nada', async () => {
    conClave();
    global.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({ resumen: 5 }) }] } }] }),
    }));
    const original = gemini.explicarProgresoConGemini;
    espiar(gemini, 'explicarProgresoConGemini').mockImplementation((c) => original(c, { entorno: ENTORNO }));
    await montar();
    await vaciar();
    await fireEvent.press(screen.getByRole('button', { name: 'Explicar mi progreso con IA' }));
    for (let i = 0; i < 10 && espiaAlerta.mock.calls.length === 0; i += 1) await vaciar();
    expect(espiaAlerta).toHaveBeenCalledWith(
      'No se pudo explicar tu progreso',
      'Gemini devolvió una respuesta incompleta. Inténtalo de nuevo.',
      expect.any(Array)
    );
    expect(global.fetch).toHaveBeenCalled();
    expect(global.fetch.mock.calls[0][0]).not.toContain(CLAVE);
    // La petición lleva el esquema JSON (Spec 079: `response_schema`).
    const cuerpo = JSON.stringify(JSON.parse(global.fetch.mock.calls[0][1].body));
    expect(cuerpo).toContain('response_schema');
    expect(cuerpo).not.toContain('maxLength');
    expect(await AsyncStorage.getItem(CLAVE_ESPERADA)).toBeNull();
    expect(screen.queryByTestId('explicacion-progreso')).toBeNull();
  });
});

describe('Lógica pura', () => {
  test('clave, nombre sin «:» y validadores', () => {
    expect(nombreParaClave('Press: banca  inclinado')).toBe('press banca inclinado');
    expect(nombreParaClave('x'.repeat(120))).toHaveLength(80);
    expect(claveExplicacionProgreso('Press banca', 'mejor1RM', '2026-11-12')).toBe(CLAVE_ESPERADA);
    expect(claveExplicacionProgreso('Press banca', 'otra', '2026-11-12')).toBeNull();
    expect(claveExplicacionProgreso('', 'mejor1RM', '2026-11-12')).toBeNull();
    expect(esExplicacionProgresoValida({ resumen: 'a', consejo: 'b', creadoEn: 1 })).toBe(true);
    expect(esExplicacionProgresoValida({ resumen: 'a'.repeat(241), consejo: 'b', creadoEn: 1 })).toBe(false);
    expect(esExplicacionProgresoValida({ resumen: 'a', consejo: 'b'.repeat(161), creadoEn: 1 })).toBe(false);
    expect(esExplicacionProgresoValida({ resumen: 'a', consejo: 'b' })).toBe(false);
    expect(validarExplicacionProgreso({ resumen: '  ', consejo: 'b' })).toBeNull();
    expect(validarExplicacionProgreso({ resumen: 'r'.repeat(300), consejo: 'c' }).resumen).toHaveLength(240);
    // M7: sin `maxLength` en el esquema; el validador recorta a 240/160.
    expect(ESQUEMA_EXPLICACION_PROGRESO.properties.resumen.maxLength).toBeUndefined();
    expect(validarExplicacionProgreso({ resumen: 'r', consejo: 'c'.repeat(200) }).consejo).toHaveLength(160);
    // M2: `firma` y `rango` opcionales.
    expect(esExplicacionProgresoValida({ resumen: 'a', consejo: 'b', creadoEn: 1, firma: 'abc1', rango: '3m' })).toBe(true);
    expect(esExplicacionProgresoValida({ resumen: 'a', consejo: 'b', creadoEn: 1, rango: 'semana' })).toBe(false);
    expect(esExplicacionProgresoValida({ resumen: 'a', consejo: 'b', creadoEn: 1, firma: 5 })).toBe(false);
  });

  test('el contexto lleva como mucho 60 puntos y el prompt pide no inventar', () => {
    const puntos = Array.from({ length: 80 }, (_, i) => ({ fecha: `2026-${String(1 + Math.floor(i / 28)).padStart(2, '0')}-${String(1 + (i % 28)).padStart(2, '0')}`, valor: 50 + i }));
    const c = construirContextoProgreso({ nombre: 'Press banca', metrica: 'pesoMaximo', puntos });
    expect(c.puntos).toHaveLength(60);
    const prompt = construirPromptExplicacionProgreso(c);
    expect(prompt).toContain('Explica en español sencillo la evolución de peso máximo en el ejercicio "Press banca"');
    expect(prompt).toContain('No inventes datos. Si hay estancamiento de 3 o más sesiones, sugiere un cambio concreto y prudente.');
    expect(prompt).not.toContain(CLAVE);
  });

  test('datos borrados durante la llamada: no se guarda nada', async () => {
    const pedir = jest.fn(async () => {
      avanzarGeneracionDatos();
      return { explicacion: EXPLICACION };
    });
    const r = await explicarProgreso({ nombre: 'Press banca', metrica: 'mejor1RM', puntos: [{ fecha: '2026-11-12', valor: 99 }], pedir });
    expect(r).toBeNull();
    expect(await AsyncStorage.getItem(CLAVE_ESPERADA)).toBeNull();
  });

  test('al guardar se podan las más antiguas por `creadoEn` (quedan 30)', async () => {
    for (let i = 0; i < 30; i += 1) {
      await AsyncStorage.setItem(
        `${PREFIJO_EXPLICACION_PROGRESO}ejercicio ${i}:volumen:2026-01-01`,
        JSON.stringify({ resumen: 'r', consejo: 'c', creadoEn: 1000 + i })
      );
    }
    const pedir = jest.fn(async () => ({ explicacion: EXPLICACION }));
    const r = await explicarProgreso({ nombre: 'Press banca', metrica: 'mejor1RM', puntos: [{ fecha: '2026-11-12', valor: 99 }], pedir });
    expect(r).toEqual(expect.objectContaining(EXPLICACION));
    const claves = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIJO_EXPLICACION_PROGRESO));
    expect(claves).toHaveLength(30);
    expect(claves).toContain(CLAVE_ESPERADA);
    expect(claves).not.toContain(`${PREFIJO_EXPLICACION_PROGRESO}ejercicio 0:volumen:2026-01-01`);
    expect(await leerExplicacionProgreso('Press banca', 'mejor1RM', '2026-11-12')).toEqual(expect.objectContaining(EXPLICACION));
  });
});

describe('M2: firma y rango', () => {
  test('otras sesiones con la misma última fecha, u otro rango, no reutilizan la explicación', async () => {
    const pedir = jest.fn(async () => ({ explicacion: EXPLICACION }));
    const puntos = [{ fecha: '2026-11-05', valor: 96.5 }, { fecha: '2026-11-12', valor: 99 }];
    await explicarProgreso({ nombre: 'Press banca', metrica: 'mejor1RM', puntos, rango: 'ultimas', pedir });
    const firma = firmaPuntos(puntos);
    expect(await leerExplicacionProgreso('Press banca', 'mejor1RM', '2026-11-12', { firma, rango: 'ultimas' })).toEqual(
      expect.objectContaining(EXPLICACION)
    );
    const otra = firmaPuntos([{ fecha: '2026-11-06', valor: 96.5 }, { fecha: '2026-11-12', valor: 99 }]);
    expect(otra).not.toBe(firma);
    expect(await leerExplicacionProgreso('Press banca', 'mejor1RM', '2026-11-12', { firma: otra, rango: 'ultimas' })).toBeNull();
    expect(await leerExplicacionProgreso('Press banca', 'mejor1RM', '2026-11-12', { firma, rango: 'todo' })).toBeNull();
  });
});

describe('Respaldo (B3)', () => {
  const envolver = (datos) => ({ app: 'mi-fitness-app', version: 1, creado: '2026-11-29 10:00', plataforma: 'android', datos, fotos: [] });
  const entrada = (creadoEn) => JSON.stringify({ resumen: 'r', consejo: 'c', creadoEn });

  test('las claves viajan con sufijo estricto: exportar, validar y restaurar', async () => {
    const respaldo = require('../src/services/respaldo');
    expect(respaldo.esClavePermitida(CLAVE_ESPERADA)).toBe(true);
    expect(respaldo.esClavePermitida(`${PREFIJO_EXPLICACION_PROGRESO}press banca:otra:2026-11-12`)).toBe(false);
    expect(respaldo.esClavePermitida(`${PREFIJO_EXPLICACION_PROGRESO}press:banca:mejor1RM:2026-11-12`)).toBe(false);
    expect(respaldo.esClavePermitida(`${PREFIJO_EXPLICACION_PROGRESO}press banca:mejor1RM:hoy`)).toBe(false);
    await AsyncStorage.setItem(CLAVE_ESPERADA, entrada(5));
    const { datos } = await respaldo.construirRespaldo();
    expect(datos[CLAVE_ESPERADA]).toBe(entrada(5));
    await AsyncStorage.clear();
    const validado = respaldo.validarRespaldo(envolver({ ...datos, [`${PREFIJO_EXPLICACION_PROGRESO}remo:volumen:2026-11-01`]: JSON.stringify({ resumen: 5 }) }));
    expect(validado.ok).toBe(true);
    // Una entrada con forma mala se descarta sin dañar el resto.
    expect(Object.keys(validado.datos).filter((k) => k.startsWith(PREFIJO_EXPLICACION_PROGRESO))).toEqual([CLAVE_ESPERADA]);
    await respaldo.restaurarRespaldo(validado);
    expect(await AsyncStorage.getItem(CLAVE_ESPERADA)).toBe(entrada(5));
  });

  test('restaurar 35 entradas deja las 30 con `creadoEn` más reciente', async () => {
    const respaldo = require('../src/services/respaldo');
    const datos = {};
    // Las claves van en orden inverso al de `creadoEn`, para que la poda no pueda acertar por el nombre.
    for (let i = 0; i < 35; i += 1) {
      datos[`${PREFIJO_EXPLICACION_PROGRESO}ejercicio ${String(i).padStart(2, '0')}:pesoMaximo:2026-11-01`] = entrada(10000 - i);
    }
    const validado = respaldo.validarRespaldo(envolver(datos));
    expect(validado.ok).toBe(true);
    // M6: la validación ya deja solo las 30 más recientes por `creadoEn`.
    const validadas = Object.keys(validado.datos).filter((k) => k.startsWith(PREFIJO_EXPLICACION_PROGRESO)).sort();
    expect(validadas).toHaveLength(30);
    expect(validadas[29]).toContain('ejercicio 29:');
    await respaldo.restaurarRespaldo(validado);
    const claves = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIJO_EXPLICACION_PROGRESO)).sort();
    expect(claves).toHaveLength(30);
    expect(claves[0]).toContain('ejercicio 00:');
    expect(claves[29]).toContain('ejercicio 29:');
  });
});
