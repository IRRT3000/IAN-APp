/**
 * Spec 313: la IA no se contradice con lo que registraste.
 * CA-1 (firma y renovaciones), CA-2 (reglas del consejo), CA-3 (tema sin palabra cortada),
 * CA-4 (resumen de estudio breve) y CA-5 (análisis de sesión sin repetir cifras).
 */
import '../test-utils/setupComponentes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as apiKeyStorage from '../src/services/apiKeyStorage';
import * as gemini from '../src/services/gemini';
import {
  STORAGE_KEY_CONSEJO_DIARIO,
  __reiniciarConsejoParaTests,
  obtenerConsejoDelDia,
} from '../src/services/consejoDiario';
import { construirContextoConsejo, construirPromptConsejo } from '../src/utils/consejoDiario';
import { construirPromptEstudioDelDia } from '../src/services/gemini';
import { construirContextoSesion, construirPromptAnalisisSesion } from '../src/utils/analisisSesion';
import { LARGO_TEMA } from '../src/utils/planRepaso';
import { temaVisible } from '../src/components/estudio/TarjetaPlanRepaso';

const CLAVE = 'CLAVE_DE_PRUEBA_1234567890abcdef';
const HOY = '2026-12-04';
const CONSEJO = { titulo: 'Agua antes de entrenar', consejo: 'Los días que entrenas bebes menos.', area: 'agua', accion: 'agua' };

const contexto = (extra = {}) =>
  construirContextoConsejo({
    fechaHoy: HOY,
    resumenAnual: { '2026-12-03': { hasWorkout: true, comidasCount: 2, calorias: 1800, aguaMl: 2000 } },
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
});

describe('CA-1: firma y renovaciones', () => {
  test('1 y 2 comidas dan la misma firma; 0 y 1, distinta', () => {
    expect(contexto({ comidasHoy: 2 }).firmaHitos).toBe(contexto({ comidasHoy: 1 }).firmaHitos);
    expect(contexto({ comidasHoy: 0 }).firmaHitos).not.toBe(contexto({ comidasHoy: 1 }).firmaHitos);
  });

  const conGuardado = async (renovaciones) => {
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(CLAVE);
    const guardado = { fecha: HOY, franja: 'manana', consejo: CONSEJO, firma: 'firma-vieja', renovaciones };
    await AsyncStorage.setItem(STORAGE_KEY_CONSEJO_DIARIO, JSON.stringify(guardado));
    return guardado;
  };

  test.each([1, 2])('con renovaciones %i y otra firma vuelve a pedir y suma una', async (n) => {
    await conGuardado(n);
    const pedir = jest.fn(async () => ({ consejo: { ...CONSEJO, titulo: 'Nuevo' } }));
    await expect(
      obtenerConsejoDelDia({ fechaHoy: HOY, franja: 'manana', contexto: contexto(), pedir })
    ).resolves.toMatchObject({ titulo: 'Nuevo' });
    expect(pedir).toHaveBeenCalledTimes(1);
    expect(JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_CONSEJO_DIARIO)).renovaciones).toBe(n + 1);
  });

  test('con renovaciones 3 devuelve el guardado sin pedir', async () => {
    const guardado = await conGuardado(3);
    const pedir = jest.fn(async () => ({ consejo: { ...CONSEJO, titulo: 'Nuevo' } }));
    await expect(
      obtenerConsejoDelDia({ fechaHoy: HOY, franja: 'manana', contexto: contexto(), pedir })
    ).resolves.toEqual(CONSEJO);
    expect(pedir).not.toHaveBeenCalled();
    expect(JSON.parse(await AsyncStorage.getItem(STORAGE_KEY_CONSEJO_DIARIO))).toEqual(guardado);
  });

  test('con la misma firma no se vuelve a pedir', async () => {
    jest.spyOn(apiKeyStorage, 'cargarApiKeyGemini').mockResolvedValue(CLAVE);
    const c = contexto();
    await AsyncStorage.setItem(
      STORAGE_KEY_CONSEJO_DIARIO,
      JSON.stringify({ fecha: HOY, franja: 'manana', consejo: CONSEJO, firma: c.firmaHitos, renovaciones: 0 })
    );
    const pedir = jest.fn();
    await expect(obtenerConsejoDelDia({ fechaHoy: HOY, franja: 'manana', contexto: c, pedir })).resolves.toEqual(CONSEJO);
    expect(pedir).not.toHaveBeenCalled();
  });
});

describe('CA-2: reglas del consejo', () => {
  const REGLA_AREA = 'La acción que propones es de una sola área y tiene sentido en ella (por ejemplo, entrenar no suma agua).';

  test('con historial de entreno y comida no habla de su primer entreno ni de su primera comida', () => {
    const prompt = construirPromptConsejo(contexto());
    expect(prompt).toContain(
      'Ya registró entreno y comida en días anteriores: no hables de su primer entreno ni de su primera comida.'
    );
    expect(prompt).toContain(REGLA_AREA);
  });

  test('sin historial no se añade la regla del «primer», pero sí la de una sola área', () => {
    const prompt = construirPromptConsejo(contexto({ resumenAnual: {} }));
    expect(prompt).not.toContain('Ya registró');
    expect(prompt).toContain(REGLA_AREA);
  });
});

describe('CA-3: tema del plan sin palabra cortada', () => {
  test('un tema de 120 caracteres se corta en el último espacio y termina en «…»', () => {
    const tema = 'Resolver todos los ejercicios del examen del año pasado de álgebra lineal con matrices y determinantes del añ';
    const largo = `${tema}${'x'.repeat(LARGO_TEMA - Array.from(tema).length)}`.slice(0, LARGO_TEMA);
    expect(Array.from(largo)).toHaveLength(LARGO_TEMA);
    const visible = temaVisible(largo);
    expect(visible.endsWith('…')).toBe(true);
    const sinPuntos = visible.slice(0, -1);
    expect(largo.startsWith(sinPuntos)).toBe(true);
    expect(largo[sinPuntos.length]).toBe(' ');
  });

  test('un tema largo sin espacios útiles lleva «…» sin perder texto', () => {
    const largo = 'a'.repeat(LARGO_TEMA);
    expect(temaVisible(largo)).toBe(`${largo}…`);
  });

  test('un tema corto queda igual', () => {
    expect(temaVisible('Derivadas')).toBe('Derivadas');
  });
});

describe('CA-4 y CA-5: prompts más breves', () => {
  test('el prompt de estudio pide 1 a 2 elementos de 110 caracteres y 1 a 2 oraciones', () => {
    const prompt = construirPromptEstudioDelDia(
      {
        fechaHoy: HOY,
        sesionesHoy: [{ id: 's-1', materia: 'Cálculo', categoria: 'Escuela', tema: 'Derivadas', comprension: 'Bien', minutos: 50 }],
        sesionesPrevias: [],
        minutosTotales: 50,
        materias: [{ materia: 'Cálculo', categoria: 'Escuela', minutos: 50 }],
      },
      { edadTexto: '17 años', fechaLegible: 'Viernes, 4 de Diciembre de 2026', hora12h: '6:30 PM' }
    );
    expect(prompt).toContain('"resumenSimple": 1 a 2 oraciones');
    expect(prompt).toContain('"puntosClave": 1 a 2 observaciones');
    expect(prompt).toContain('"recomendacionesManana": 1 a 2 acciones');
    expect(prompt).toContain('110 caracteres como máximo');
    expect(prompt).not.toContain('2 a 3 oraciones');
    expect(prompt).not.toContain('"Punto 3"');
  });

  test('el prompt de la sesión no repite series ni total de kilos', () => {
    const registro = {
      id: 'h',
      ejercicio: 'Press banca',
      fecha: HOY,
      creadoEn: 1,
      grupoMuscular: 'Pecho',
      series: 2,
      repeticiones: 8,
      pesoMaximo: 60,
      seriesDetalle: [
        { serie: 1, peso: 60, repeticiones: 8 },
        { serie: 2, peso: 60, repeticiones: 8 },
      ],
    };
    const prompt = construirPromptAnalisisSesion(construirContextoSesion([registro], [registro], HOY));
    expect(prompt).toContain(
      '13. Los puntos interpretan la sesión (progreso, constancia, qué cambió) y no repiten la lista de series ni el total de kilos que ya se ven en la pantalla.'
    );
    expect(prompt).toContain('9. Si citas el peso de una serie, cítalo tal como está en los datos');
  });
});
