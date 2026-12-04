// Spec 256: los textos de la IA son fieles a los datos y a los ajustes.
import fs from 'fs';
import path from 'path';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { REGLA_NUMEROS_CON_CIFRAS, REGLA_ORTOGRAFIA } from '../src/utils/textoIA';
import {
  construirPromptAltaPrecision,
  construirPromptTexto,
  construirPromptCambioFisico,
  construirPromptEstudioDelDia,
} from '../src/services/gemini';
import { construirPromptPlanRepaso } from '../src/utils/planRepaso';
import { construirPromptConsejo, construirContextoConsejo } from '../src/utils/consejoDiario';
import { construirPromptAnalisisSesion } from '../src/utils/analisisSesion';
import { construirContextoSemana, construirPromptExplicacionSemana } from '../src/utils/explicacionSemana';
import { construirContextoResumenDia, construirPromptResumenDia } from '../src/utils/resumenDiaIA';
import { construirPromptExplicacionProgreso } from '../src/utils/explicacionProgreso';
import { datosResumenDia } from '../src/utils/resumenDia';
import { datosSemanaPasada } from '../src/utils/constancia';
import { resumirDia, __reiniciarResumenDiaParaTests } from '../src/services/resumenDia';
import { explicarSemana, __reiniciarConstanciaParaTests } from '../src/services/constancia';
import { guardarAreas } from '../src/services/preferenciaAreas';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('expo-audio', () => ({
  setAudioModeAsync: jest.fn(() => Promise.resolve()),
  createAudioPlayer: jest.fn(() => ({ volume: 1, seekTo: jest.fn(), play: jest.fn(), remove: jest.fn() })),
}));

const SESION = {
  fecha: '2026-11-29',
  totalSeries: 3,
  volumen: 1500,
  ejercicios: [
    { nombre: 'Sentadilla', series: [{ peso: 160, reps: 5 }, { peso: 180, reps: 3 }], ultimaVez: null, recordPrevio: null, esRecord: false },
  ],
};
const PROGRESO = (metrica) => ({
  ejercicio: 'Sentadilla',
  metrica,
  agrupado: null,
  puntos: [{ fecha: '2026-11-22', valor: 100 }, { fecha: '2026-11-29', valor: 104.5 }],
});
const DATOS_DIA = {
  entrenamientosHoy: [],
  ejercicios: 2,
  kcal: 1751,
  metaKcal: 2000,
  aguaMl: 1500,
  metaAgua: 2000,
  suenoHoras: 7,
  animo: 3,
  minutosEstudio: 30,
  metaEstudio: 60,
};

describe('Spec 256 — CA-1: regla de ortografía en todos los prompts', () => {
  test('el texto de la regla', () => {
    expect(REGLA_ORTOGRAFIA).toBe('Escribe en español correcto, con todas sus tildes, y los decimales con coma: 74,5 kg.');
  });

  test('comida (foto y texto), físico, estudio del día, plan de repaso, consejo, sesión, semana, resumen y progreso', () => {
    const prompts = [
      construirPromptAltaPrecision('Comida', {}, ''),
      construirPromptTexto('Comida', {}, 'arroz con pollo'),
      construirPromptCambioFisico({ fechaHoy: '2026-11-29' }, 1),
      construirPromptEstudioDelDia({ sesionesHoy: [], sesionesPrevias: [], minutosTotales: 0 }, {}),
      construirPromptPlanRepaso({ hoy: '2026-11-29', temas: [{ materia: 'Cálculo', tema: 'Derivadas', sesiones: 1, minutos: 30, diasDesde: 2, comprension: 'Bien' }] }),
      construirPromptConsejo(construirContextoConsejo({ fechaHoy: '2026-12-01' })),
      construirPromptAnalisisSesion(SESION),
      construirPromptExplicacionSemana({ lunes: '2026-11-23', diasActivos: 3 }),
      construirPromptResumenDia({ fecha: '2026-11-29', registrosEntreno: 0, kcal: 0, aguaMl: 0, minutosEstudio: 0 }),
      construirPromptExplicacionProgreso(PROGRESO('pesoMaximo')),
    ];
    prompts.forEach((p) => expect(p).toContain(REGLA_ORTOGRAFIA));
  });

  test('comparación física (prompt interno de gemini.js) también la lleva', () => {
    const fuente = fs.readFileSync(path.resolve('src/services/gemini.js'), 'utf8');
    const inicio = fuente.indexOf('const construirPromptComparacionFisica');
    const fin = fuente.indexOf('export const NIVEL_RAZONAMIENTO');
    expect(fuente.slice(inicio, fin)).toContain('${REGLA_ORTOGRAFIA}');
  });
});

describe('Spec 256 — CA-2 y CA-3: resumen del día', () => {
  test('datosResumenDia devuelve la lista de áreas y el contexto la copia', () => {
    const datos = datosResumenDia({ ...DATOS_DIA, areas: ['entreno', 'comida'] });
    expect(datos.areas).toEqual(['entreno', 'comida']);
    expect(construirContextoResumenDia(datos, '2026-11-29').areasActivas).toEqual(['entreno', 'comida']);
  });

  test('el prompt omite las áreas apagadas y dice «Habla solo de estas áreas»', () => {
    const c = construirContextoResumenDia(datosResumenDia({ ...DATOS_DIA, areas: ['entreno', 'comida'] }), '2026-11-29');
    const p = construirPromptResumenDia(c);
    expect(p).toContain('- Entreno:');
    expect(p).toContain('- Calorías: 1751 kcal');
    ['- Agua', '- Sueño', '- Estudio', '- Ánimo'].forEach((l) => expect(p).not.toContain(l));
    expect(p).toContain('Habla solo de estas áreas');
  });

  test('sin dato de áreas, todas las líneas como hoy', () => {
    const datos = datosResumenDia(DATOS_DIA);
    expect(datos.areas).toBeNull();
    const p = construirPromptResumenDia(construirContextoResumenDia(datos, '2026-11-29'));
    ['- Entreno:', '- Calorías:', '- Agua:', '- Sueño:', '- Estudio:', '- Ánimo'].forEach((l) => expect(p).toContain(l));
  });

  test('CA-3: lleva la regla de cifras y ya no pide frases para leer en voz alta', () => {
    const p = construirPromptResumenDia(construirContextoResumenDia(datosResumenDia(DATOS_DIA), '2026-11-29'));
    expect(p).toContain(REGLA_NUMEROS_CON_CIFRAS);
    expect(p).not.toMatch(/voz alta/);
    expect(p).toContain('Frases claras y cortas');
  });

  test('el servicio lee las áreas guardadas si los datos no las traen', async () => {
    __reiniciarResumenDiaParaTests();
    await AsyncStorage.clear();
    await guardarAreas(['comida', 'agua']);
    const pedir = jest.fn(async () => ({ resumen: { resumen: 'Bien.', animo: 'Sigue.' }, modeloUsado: 'm' }));
    const { areas, ...sinAreas } = datosResumenDia(DATOS_DIA);
    expect(areas).toBeNull();
    await resumirDia({ fecha: '2026-11-29', datos: sinAreas, textoLocal: 'x', pedir });
    expect(pedir.mock.calls[0][0].areasActivas).toEqual(['comida', 'agua']);
  });
});

describe('Spec 256 — CA-4: explicar mi semana', () => {
  const resumenPorFecha = {
    '2026-11-23': { entrenamientos: [{ id: 1 }], comidasCount: 1, calorias: 1800, minutosEstudio: 20 },
    '2026-11-24': { entrenamientos: [], comidasCount: 1, calorias: 1900 },
    '2026-11-25': { entrenamientos: [{ id: 2 }, { id: 3 }], comidasCount: 1, calorias: 2000 },
  };

  test('datosSemanaPasada cuenta los días con entreno', () => {
    expect(datosSemanaPasada({ resumenPorFecha, hoy: '2026-12-02' }).diasEntreno).toBe(2);
  });

  test('el prompt omite las áreas apagadas y añade los días con entreno', () => {
    const datos = datosSemanaPasada({ resumenPorFecha, hoy: '2026-12-02' });
    const p = construirPromptExplicacionSemana(construirContextoSemana(datos, null, ['entreno', 'agua']));
    expect(p).toContain('- Días con entreno: 2 de 7.');
    expect(p).not.toContain('Estudio');
    expect(p).not.toContain('Calorías');
    expect(p).not.toContain('calorías');
  });

  test('sin entreno activo no hay línea de entreno; sin áreas, todas', () => {
    const datos = datosSemanaPasada({ resumenPorFecha, hoy: '2026-12-02' });
    expect(construirPromptExplicacionSemana(construirContextoSemana(datos, null, ['comida']))).not.toContain('Días con entreno');
    const todas = construirPromptExplicacionSemana(construirContextoSemana(datos, null));
    expect(todas).toContain('- Días con entreno: 2 de 7.');
    expect(todas).toContain('- Estudio: 20 minutos.');
    expect(todas).toContain('calorías');
  });

  test('el servicio pasa las áreas guardadas', async () => {
    __reiniciarConstanciaParaTests();
    await AsyncStorage.clear();
    await guardarAreas(['entreno']);
    const datos = datosSemanaPasada({ resumenPorFecha, hoy: '2026-12-02' });
    const pedir = jest.fn(async () => ({ explicacion: { explicacion: 'Bien.', sugerencia: 'Sigue.' } }));
    await explicarSemana({ lunes: datos.lunes, datos, pedir }).catch(() => null);
    expect(pedir.mock.calls[0][0].areasActivas).toEqual(['entreno']);
  });
});

describe('Spec 256 — CA-5 y CA-6', () => {
  test('progreso con 1RM estimado: explica el cálculo y prohíbe decir que lo levantó', () => {
    const p = construirPromptExplicacionProgreso(PROGRESO('mejor1RM'));
    expect(p).toContain('1RM estimado: un cálculo a partir del peso y las repeticiones, no un peso levantado');
    expect(p).toContain('Nunca digas que la persona levantó esa cifra');
    expect(construirPromptExplicacionProgreso(PROGRESO('pesoMaximo'))).not.toContain('no un peso levantado');
  });

  test('análisis de sesión: citar el peso de cada serie tal cual', () => {
    const p = construirPromptAnalisisSesion(SESION);
    expect(p).toContain('Si citas el peso de una serie, cítalo tal como está en los datos');
    expect(p).toContain('no digas que todas las series fueron con el mismo peso si no es así');
  });
});
