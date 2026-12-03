/**
 * Spec 254: el consejo del día sigue lo que pasa y no se repite (CA-1 a CA-6).
 */
import '../test-utils/setupComponentes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook } from '@testing-library/react-native';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import {
  STORAGE_KEY_CONSEJO_DIARIO,
  __reiniciarConsejoParaTests,
  leerConsejoGuardado,
  leerRecientes,
  obtenerConsejoDelDia,
} from '../src/services/consejoDiario';
import { construirContextoConsejo, construirPromptConsejo, franjaDelDia } from '../src/utils/consejoDiario';
import { useConsejoDelDia } from '../src/utils/useConsejoDelDia';

const HOY = '2026-12-02';
const CONSEJO = { titulo: 'Agua antes de entrenar', consejo: 'Bebe un vaso antes de entrenar.', area: 'agua', accion: 'agua' };
const consejoN = (n, area = 'comida') => ({ titulo: `Consejo ${n}`, consejo: `Texto ${n}.`, area, accion: 'comida' });
const RESUMEN = {
  '2026-11-30': { hasWorkout: true, aguaMl: 1500, suenoHoras: 7, animo: 4 },
  '2026-12-01': { comidasCount: 2, calorias: 1800, minutosEstudio: 30, suenoHoras: 8, animo: 2 },
};
const contexto = (extra = {}) => construirContextoConsejo({ fechaHoy: HOY, resumenAnual: RESUMEN, hoy: { ejercicios: 1 }, ...extra });

beforeEach(async () => {
  await AsyncStorage.clear();
  __reiniciarConsejoParaTests();
  jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue('CLAVE_DE_PRUEBA_1234567890abcdef');
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe('CA-1: franjas y caché por franja', () => {
  test('franjaDelDia parte el día en mañana, tarde y noche', () => {
    expect([0, 11, 12, 17, 18, 23].map(franjaDelDia)).toEqual(['manana', 'manana', 'tarde', 'tarde', 'noche', 'noche']);
  });

  test('la caché guarda fecha y franja; solo se reutiliza con las dos; la antigua sin franja no', async () => {
    const pedir = jest.fn(async () => ({ consejo: CONSEJO }));
    await obtenerConsejoDelDia({ fechaHoy: HOY, franja: 'manana', contexto: contexto(), pedir });
    expect(JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_CONSEJO_DIARIO))).toMatchObject({ fecha: HOY, franja: 'manana' });
    expect(await leerConsejoGuardado(HOY, 'manana')).toEqual(CONSEJO);
    expect(await leerConsejoGuardado(HOY, 'tarde')).toBeNull();
    await AsyncStorage.setItem(STORAGE_KEY_CONSEJO_DIARIO, JSON.stringify({ fecha: HOY, consejo: CONSEJO }));
    expect(await leerConsejoGuardado(HOY, 'manana')).toBeNull();
    expect(await leerRecientes()).toEqual([]);
  });
});

describe('CA-2: otra franja pide uno nuevo', () => {
  test('misma fecha y otra franja pide; los fallos se recuerdan por fecha y franja', async () => {
    const pedir = jest.fn(async () => ({ consejo: CONSEJO }));
    await obtenerConsejoDelDia({ fechaHoy: HOY, franja: 'manana', contexto: contexto(), pedir });
    await obtenerConsejoDelDia({ fechaHoy: HOY, franja: 'manana', contexto: contexto(), pedir });
    expect(pedir).toHaveBeenCalledTimes(1);
    await obtenerConsejoDelDia({ fechaHoy: HOY, franja: 'tarde', contexto: contexto(), pedir });
    expect(pedir).toHaveBeenCalledTimes(2);

    const falla = jest.fn(async () => {
      throw new Error('red');
    });
    await expect(obtenerConsejoDelDia({ fechaHoy: HOY, franja: 'noche', contexto: contexto(), pedir: falla })).resolves.toBeNull();
    await expect(obtenerConsejoDelDia({ fechaHoy: HOY, franja: 'noche', contexto: contexto(), pedir: falla })).resolves.toBeNull();
    expect(falla).toHaveBeenCalledTimes(1);
  });

  test('una franja sin datos no pide nada', async () => {
    const pedir = jest.fn();
    await expect(obtenerConsejoDelDia({ fechaHoy: HOY, franja: 'tarde', contexto: { hayDatos: false }, pedir })).resolves.toBeNull();
    expect(pedir).not.toHaveBeenCalled();
  });

  test('el hook vuelve a pedir cuando cambia la franja', async () => {
    const servicio = require('../src/services/consejoDiario');
    const espia = jest.spyOn(servicio, 'obtenerConsejoDelDia').mockResolvedValue(CONSEJO);
    const { result, rerender } = await renderHook((props) => useConsejoDelDia(props), {
      initialProps: { habilitado: true, fechaHoy: HOY, franja: 'manana', contexto: contexto() },
    });
    await act(async () => {});
    expect(result.current).toEqual(CONSEJO);
    await rerender({ habilitado: true, fechaHoy: HOY, franja: 'manana', contexto: contexto({ hora: 11 }) });
    await act(async () => {});
    expect(espia).toHaveBeenCalledTimes(1);
    await rerender({ habilitado: true, fechaHoy: HOY, franja: 'tarde', contexto: contexto() });
    await act(async () => {});
    expect(espia).toHaveBeenCalledTimes(2);
    expect(espia.mock.calls[1][0].franja).toBe('tarde');
  });
});

describe('CA-3: días de uso', () => {
  test('cuenta los días previos desde el primer registro (0 a 7) y el prompt dice «X de N»', () => {
    const c = contexto();
    expect(c.diasUso).toBe(2);
    expect(construirPromptConsejo(c)).toContain('Días con algún registro: 2 de 2');
    const viejo = construirContextoConsejo({ fechaHoy: HOY, resumenAnual: { ...RESUMEN, '2026-10-01': { aguaMl: 500 } } });
    expect(viejo.diasUso).toBe(7);
    // Un check-in previo también cuenta como uso.
    const conCheckin = construirContextoConsejo({ fechaHoy: HOY, hoy: { aguaMl: 250 }, checkins: { '2026-11-29': { animo: 3 } } });
    expect(conCheckin.diasUso).toBe(3);
  });

  test('primer día: diasUso 0, sin «X de N» y con la regla de no retomar', () => {
    const c = construirContextoConsejo({ fechaHoy: HOY, hoy: { aguaMl: 250 } });
    expect(c.diasUso).toBe(0);
    const prompt = construirPromptConsejo(c);
    expect(prompt).toContain('Hoy es su primer día con la app');
    expect(prompt).not.toMatch(/Días con algún registro/);
    expect(prompt).toContain('Si es su primer día, no hables de retomar ni de días anteriores.');
    expect(construirPromptConsejo(contexto())).not.toContain('Si es su primer día');
  });
});

describe('CA-4: sueño, ánimo y áreas activas', () => {
  test('con sueño y ánimo activos, van los de hoy y la media de la semana', () => {
    const c = contexto({ areas: ['entreno', 'comida', 'agua', 'sueno', 'animo'], checkinHoy: { animo: 5, suenoHoras: 6.5 } });
    expect(c.sueno).toEqual({ hoy: 6.5, media: 7.5, dias: 2 });
    expect(c.animo).toEqual({ hoy: 5, media: 3, dias: 2 });
    const prompt = construirPromptConsejo(c);
    expect(prompt).toContain('Sueño medio: 7.5 h (2 días con dato)');
    // Spec 263 (CA-6, CA-12): el ánimo va en palabras. Spec 264 (CA-5): como frase hecha.
    expect(prompt).toContain('Ánimo de la semana: en general te sentiste normal (2 días con dato)');
    expect(prompt).toContain('Sueño de anoche: 6.5 h');
    expect(prompt).toContain('Ánimo de hoy: te sentiste muy bien');
  });

  test('un área apagada (incluido estudio) no sale y el prompt limita las áreas', () => {
    const c = contexto({ areas: ['entreno', 'comida', 'agua'] });
    expect(c.sueno).toBeNull();
    expect(c.animo).toBeNull();
    expect(c.areasActivas).toEqual(['entreno', 'comida', 'agua']);
    const prompt = construirPromptConsejo(c);
    expect(prompt).not.toMatch(/Días con estudio|Estudio: |Sueño|Ánimo/);
    expect(prompt).toContain('Habla solo de estas áreas: entreno, comida, agua.');
    // Revisión de código: ni la cabecera ni el ejemplo de la regla 1 nombran estudio o descanso.
    const cabeceraYRegla1 = prompt.split('\n').filter((l) => l.startsWith('Actúa') || l.startsWith('1. '));
    expect(cabeceraYRegla1).toHaveLength(2);
    expect(cabeceraYRegla1.join(' ')).not.toMatch(/estudio|descanso/i);
    expect(prompt).toContain('app de registro (entreno, comida y agua)');
    expect(prompt).toContain('(por ejemplo, agua y entreno, o comida y entreno)');
  });
});

describe('CA-5: consejos recientes', () => {
  test('guarda hasta 5 a lo largo de los días y el prompt los lista', async () => {
    const vistos = [];
    for (let n = 1; n <= 6; n += 1) {
      const pedir = jest.fn(async (ctx) => {
        vistos.push(ctx.recientes);
        return { consejo: consejoN(n) };
      });
      await obtenerConsejoDelDia({ fechaHoy: `2026-12-0${n}`, franja: 'manana', contexto: contexto(), pedir });
    }
    const recientes = await leerRecientes();
    expect(recientes).toHaveLength(5);
    expect(recientes.map((r) => r.titulo)).toEqual(['Consejo 6', 'Consejo 5', 'Consejo 4', 'Consejo 3', 'Consejo 2']);
    expect(recientes[0]).toEqual({ fecha: '2026-12-06', area: 'comida', titulo: 'Consejo 6' });
    expect(vistos[5].map((r) => r.titulo)).toEqual(['Consejo 5', 'Consejo 4', 'Consejo 3', 'Consejo 2', 'Consejo 1']);
    const prompt = construirPromptConsejo({ ...contexto(), recientes });
    expect(prompt).toContain('No repitas el tema de estos consejos recientes: «Consejo 6» (comida)');
  });

  test('al guardar sobre la caché antigua se conservan sus recientes válidos', async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY_CONSEJO_DIARIO,
      JSON.stringify({ fecha: '2026-12-01', consejo: CONSEJO, recientes: [{ fecha: '2026-12-01', area: 'agua', titulo: 'Viejo' }, 'basura'] })
    );
    await obtenerConsejoDelDia({ fechaHoy: HOY, franja: 'tarde', contexto: contexto(), pedir: async () => ({ consejo: consejoN(1) }) });
    expect((await leerRecientes()).map((r) => r.titulo)).toEqual(['Consejo 1', 'Viejo']);
  });
});

describe('CA-6: botón de agua', () => {
  test('el prompt dice que el botón de agua suma 250 ml', () => {
    expect(construirPromptConsejo(contexto())).toContain('El botón de agua suma 250 ml: no pidas otra cantidad.');
  });
});
