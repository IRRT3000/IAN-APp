/**
 * Spec 255: la IA de fotos dice cuando la foto no sirve y mira la semana.
 */
import fs from 'fs';
import {
  analizarCambioFisicoConGemini,
  compararCambioFisicoConGemini,
  construirPromptCambioFisico,
  clasificarFallo,
  __reiniciarEstadoGeminiParaTests,
} from '../src/services/gemini';
import { resumenSemanaParaIA, textoSemanaIA } from '../src/utils/resumenSemanaIA';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('../src/services/apiKeyStorage', () => ({
  ...jest.requireActual('../src/services/apiKeyStorage'),
  cargarApiKeyGemini: async () => 'CLAVE_DE_PRUEBA_1234567890abcdef',
}));

const FOTO = 'QUJD';
const ok = (objeto) => ({
  ok: true,
  status: 200,
  json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(objeto) }] } }] }),
});
const entorno = { ahora: () => 0, esperar: async () => {}, aleatorio: () => 0.5 };
const promptDe = (llamada) => JSON.parse(llamada[1].body).contents[0].parts.find((p) => p.text).text;

beforeEach(() => {
  __reiniciarEstadoGeminiParaTests();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe('CA-1 y CA-2: foto no válida', () => {
  test('fotoValida false lanza el mensaje y no prueba otro modelo', async () => {
    global.fetch = jest.fn().mockResolvedValue(
      ok({ fotoValida: false, motivoFoto: 'Es un dibujo de un torso.', veredicto: 0, resumenSimple: '' })
    );
    const promesa = analizarCambioFisicoConGemini([FOTO], {}, { entorno });
    await expect(promesa).rejects.toMatchObject({
      status: 'FOTO_NO_VALIDA',
      message:
        'Esta foto no sirve para analizar tu físico: Es un dibujo de un torso. Usa una foto real, de cuerpo entero y con buena luz.',
    });
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test('sin motivo, sin los dos puntos; motivo recortado a 160', async () => {
    global.fetch = jest.fn().mockResolvedValueOnce(ok({ fotoValida: false, motivoFoto: '' }));
    await expect(analizarCambioFisicoConGemini([FOTO], {}, { entorno })).rejects.toThrow(
      'Esta foto no sirve para analizar tu físico. Usa una foto real, de cuerpo entero y con buena luz.'
    );
    global.fetch = jest.fn().mockResolvedValueOnce(ok({ fotoValida: false, motivoFoto: 'x'.repeat(300) }));
    await expect(analizarCambioFisicoConGemini([FOTO], {}, { entorno })).rejects.toThrow(
      `físico: ${'x'.repeat(160)}. Usa`
    );
  });

  test('clasificarFallo reconoce FOTO_NO_VALIDA', () => {
    expect(clasificarFallo({ status: 'FOTO_NO_VALIDA' })).toBe('FOTO_NO_VALIDA');
  });

  test('el prompt pide fotoValida y motivoFoto', () => {
    const p = construirPromptCambioFisico({}, 1);
    expect(p).toContain('"fotoValida": true');
    expect(p).toContain('"motivoFoto"');
  });

  test('CA-2: tras el error el hook no guarda ni copia fotos (persistir y guardar van después del análisis)', () => {
    const fuente = fs.readFileSync('src/components/cambioFisico/useAccionesCambioFisico.js', 'utf8');
    const analisis = fuente.indexOf('await analizarCambioFisicoConGemini(');
    expect(analisis).toBeGreaterThan(0);
    expect(fuente.indexOf("persistirFoto(uri, 'fisico')")).toBeGreaterThan(analisis);
    expect(fuente.indexOf('await guardarCambioFisico(nuevoRegistro)')).toBeGreaterThan(analisis);
  });
});

describe('CA-3: comida por foto', () => {
  test('dibujos, ilustraciones e imágenes generadas cuentan como «No se ve comida en la foto»', () => {
    const fuente = fs.readFileSync('src/services/gemini.js', 'utf8');
    expect(fuente).toMatch(/es un dibujo, una ilustración o una imagen generada en lugar de una foto real, devuelve "nombre": "No se ve comida en la foto"/);
  });
});

describe('CA-4: resumenSemanaParaIA', () => {
  test('cuenta los 7 días previos sin hoy', () => {
    const comidas = [
      { fecha: '2026-12-02', calorias: 900 }, // hoy: no cuenta
      { fecha: '2026-12-01', calorias: 1000 },
      { fecha: '2026-12-01', calorias: 500 },
      { fecha: '2026-11-28', calorias: 2500 },
      { fecha: '2026-11-25', calorias: 3000 }, // 7 días antes: entra
      { fecha: '2026-11-24', calorias: 9999 }, // fuera
    ];
    const entrenamientos = [
      { fecha: '2026-12-01', ejercicio: 'Sentadilla' },
      { fecha: '2026-12-01', tipo: 'cardio' },
      { fecha: '2026-11-30', tipo: 'cardio' },
      { fecha: '2026-12-02', ejercicio: 'Press' },
    ];
    expect(resumenSemanaParaIA({ comidas, entrenamientos, fechaHoy: '2026-12-02' })).toEqual({
      diasConComida: 3,
      kcalMedia: Math.round((1500 + 2500 + 3000) / 3),
      diasConEntreno: 2,
    });
  });

  test('sin datos, todo en 0', () => {
    expect(resumenSemanaParaIA({ fechaHoy: '2026-12-02' })).toEqual({
      diasConComida: 0,
      kcalMedia: 0,
      diasConEntreno: 0,
    });
  });
});

describe('CA-5: bloque de la semana', () => {
  const semana = { diasConComida: 6, kcalMedia: 2100, diasConEntreno: 4 };

  test('el prompt del físico incluye la semana y la regla 4 nueva', () => {
    const p = construirPromptCambioFisico({ semana, fechaHoy: '2026-12-02' }, 1);
    expect(p).toContain('ÚLTIMOS 7 DÍAS (sin hoy)');
    expect(p).toContain(textoSemanaIA(semana));
    expect(p).toMatch(/4\. Redacta un "balanceDelDia".*constancia de la semana.*no es una falta \(puede ser temprano\)/);
  });

  test('el prompt de comparación incluye el mismo bloque', async () => {
    global.fetch = jest.fn().mockResolvedValue(ok({ evolucion: 'Mejor.', recomendacionesOptimizacion: ['a'] }));
    await compararCambioFisicoConGemini(
      {
        registroActual: { fecha: '2026-12-02', pesoKg: 70 },
        registroAnterior: { fecha: '2026-11-20', pesoKg: 71 },
        perfilUsuario: {},
        semana,
      },
      { entorno }
    );
    const p = promptDe(global.fetch.mock.calls[0]);
    expect(p).toContain('ÚLTIMOS 7 DÍAS (sin hoy)');
    expect(p).toContain(textoSemanaIA(semana));
  });
});
