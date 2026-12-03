/**
 * Spec 264: los textos de la IA salen completos, con tildes y bien dichos (CA-1 a CA-8).
 */
import '../test-utils/setupComponentes';
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, screen } from '@testing-library/react-native';
import * as gemini from '../src/services/gemini';
import { conTildes, recortarTextoIA } from '../src/utils/textoIA';
import { humanizarFechasEnRespuesta } from '../src/utils/dateUtilsLocal';
import {
  construirContextoSesion,
  construirPromptAnalisisSesion,
  validarAnalisisSesion,
} from '../src/utils/analisisSesion';
import { claveAnalisisSesion, __reiniciarAnalisisSesionParaTests } from '../src/services/analisisSesion';
import TarjetaAnalisisSesion from '../src/components/entrenamientos/TarjetaAnalisisSesion';
import { contenidoTarjetaAnalisis } from '../src/components/entrenamientos/TarjetaCompartirAnalisis';
import { obtenerFechaLocal } from '../src/services/storage';
import { construirContextoResumenDia, construirPromptResumenDia, validarResumenDia } from '../src/utils/resumenDiaIA';
import { construirContextoConsejo, construirPromptConsejo, validarConsejo } from '../src/utils/consejoDiario';
import { validarExplicacionSemana } from '../src/utils/explicacionSemana';
import { validarExplicacionProgreso } from '../src/utils/explicacionProgreso';
import { validarPlanRepaso } from '../src/utils/planRepaso';

jest.mock('../src/services/apiKeyStorage', () => ({
  ...jest.requireActual('../src/services/apiKeyStorage'),
  cargarApiKeyGemini: async () => 'CLAVE_DE_PRUEBA_1234567890abcdef',
}));

const PERFIL = {
  nombre: 'Prueba',
  sexo: 'Mujer',
  fechaNacimiento: '1996-05-10',
  alturaCm: 165,
  pesoKgBase: 60,
  objetivo: 'Mantenimiento',
  onboardingCompletado: true,
};
const ENTORNO = { ahora: () => 0, esperar: async () => {}, aleatorio: () => 0.5 };
const fetchCon = (json) =>
  jest.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(json) }] } }] }),
  }));

beforeEach(async () => {
  gemini.__reiniciarEstadoGeminiParaTests();
  __reiniciarAnalisisSesionParaTests();
  await AsyncStorage.clear();
});
afterEach(() => {
  jest.restoreAllMocks();
  delete global.fetch;
});

/** Palabras completas: ninguna termina partida (la última va seguida de «…» o de fin de frase). */
const terminaEnPalabra = (corto, original) => {
  const sinPuntos = corto.replace(/…$/, '');
  const resto = original.replace(/\s+/g, ' ').trim().slice(sinPuntos.length);
  return resto === '' || /^[\s,;:]/.test(resto);
};

describe('CA-1: conTildes', () => {
  test('corrige palabras de la lista respetando mayúsculas', () => {
    expect(conTildes('Hidratacion y estudio durante la sesion')).toBe('Hidratación y estudio durante la sesión');
    expect(conTildes('SESION')).toBe('SESIÓN');
    expect(conTildes('Tambien la proxima vez, despues de 2 dias')).toBe('También la próxima vez, después de 2 días');
    expect(conTildes('Manten el ritmo y hidratate.')).toBe('Mantén el ritmo y hidrátate.');
  });

  test('no toca palabras ambiguas, plurales correctos, palabras que solo contienen una de la lista ni no-textos', () => {
    ['mas', 'solo', 'si', 'aun', 'practica', 'tu', 'el', 'sueno', 'esta', 'este', 'sesiones', 'repeticiones', 'diario', 'dial', 'rapidez', 'sesionar', 'día'].forEach(
      (p) => expect(conTildes(p)).toBe(p)
    );
    expect(conTildes('esta sesion')).toBe('esta sesión');
    expect(conTildes(null)).toBe(null);
    expect(conTildes(3)).toBe(3);
  });
});

describe('CA-2: tildes en todas las respuestas', () => {
  test('la red general corrige los textos y no las claves excluidas ni los enums', () => {
    const r = humanizarFechasEnRespuesta({
      consejo: 'Tu proxima sesion',
      area: 'estudio',
      accion: 'semana',
      ejercicio: 'sesion',
      cuando: 'mañana',
    });
    expect(r).toEqual({ consejo: 'Tu próxima sesión', area: 'estudio', accion: 'semana', ejercicio: 'sesion', cuando: 'mañana' });
    ['entreno', 'comida', 'agua', 'estudio', 'descanso', 'semana', 'hoy', 'mañana', 'esta semana'].forEach((e) =>
      expect(conTildes(e)).toBe(e)
    );
  });

  test('el nombre del plato y de sus ingredientes llevan tilde', async () => {
    global.fetch = fetchCon({
      nombre: 'Batido de proteina',
      calorias: 200,
      proteinas: 25,
      carbohidratos: 10,
      grasas: 3,
      ingredientes: [{ nombre: 'Proteina en polvo', gramos: 30, calorias: 120, proteinas: 24, carbohidratos: 3, grasas: 1 }],
    });
    const r = await gemini.analizarComidaPorTexto('batido', 'Comida', { perfilUsuario: PERFIL, entorno: ENTORNO });
    expect(r.nombre).toBe('Batido de proteína');
    expect(r.ingredientes[0].nombre).toBe('Proteína en polvo');
  });
});

describe('CA-3: recortarTextoIA', () => {
  test('corta al final de una frase sin «…» si queda en la segunda mitad', () => {
    const t = `${'Primera frase con datos útiles '.repeat(2).trim()}. Segunda frase que ya no cabe en el límite de cien caracteres.`;
    const r = recortarTextoIA(t, 100);
    expect(r.endsWith('.')).toBe(true);
    expect(r.endsWith('…')).toBe(false);
    expect(r.length).toBeLessThanOrEqual(100);
  });

  test('sin fin de frase, corta en palabra completa con «…»', () => {
    const t = 'alcanzando 82,5 kg en tu mejor serie de press de banca con muy buena técnica y control del peso en cada repetición';
    const r = recortarTextoIA(t, 60);
    expect(r.endsWith('…')).toBe(true);
    expect(r.length).toBeLessThanOrEqual(60);
    expect(terminaEnPalabra(r, t)).toBe(true);
  });

  test('una sola palabra larga se corta como hoy', () => {
    const r = recortarTextoIA('a'.repeat(400), 300);
    expect(r).toHaveLength(300);
    expect(r.endsWith('…')).toBe(true);
    expect(recortarTextoIA(3, 10)).toBe('');
  });

  test('con emojis nunca pasa de max ni parte uno', () => {
    const r = recortarTextoIA('💪'.repeat(80), 50);
    expect(r.length).toBeLessThanOrEqual(50);
    expect(Array.from(r).length).toBeLessThanOrEqual(50);
    expect(r).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/);
  });

  test('los seis validadores no cortan a media palabra', () => {
    const largo = (n) => Array.from({ length: n }, (_, i) => `palabra${i}`).join(' ');
    const t = largo(80);
    const casos = [
      validarConsejo({ titulo: t, consejo: t, area: 'agua', accion: 'agua' }).consejo,
      validarResumenDia({ resumen: t, animo: t }).resumen,
      validarExplicacionSemana({ explicacion: t, sugerencia: t }).sugerencia,
      validarExplicacionProgreso({ resumen: t, consejo: t }).consejo,
      validarPlanRepaso({ items: [{ materia: 'M', tema: 'T', cuando: 'hoy', motivo: t }] }, [{ materia: 'M', tema: 'T' }]).items[0].motivo,
      validarAnalisisSesion({ resumen: t, puntos: [t], sugerencia: null }, []).puntos[0],
    ];
    casos.forEach((c) => {
      expect(c.endsWith('…')).toBe(true);
      expect(terminaEnPalabra(c, t)).toBe(true);
    });
  });
});

const HOY = obtenerFechaLocal();
const banca = (id, fecha, creadoEn, series) => ({
  id,
  ejercicio: 'Press de banca',
  fecha,
  creadoEn,
  grupoMuscular: 'Pecho',
  series: series.length,
  repeticiones: series[0].repeticiones,
  pesoMaximo: Math.max(...series.map((s) => s.peso)),
  seriesDetalle: series.map((s, i) => ({ serie: i + 1, ...s })),
});

describe('CA-4: análisis de sesión completo', () => {
  test('un punto de 120 caracteres se guarda entero; uno de 200 se corta a 160 por palabra', () => {
    const p120 = `${'Buen trabajo en la sesión de hoy '.repeat(4)}`.slice(0, 120).trim();
    const p200 = `${'Buen trabajo en la sesión de hoy '.repeat(7)}`.slice(0, 200).trim();
    const v = validarAnalisisSesion({ resumen: 'Sesión sólida.', puntos: [p120, p200], sugerencia: null }, []);
    expect(v.puntos[0]).toBe(p120);
    expect(v.puntos[1].length).toBeLessThanOrEqual(160);
    expect(terminaEnPalabra(v.puntos[1], p200)).toBe(true);
  });

  test('la tarjeta pinta entero un punto guardado de 120', async () => {
    const punto = `Subiste a 82,5 kg ${'en press de banca con buena técnica '.repeat(3)}`.slice(0, 120).trim();
    await AsyncStorage.setItem(
      claveAnalisisSesion(HOY),
      JSON.stringify({ fecha: HOY, analisis: { resumen: 'Sesión sólida.', puntos: [punto], sugerencia: null }, creadoEn: 1 })
    );
    const regs = [banca('h', HOY, 1, [{ peso: 80, repeticiones: 8 }])];
    await render(<TarjetaAnalisisSesion fecha={HOY} registrosDelDia={regs} entrenamientos={regs} />);
    await act(async () => {});
    await act(async () => {});
    expect(screen.getByText(punto)).toBeTruthy();
  });
});

describe('CA-5: ánimo con palabras', () => {
  test('resumen del día', () => {
    const prompt = construirPromptResumenDia(construirContextoResumenDia({ hayDatos: true, animo: 2 }, '2026-12-02'));
    expect(prompt).toContain('- Ánimo: te sentiste mal.');
    expect(prompt).not.toContain('Ánimo anotado');
    expect(prompt).toContain('Habla del ánimo con palabras, como en los datos (por ejemplo, «te sentiste mal»); nunca como número ni como «un ánimo bien».');
  });

  test('consejo', () => {
    const c = construirContextoConsejo({
      fechaHoy: '2026-11-28',
      resumenAnual: { '2026-11-27': { animo: 3, comidasCount: 1 }, '2026-11-26': { animo: 3, comidasCount: 1 } },
      hoy: { ejercicios: 1 },
      checkinHoy: { animo: 4 },
    });
    const prompt = construirPromptConsejo(c);
    expect(prompt).toContain('- Ánimo de hoy: te sentiste bien');
    expect(prompt).toContain('- Ánimo de la semana: en general te sentiste normal (2 días con dato)');
    expect(prompt).not.toContain('(1 a 5)');
    expect(prompt).toContain('Habla del ánimo con palabras');
  });
});

describe('CA-6 y CA-7: peso corporal y récords en la sesión', () => {
  const fondos = (id, fecha, creadoEn, reps) => ({
    id,
    ejercicio: 'Fondos',
    fecha,
    creadoEn,
    grupoMuscular: 'Pecho',
    series: reps.length,
    repeticiones: reps[0],
    pesoMaximo: 0,
    seriesDetalle: reps.map((r, i) => ({ serie: i + 1, peso: 0, repeticiones: r })),
  });

  test('las series sin peso se leen como repeticiones y el récord de reps va con una cifra', () => {
    const antes = fondos('a', '2026-11-30', 1, [15, 15]);
    const hoy = fondos('h', '2026-12-02', 2, [16, 16, 15]);
    const prompt = construirPromptAnalisisSesion(construirContextoSesion([hoy], [antes, hoy], '2026-12-02'));
    expect(prompt).toContain('"Fondos" (con su peso corporal): 16 repeticiones, 16 repeticiones, 15 repeticiones');
    expect(prompt).not.toContain('peso corporal ×');
    expect(prompt).toContain('Hoy supera su récord de repeticiones: 16 (antes 15).');
    expect(prompt).toContain('Récord previo: mejor serie 15 repeticiones');
    expect(prompt.split('\n').filter((l) => l.includes('Récord') || l.includes('récord de')).join('\n')).not.toContain('kg');
    expect(prompt).toContain('no escribas «peso corporal» como si fuera un peso.');
    expect(prompt).toContain('Menciona cada récord una sola vez y con una sola cifra.');
  });

  test('récord de peso máximo con una sola cifra y sin repetir el 1RM igual', () => {
    const antes = banca('a', '2026-11-30', 1, [{ peso: 80, repeticiones: 1 }]);
    const hoy = banca('h', '2026-12-02', 2, [
      { peso: 80, repeticiones: 8 },
      { peso: 82.5, repeticiones: 6 },
    ]);
    const prompt = construirPromptAnalisisSesion(construirContextoSesion([hoy], [antes, hoy], '2026-12-02'));
    const linea = prompt.split('\n').find((l) => l.includes('Hoy supera'));
    expect(linea.trim()).toBe('Hoy supera su récord de peso máximo: 82,5 kg (antes 80 kg).');
    expect(linea.split('82,5').length - 1).toBe(1);
    const previo = prompt.split('\n').find((l) => l.includes('Récord previo'));
    expect(previo.trim()).toBe('Récord previo: peso máximo 80 kg');
  });
  test('récord de repeticiones en una serie asistida', () => {
    const dominadas = (id, fecha, creadoEn, reps) => ({
      id,
      ejercicio: 'Dominadas',
      fecha,
      creadoEn,
      grupoMuscular: 'Espalda',
      implemento: 'Corporal',
      series: 1,
      repeticiones: reps,
      pesoMaximo: 0,
      seriesDetalle: [{ serie: 1, peso: 20, repeticiones: reps, asistida: true }],
    });
    const antes = dominadas('a', '2026-11-30', 1, 8);
    const hoy = dominadas('h', '2026-12-02', 2, 10);
    const prompt = construirPromptAnalisisSesion(construirContextoSesion([hoy], [antes, hoy], '2026-12-02'));
    const linea = prompt.split('\n').find((l) => l.includes('Hoy supera'));
    expect(linea.trim()).toBe('Hoy supera su récord de repeticiones: 10 (antes 8).');
    expect(prompt).not.toContain('1RM');
  });
});

describe('CA-8: cierre coherente del resumen del día', () => {
  test('por encima de la meta lleva la diferencia y la regla', () => {
    const prompt = construirPromptResumenDia(construirContextoResumenDia({ hayDatos: true, kcal: 2308, metaKcal: 1570 }, '2026-12-02'));
    expect(prompt).toContain('- Calorías: 2308 kcal de una meta de 1570 kcal (738 kcal por encima de la meta).');
    expect(prompt).toContain('La frase de "animo" debe cuadrar con los datos');
  });

  test('por debajo de la meta, sin coletilla', () => {
    const prompt = construirPromptResumenDia(construirContextoResumenDia({ hayDatos: true, kcal: 1200, metaKcal: 1570 }, '2026-12-02'));
    expect(prompt).toContain('- Calorías: 1200 kcal de una meta de 1570 kcal.');
    expect(prompt).not.toContain('por encima de la meta');
  });
});

describe('CA-4: la imagen para compartir sigue corta', () => {
  test('el veredicto y los puntos se cortan a 90 por palabra', () => {
    const largo = 'Hoy hiciste una sesión muy completa de pecho con un volumen alto y buenas repeticiones en todas las series de banca';
    const c = contenidoTarjetaAnalisis('2026-12-02', { resumen: largo, puntos: [largo] }, { ejercicios: [] });
    [c.veredicto, c.puntos[0]].forEach((t) => {
      expect(t.length).toBeLessThanOrEqual(90);
      expect(t.endsWith('…')).toBe(true);
      expect(largo.startsWith(t.slice(0, -1))).toBe(true);
      expect(largo[t.length - 1]).toBe(' ');
    });
  });
});
