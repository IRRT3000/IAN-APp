// Spec 127: las funciones de IA no muestran fechas «AAAA-MM-DD»; se leen como «domingo 29 de noviembre».
import { fechaLegibleIA, humanizarFechasISO } from '../src/utils/dateUtilsLocal';
import { construirPromptAnalisisSesion, validarAnalisisSesion } from '../src/utils/analisisSesion';
import { construirPromptExplicacionProgreso, validarExplicacionProgreso } from '../src/utils/explicacionProgreso';
import { construirPromptResumenDia, validarResumenDia } from '../src/utils/resumenDiaIA';

const ISO = /\d{4}-\d{2}-\d{2}/;
const HOY = '2026-12-01';

describe('Spec 127 — helpers', () => {
  test('fechaLegibleIA da día de la semana, día y mes; el año solo si no es el actual', () => {
    expect(fechaLegibleIA('2026-11-29', HOY)).toBe('domingo 29 de noviembre');
    expect(fechaLegibleIA('2026-12-01', HOY)).toBe('martes 1 de diciembre');
    expect(fechaLegibleIA('2025-11-29', HOY)).toBe('sábado 29 de noviembre de 2025');
  });

  test('fechaLegibleIA deja igual lo que no es una fecha válida', () => {
    expect(fechaLegibleIA('2026-13-45', HOY)).toBe('2026-13-45');
    expect(fechaLegibleIA('2026-02-30', HOY)).toBe('2026-02-30');
    expect(fechaLegibleIA('ayer', HOY)).toBe('ayer');
    expect(fechaLegibleIA(undefined, HOY)).toBeUndefined();
  });

  test('humanizarFechasISO cambia solo las fechas válidas y completas', () => {
    expect(humanizarFechasISO('Subiste de peso respecto al 2026-11-29 y al 2026-11-22.', HOY)).toBe(
      'Subiste de peso respecto al domingo 29 de noviembre y al domingo 22 de noviembre.'
    );
    expect(humanizarFechasISO('Raro: 2026-13-45, 12026-11-29 y 2026-11-299.', HOY)).toBe('Raro: 2026-13-45, 12026-11-29 y 2026-11-299.');
    expect(humanizarFechasISO('Sin fechas aquí.', HOY)).toBe('Sin fechas aquí.');
    expect(humanizarFechasISO(null, HOY)).toBeNull();
  });
});

describe('Spec 127 — prompts sin fechas técnicas (CA-1)', () => {
  test('análisis de la sesión', () => {
    const prompt = construirPromptAnalisisSesion({
      fecha: '2026-11-29', totalSeries: 2, volumen: 1600,
      ejercicios: [{ nombre: 'Sentadilla', series: [{ peso: 80, reps: 10 }, { peso: 80, reps: 10 }], ultimaVez: { fecha: '2026-11-22', series: [{ peso: 75, reps: 10 }] }, recordPrevio: null, esRecord: false }],
    });
    expect(prompt).not.toMatch(ISO);
    expect(prompt).toContain('domingo 29 de noviembre');
    expect(prompt).toContain('domingo 22 de noviembre');
    expect(prompt).toContain('nunca en formato AAAA-MM-DD');
  });

  test('explicar mi progreso', () => {
    const prompt = construirPromptExplicacionProgreso({
      ejercicio: 'Sentadilla', metrica: 'pesoMaximo', agrupado: null,
      puntos: [{ fecha: '2026-11-22', valor: 75 }, { fecha: '2026-11-29', valor: 80 }],
    });
    expect(prompt).not.toMatch(ISO);
    expect(prompt).toContain('domingo 29 de noviembre');
    expect(prompt).toContain('nunca en formato AAAA-MM-DD');
  });

  test('resumen del día', () => {
    const prompt = construirPromptResumenDia({ fecha: '2026-11-29', registrosEntreno: 0, kcal: 0, aguaMl: 0, suenoHoras: 0, minutosEstudio: 0, animo: null });
    expect(prompt).not.toMatch(ISO);
    expect(prompt).toContain('domingo 29 de noviembre');
    expect(prompt).toContain('nunca en formato AAAA-MM-DD');
  });
});

describe('Spec 127 — red de seguridad en las respuestas (CA-2)', () => {
  test('análisis de la sesión', () => {
    const r = validarAnalisisSesion(
      { resumen: 'Subiste de peso respecto al 2026-11-29.', puntos: ['Igualaste lo del 2026-11-22.'], sugerencia: { ejercicio: 'Sentadilla', texto: 'Repite lo del 2026-11-29.' } },
      ['Sentadilla']
    );
    expect(JSON.stringify(r)).not.toMatch(ISO);
    expect(r.resumen).toContain('domingo 29 de noviembre');
  });

  test('explicar mi progreso', () => {
    const r = validarExplicacionProgreso({ resumen: 'Desde el 2026-11-22 subiste.', consejo: 'Sigue como el 2026-11-29.' });
    expect(JSON.stringify(r)).not.toMatch(ISO);
  });

  test('resumen del día', () => {
    const r = validarResumenDia({ resumen: 'Hoy, 2026-11-29, entrenaste.', animo: 'Bien.' });
    expect(JSON.stringify(r)).not.toMatch(ISO);
  });
});
