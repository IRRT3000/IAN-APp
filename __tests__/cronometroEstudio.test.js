/**
 * Cronómetro de estudio, lógica pura (Spec 100, CA-6, CA-11 y CA-12).
 */
import fs from 'fs';
import path from 'path';
import {
  TOPE_MS,
  aplicarTope,
  alcanzoTope,
  formatearCronometro,
  iniciarCronometro,
  leerEstadoCronometro,
  minutosDeCronometro,
  pausarCronometro,
  reanudarCronometro,
  textoCronometroLeido,
  transcurridoMs,
} from '../src/utils/cronometroEstudio';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(() => ({ play: jest.fn(), seekTo: jest.fn(), volume: 1 })),
  setAudioModeAsync: jest.fn(async () => {}),
}));

const S = 1000;
const MIN = 60 * S;

describe('CA-6: marcas de hora', () => {
  const t0 = new Date(2026, 10, 29, 10, 0, 0).getTime();

  test('iniciar, consultar, pausar y reanudar', () => {
    const e = iniciarCronometro(t0);
    expect(e).toEqual({ version: 1, fechaInicio: '2026-11-29', desdeMs: t0, acumuladoMs: 0 });
    expect(transcurridoMs(e, t0 + 125 * S)).toBe(125000);

    const p = pausarCronometro(e, t0 + 125 * S);
    expect(p.desdeMs).toBeNull();
    expect(transcurridoMs(p, t0 + 600 * S)).toBe(125000);

    const r = reanudarCronometro(p, t0 + 600 * S);
    expect(transcurridoMs(r, t0 + 660 * S)).toBe(185000);
    // Inmutable: el estado anterior no cambia.
    expect(p.desdeMs).toBeNull();
    expect(e.acumuladoMs).toBe(0);
  });

  test('con un reloj que retrocede no baja del acumulado', () => {
    const r = { version: 1, fechaInicio: '2026-11-29', desdeMs: t0, acumuladoMs: 50 * S };
    expect(transcurridoMs(r, t0 - 3600 * S)).toBe(50 * S);
    expect(pausarCronometro(r, t0 - 10 * S).acumuladoMs).toBe(50 * S);
  });

  test('tope: se acota a 720 min y en el tope no se reanuda', () => {
    const e = iniciarCronometro(t0);
    expect(transcurridoMs(e, t0 + 800 * MIN)).toBe(TOPE_MS);
    expect(alcanzoTope(e, t0 + 721 * MIN)).toBe(true);
    const topado = aplicarTope(e);
    expect(topado).toEqual({ ...e, desdeMs: null, acumuladoMs: TOPE_MS });
    expect(reanudarCronometro(topado, t0 + 900 * MIN)).toBe(topado);
  });

  test('minutosDeCronometro redondea al más cercano, de 1 a 720', () => {
    expect(minutosDeCronometro(20 * S)).toBe(1);
    expect(minutosDeCronometro(89 * S)).toBe(1);
    expect(minutosDeCronometro(90 * S)).toBe(2);
    expect(minutosDeCronometro(44 * MIN + 29 * S)).toBe(44);
    expect(minutosDeCronometro(800 * MIN)).toBe(720);
  });

  test('formatearCronometro', () => {
    expect(formatearCronometro(0)).toBe('00:00');
    expect(formatearCronometro(307 * S)).toBe('05:07');
    expect(formatearCronometro(3723 * S)).toBe('1:02:03');
    expect(formatearCronometro(TOPE_MS)).toBe('12:00:00');
  });

  test('textoCronometroLeido va por minutos', () => {
    expect(textoCronometroLeido(30 * S)).toBe('menos de un minuto');
    expect(textoCronometroLeido(12 * MIN + 59 * S)).toBe('12 minutos');
    expect(textoCronometroLeido(65 * MIN)).toBe('1 hora y 5 minutos');
    expect(textoCronometroLeido(119 * S)).toBe('1 minuto');
    expect(textoCronometroLeido(120 * S)).toBe('2 minutos');
    expect(textoCronometroLeido(120 * MIN, true)).toBe('2 horas, en pausa');
  });

  describe('leerEstadoCronometro', () => {
    const hoy = '2026-11-29';
    const ahora = t0;
    const valido = { version: 1, fechaInicio: hoy, desdeMs: t0 - 5 * MIN, acumuladoMs: 0 };

    test('acepta un estado válido, en marcha o en pausa', () => {
      expect(leerEstadoCronometro(JSON.stringify(valido), hoy, ahora)).toEqual(valido);
      const pausa = { ...valido, desdeMs: null, acumuladoMs: 10 * MIN };
      expect(leerEstadoCronometro(JSON.stringify(pausa), hoy, ahora)).toEqual(pausa);
    });

    test('rechaza JSON corrupto, desdeMs NaN, acumulado negativo y fechas malas o futuras', () => {
      expect(leerEstadoCronometro('{no es json', hoy, ahora)).toBeNull();
      expect(leerEstadoCronometro('null', hoy, ahora)).toBeNull();
      expect(leerEstadoCronometro({ ...valido, desdeMs: NaN }, hoy, ahora)).toBeNull();
      expect(leerEstadoCronometro(JSON.stringify({ ...valido, desdeMs: 'x' }), hoy, ahora)).toBeNull();
      expect(leerEstadoCronometro(JSON.stringify({ ...valido, acumuladoMs: -1 }), hoy, ahora)).toBeNull();
      expect(leerEstadoCronometro(JSON.stringify({ ...valido, fechaInicio: '2026-11-31' }), hoy, ahora)).toBeNull();
      expect(leerEstadoCronometro(JSON.stringify({ ...valido, fechaInicio: '29/11/2026' }), hoy, ahora)).toBeNull();
      expect(leerEstadoCronometro(JSON.stringify({ ...valido, fechaInicio: '2026-12-01' }), hoy, ahora)).toBeNull();
      expect(leerEstadoCronometro(JSON.stringify({ ...valido, version: 2 }), hoy, ahora)).toBeNull();
    });

    test('acota acumulado al tope, desdeMs futuro a ahora y acepta un día de margen', () => {
      expect(leerEstadoCronometro({ ...valido, desdeMs: null, acumuladoMs: TOPE_MS * 2 }, hoy, ahora).acumuladoMs).toBe(TOPE_MS);
      expect(leerEstadoCronometro({ ...valido, desdeMs: ahora + 9 * MIN }, hoy, ahora).desdeMs).toBe(ahora);
      expect(leerEstadoCronometro({ ...valido, fechaInicio: '2026-11-30' }, hoy, ahora)).not.toBeNull();
      // Fin de mes: el día siguiente se calcula con fecha local.
      expect(leerEstadoCronometro({ ...valido, fechaInicio: '2026-12-01' }, '2026-11-30', ahora)).not.toBeNull();
    });
  });
});

describe('CA-11: fechas locales', () => {
  const quitarComentarios = (texto) => texto.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  test.each([
    'src/utils/cronometroEstudio.js',
    'src/services/cronometroEstudioStorage.js',
    'src/utils/useCronometroEstudio.js',
    'src/components/estudio/BarraCronometroEstudio.jsx',
  ])('%s no usa toISOString ni new Date con texto', (relativo) => {
    const codigo = quitarComentarios(fs.readFileSync(path.resolve(relativo), 'utf8'));
    expect(codigo).not.toMatch(/toISOString/);
    expect(codigo).not.toMatch(/new Date\('/);
    expect(codigo).not.toMatch(/new Date\("/);
  });
});

describe('CA-12: fuera del respaldo', () => {
  test('la clave del cronómetro no es una clave permitida', () => {
    const { esClavePermitida } = require('../src/services/respaldo');
    const { CLAVE_CRONOMETRO_ESTUDIO } = require('../src/services/cronometroEstudioStorage');
    expect(CLAVE_CRONOMETRO_ESTUDIO).toBe('@fitness_tracker_cronometro_estudio_v1');
    expect(esClavePermitida(CLAVE_CRONOMETRO_ESTUDIO)).toBe(false);
    expect(esClavePermitida(CLAVE_CRONOMETRO_ESTUDIO, { incluirFotos: true })).toBe(false);
  });
});
