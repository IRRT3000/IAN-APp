// Spec 147: red general de fechas legibles en todas las respuestas de la IA.
import { fechaLegibleIA, humanizarFechasEnRespuesta } from '../src/utils/dateUtilsLocal';

const HOY = '2026-12-01';

describe('Spec 147 — fecha sin día de la semana', () => {
  test('la fecha de nacimiento va con año y sin día de la semana', () => {
    expect(fechaLegibleIA('2010-11-26', HOY, { diaSemana: false })).toBe('26 de noviembre de 2010');
    expect(fechaLegibleIA('01/11/2025', HOY, { diaSemana: false })).toBe('01/11/2025');
  });
});

describe('Spec 147 — humanizarFechasEnRespuesta', () => {
  test('cambia fechas en textos a cualquier profundidad', () => {
    const r = humanizarFechasEnRespuesta(
      { resumen: 'Desde el 2026-11-22 bajaste.', puntos: ['El 2026-11-29 subiste.'], detalle: { nota: ['Igual que el 2026-11-29'] } },
      HOY
    );
    expect(r).toEqual({
      resumen: 'Desde el domingo 22 de noviembre bajaste.',
      puntos: ['El domingo 29 de noviembre subiste.'],
      detalle: { nota: ['Igual que el domingo 29 de noviembre'] },
    });
  });

  test('no toca claves de fecha ni ecos del usuario, ni valores que no son texto', () => {
    const entrada = {
      fecha: '2026-11-29', fechaInicio: '2026-11-01', materia: 'Examen 2026-12-05', tema: '2026-12-05', ejercicio: 'Sentadilla 2026', nombre: 'Plan 2026-12-05',
      n: 3, ok: true, nada: null,
    };
    expect(humanizarFechasEnRespuesta(entrada, HOY)).toEqual(entrada);
  });

  test('no muta la entrada y nunca lanza', () => {
    const entrada = { resumen: 'El 2026-11-29.' };
    humanizarFechasEnRespuesta(entrada, HOY);
    expect(entrada.resumen).toBe('El 2026-11-29.');
    const ciclo = { a: 'x' }; ciclo.yo = ciclo;
    expect(() => humanizarFechasEnRespuesta(ciclo, HOY)).not.toThrow();
    expect(humanizarFechasEnRespuesta(undefined, HOY)).toBeUndefined();
    const fecha = new Date(2026, 0, 1);
    expect(humanizarFechasEnRespuesta(fecha, HOY)).toBe(fecha);
  });
});
