/**
 * Spec 263: el consejo del día no se queda viejo, no gasta sin verse y funciona sin red.
 * CA-1 (firma de hitos), CA-2 (renovación, hasta 3 por franja desde la Spec 313), CA-3 (el viejo no se ve), CA-5 (tema), CA-6 (ánimo en palabras),
 * CA-7 (meta semanal), CA-8 (descanso sin «Empezar ejercicio»), CA-9 (sin red, un solo modelo),
 * CA-10 (tarjeta sin conexión) y CA-11 (primer entreno). CA-4 está en `consejoInicio.test.js`.
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { render, renderHook, screen, waitFor } from '@testing-library/react-native';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as gemini from '../src/services/gemini';
import * as servicio from '../src/services/consejoDiario';
import {
  STORAGE_KEY_CONSEJO_DIARIO,
  __reiniciarConsejoParaTests,
  obtenerConsejoDelDia,
} from '../src/services/consejoDiario';
import { construirContextoConsejo, construirPromptConsejo } from '../src/utils/consejoDiario';
import { useEstadoConsejoDelDia } from '../src/utils/useConsejoDelDia';
import { siguienteAccion } from '../src/utils/siguienteAccion';
import TarjetaConsejoDelDia from '../src/components/inicio/TarjetaConsejoDelDia';

const CLAVE = 'CLAVE_DE_PRUEBA_1234567890abcdef';
const HOY = '2026-11-28';
const CONSEJO = { titulo: 'Agua antes de entrenar', consejo: 'Los días que entrenas bebes menos.', area: 'agua', accion: 'agua' };
const ENTORNO = { ahora: () => 0, esperar: async () => {}, aleatorio: () => 0.5 };

const contexto = (extra = {}) =>
  construirContextoConsejo({
    fechaHoy: HOY,
    resumenAnual: { '2026-11-27': { hasWorkout: true, comidasCount: 2, calorias: 1800, aguaMl: 2000 } },
    hoy: { ejercicios: 0, kcal: 600, aguaMl: 0, minutosEstudio: 0 },
    metas: { kcal: 2400, agua: 2000, diasSemana: 4 },
    hora: 10,
    comidasHoy: 1,
    ...extra,
  });

beforeEach(async () => {
  await AsyncStorage.clear();
  __reiniciarConsejoParaTests();
  gemini.__reiniciarEstadoGeminiParaTests();
});
afterEach(() => {
  jest.restoreAllMocks();
  delete global.fetch;
});

describe('CA-1: firma de hitos', () => {
  const firma = (extra) => contexto(extra).firmaHitos;
  const base = firma();

  test('las kcal y la hora no la cambian', () => {
    expect(firma({ hoy: { ejercicios: 0, kcal: 1800, aguaMl: 0, minutosEstudio: 0 } })).toBe(base);
    expect(firma({ hora: 21 })).toBe(base);
  });

  test('los hitos del día sí la cambian', () => {
    const cambios = [
      firma({ hoy: { ejercicios: 1, kcal: 600 } }),
      firma({ comidasHoy: 0 }),
      firma({ hoy: { kcal: 600, aguaMl: 500 } }),
      firma({ hoy: { kcal: 600, minutosEstudio: 10 } }),
      firma({ checkinHoy: { animo: 3 } }),
      firma({ checkinHoy: { suenoHoras: 7 } }),
    ];
    cambios.forEach((f) => expect(f).not.toBe(base));
    // De algo de agua a la meta cumplida.
    expect(firma({ hoy: { aguaMl: 2000 } })).not.toBe(firma({ hoy: { aguaMl: 500 } }));
  });
});

describe('CA-2: renovación hasta 3 veces por franja (Spec 313)', () => {
  const conClave = () => jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(CLAVE);

  test('la primera petición y tres renovaciones llaman 1 vez cada una; un quinto cambio, ninguna', async () => {
    conClave();
    const pedir = jest.fn(async () => ({ consejo: CONSEJO }));
    const a = contexto();
    const cambios = [
      contexto({ hoy: { ejercicios: 1, kcal: 600 } }),
      contexto({ hoy: { ejercicios: 1, kcal: 600, minutosEstudio: 10 } }),
      contexto({ hoy: { ejercicios: 1, kcal: 600, minutosEstudio: 10, aguaMl: 500 } }),
    ];
    const e = contexto({ hoy: { ejercicios: 1, kcal: 600, minutosEstudio: 10, aguaMl: 500 }, checkinHoy: { animo: 3 } });
    await expect(obtenerConsejoDelDia({ fechaHoy: HOY, franja: 'manana', contexto: a, pedir })).resolves.toEqual(CONSEJO);
    await expect(obtenerConsejoDelDia({ fechaHoy: HOY, franja: 'manana', contexto: a, pedir })).resolves.toEqual(CONSEJO);
    expect(pedir).toHaveBeenCalledTimes(1);
    for (const [i, c] of cambios.entries()) {
      await expect(obtenerConsejoDelDia({ fechaHoy: HOY, franja: 'manana', contexto: c, pedir })).resolves.toEqual(CONSEJO);
      expect(pedir).toHaveBeenCalledTimes(i + 2);
      expect(JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_CONSEJO_DIARIO))).toMatchObject({
        firma: c.firmaHitos,
        renovaciones: i + 1,
      });
    }
    // Spec 281 (CA-1): agotadas las renovaciones, se queda el consejo guardado.
    expect(e.firmaHitos).not.toBe(cambios[2].firmaHitos);
    await expect(obtenerConsejoDelDia({ fechaHoy: HOY, franja: 'manana', contexto: e, pedir })).resolves.toEqual(CONSEJO);
    expect(pedir).toHaveBeenCalledTimes(4);
  });

  test('una caché de la Spec 254 sin firma cuenta como firma distinta', async () => {
    conClave();
    await AsyncStorage.setItem(STORAGE_KEY_CONSEJO_DIARIO, JSON.stringify({ fecha: HOY, franja: 'manana', consejo: CONSEJO }));
    const pedir = jest.fn(async () => ({ consejo: { ...CONSEJO, titulo: 'Nuevo' } }));
    await expect(
      obtenerConsejoDelDia({ fechaHoy: HOY, franja: 'manana', contexto: contexto(), pedir })
    ).resolves.toMatchObject({ titulo: 'Nuevo' });
    expect(pedir).toHaveBeenCalledTimes(1);
  });
});

describe('CA-3: con otros hitos el consejo viejo no se ve', () => {
  test('otra firma da consejo null y cargando, y vuelve a pedir', async () => {
    let resolverSegunda;
    const espia = jest
      .spyOn(servicio, 'obtenerConsejoDelDia')
      .mockResolvedValueOnce(CONSEJO)
      .mockImplementationOnce(() => new Promise((r) => (resolverSegunda = r)));
    const props = { habilitado: true, fechaHoy: HOY, franja: 'manana', contexto: contexto() };
    const { result, rerender } = await renderHook((p) => useEstadoConsejoDelDia(p), { initialProps: props });
    await waitFor(() => expect(result.current.consejo).toEqual(CONSEJO));
    await rerender({ ...props, contexto: contexto({ comidasHoy: 0 }) });
    expect(result.current.consejo).toBeNull();
    expect(result.current.cargando).toBe(true);
    expect(espia).toHaveBeenCalledTimes(2);
    resolverSegunda({ ...CONSEJO, titulo: 'Nuevo' });
    await waitFor(() => expect(result.current.consejo).toMatchObject({ titulo: 'Nuevo' }));
  });
});

describe('CA-5: tema', () => {
  const reglaAreas = (prompt) => prompt.match(/"area" debe ser una de: ([^.]*)\./)?.[1].split(', ');

  test('sin el área del consejo anterior', () => {
    const prompt = construirPromptConsejo({ ...contexto(), recientes: [{ fecha: HOY, area: 'agua', titulo: 'Agua' }] });
    expect(reglaAreas(prompt)).not.toContain('agua');
  });

  test('a las 16 h con 1500 de 2000 ml el agua va al día', () => {
    const c = contexto({ hora: 16, hoy: { aguaMl: 1500 } });
    expect(c.aguaBaja).toBe(false);
    const prompt = construirPromptConsejo(c);
    expect(reglaAreas(prompt)).not.toContain('agua');
    expect(prompt).toContain('El agua va al día para la hora');
  });

  test('a las 16 h con 0 ml el agua va baja', () => {
    const c = contexto({ hora: 16 });
    expect(c.aguaBaja).toBe(true);
    const prompt = construirPromptConsejo(c);
    expect(reglaAreas(prompt)).toContain('agua');
    expect(prompt).not.toContain('El agua va al día para la hora');
  });

  test('sin meta de agua, baja solo con 0 ml desde las 12', () => {
    expect(contexto({ metas: {}, hora: 11 }).aguaBaja).toBe(false);
    expect(contexto({ metas: {}, hora: 12 }).aguaBaja).toBe(true);
    expect(contexto({ metas: {}, hora: 15, hoy: { aguaMl: 250 } }).aguaBaja).toBe(false);
  });

  test('si la lista queda vacía, la regla no se añade', () => {
    const c = contexto({ areas: ['entreno'] });
    const prompt = construirPromptConsejo({ ...c, recientes: [{ fecha: HOY, area: 'entreno', titulo: 'Entreno' }] });
    expect(prompt).not.toContain('"area" debe ser una de');
  });
});

describe('CA-6: ánimo en palabras', () => {
  test('el de hoy y el medio van en palabras, sin «(1 a 5)» ni número', () => {
    const c = contexto({
      resumenAnual: { '2026-11-27': { animo: 4, comidasCount: 1 }, '2026-11-26': { animo: 3, comidasCount: 1 } },
      checkinHoy: { animo: 2 },
    });
    const prompt = construirPromptConsejo(c);
    // Spec 264 (CA-5): el ánimo va como frase hecha.
    expect(prompt).toContain('Ánimo de la semana: en general te sentiste bien (2 días con dato)');
    expect(prompt).toContain('Ánimo de hoy: te sentiste mal');
    expect(prompt).not.toContain('(1 a 5)');
    expect(prompt).not.toMatch(/Ánimo[^\n]*: \d/);
    expect(prompt).toContain('Su ánimo de hoy es bajo: tenlo en cuenta y propón algo suave y alcanzable.');
    expect(prompt).toContain('No escribas el ánimo como número.');
  });

  test('con ánimo normal no se añade la regla del ánimo bajo', () => {
    const prompt = construirPromptConsejo(contexto({ checkinHoy: { animo: 3 } }));
    expect(prompt).toContain('Ánimo de hoy: te sentiste normal');
    expect(prompt).not.toContain('Su ánimo de hoy es bajo');
  });
});

describe('CA-7: meta semanal', () => {
  test('con estudio no hay días de entreno y el prompt habla de estudio', () => {
    const c = contexto({ metaCuenta: 'estudio' });
    expect(c.metas.diasEntrenoSemana).toBeNull();
    expect(c.metaCuenta).toBe('estudio');
    const prompt = construirPromptConsejo(c);
    expect(prompt).toContain('- Meta semanal: 4 días con estudio');
    expect(prompt).toContain('Su meta semanal es de estudio: no le pidas que entrene ni que registre un entreno.');
    expect(prompt).not.toContain('Días de entreno por semana');
  });

  test('con cualquiera, días con algún registro; con entreno, igual que antes', () => {
    expect(construirPromptConsejo(contexto({ metaCuenta: 'cualquiera' }))).toContain(
      '- Meta semanal: 4 días con algún registro'
    );
    const c = contexto();
    expect(c.metaCuenta).toBe('entreno');
    expect(c.metas.diasEntrenoSemana).toBe(4);
    const prompt = construirPromptConsejo(c);
    expect(prompt).toContain('- Días de entreno por semana: 4');
    expect(prompt).not.toContain('Su meta semanal es de estudio');
  });

  test('un valor raro o null cuenta como entreno', () => {
    expect(contexto({ metaCuenta: null }).metaCuenta).toBe('entreno');
    expect(contexto({ metaCuenta: 'otro' }).metaCuenta).toBe('entreno');
  });
});

describe('CA-8: descanso sin «Empezar ejercicio»', () => {
  test('el prompt lo prohíbe y la tarjeta no pinta el botón', async () => {
    expect(construirPromptConsejo(contexto())).toContain('Si el área es descanso, "accion" no puede ser entreno.');
    const consejo = { titulo: 'Descansa', consejo: 'Prioriza tu descanso hoy.', area: 'descanso', accion: 'entreno' };
    await render(<TarjetaConsejoDelDia consejo={consejo} fechaHoy={HOY} manejadores={{ entreno: jest.fn() }} />);
    expect(screen.getByText('Prioriza tu descanso hoy.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Empezar ejercicio' })).toBeNull();
  });
});

describe('CA-9: sin red, un solo modelo', () => {
  test('3 fetch al mismo modelo y el mensaje de red', async () => {
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(CLAVE);
    global.fetch = jest.fn(async () => {
      throw new TypeError('Network request failed');
    });
    await expect(gemini.pedirConsejoDelDiaConGemini(contexto(), { entorno: ENTORNO })).rejects.toThrow(
      /No hay conexión a internet/
    );
    expect(global.fetch).toHaveBeenCalledTimes(3);
    const urls = new Set(global.fetch.mock.calls.map(([url]) => url));
    expect(urls.size).toBe(1);
  });
});

describe('CA-10: sin conexión', () => {
  test('el servicio da sinConexion y no marca la franja', async () => {
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(CLAVE);
    const pedir = jest.fn(async () => {
      throw Object.assign(new Error('fallo de red'), { status: 'RED' });
    });
    const c = contexto();
    await expect(obtenerConsejoDelDia({ fechaHoy: HOY, franja: 'manana', contexto: c, pedir })).resolves.toEqual({
      sinConexion: true,
    });
    pedir.mockResolvedValueOnce({ consejo: CONSEJO });
    await expect(obtenerConsejoDelDia({ fechaHoy: HOY, franja: 'manana', contexto: c, pedir })).resolves.toEqual(CONSEJO);
    expect(pedir).toHaveBeenCalledTimes(2);
  });

  test('el hook devuelve sinConexion y la tarjeta lo dice', async () => {
    jest.spyOn(servicio, 'obtenerConsejoDelDia').mockResolvedValue({ sinConexion: true });
    const { result } = await renderHook(() =>
      useEstadoConsejoDelDia({ habilitado: true, fechaHoy: HOY, franja: 'manana', contexto: contexto() })
    );
    await waitFor(() => expect(result.current.sinConexion).toBe(true));
    expect(result.current).toMatchObject({ consejo: null, cargando: false, vacio: false });

    await render(<TarjetaConsejoDelDia consejo={null} sinConexion fechaHoy={HOY} />);
    expect(screen.getByText('Consejo del día')).toBeTruthy();
    expect(screen.getByText('Sin conexión: el consejo llegará cuando vuelvas a tener internet')).toBeTruthy();
  });
});

describe('CA-11: primer entreno con meta de estudio', () => {
  test('con metaCuenta estudio no da primer-entreno ni primer-registro', () => {
    const BASE = { perfilCompleto: true, hayMeta: true, ejerciciosHoy: 0, totalEntrenos: 0, comidasHoy: 2 };
    expect(siguienteAccion(BASE, 10).id).toBe('primer-entreno');
    expect(siguienteAccion({ ...BASE, entrenaDesdeAntes: true }, 10).id).toBe('primer-registro');
    expect(['primer-entreno', 'primer-registro']).not.toContain(siguienteAccion({ ...BASE, metaCuenta: 'estudio' }, 10).id);
    expect(['primer-entreno', 'primer-registro']).not.toContain(
      siguienteAccion({ ...BASE, entrenaDesdeAntes: true, metaCuenta: 'estudio' }, 10).id
    );
  });
});
