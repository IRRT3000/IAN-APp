/**
 * Spec 258: las medias de la semana no se engañan con días a medias.
 */
import { esSinCalorias, resumenSemanaNutricion } from '../src/utils/resumenNutricion';
import { datosSemanaPasada, lineasSemanaPasada } from '../src/utils/constancia';
import { construirContextoSemana, construirPromptExplicacionSemana } from '../src/utils/explicacionSemana';

// Semana del lunes 2026-11-30 al domingo 2026-12-06.
const comida = (fecha, calorias, proteinas = 10) => ({ fecha, calorias, proteinas });

describe('CA-1: resumenSemanaNutricion solo con días completos', () => {
  test('no cuenta hoy', () => {
    const r = resumenSemanaNutricion(
      [comida('2026-11-30', 2000), comida('2026-12-01', 2200), comida('2026-12-02', 300)],
      '2026-12-02',
      '2026-12-02'
    );
    expect(r).toEqual({ dias: 2, mediaCalorias: 2100, mediaProteinas: 10, diasExcluidos: 0 });
  });

  test('si hoy es el único día con comidas no hay media', () => {
    const r = resumenSemanaNutricion([comida('2026-11-30', 500)], '2026-11-30', '2026-11-30');
    expect(r.dias).toBe(0);
  });

  test('excluye los días con alguna comida sin calorías', () => {
    const r = resumenSemanaNutricion(
      [
        comida('2026-11-30', 2000),
        comida('2026-12-01', 1800),
        comida('2026-12-01', 0, 0),
        comida('2026-12-02', 2400),
      ],
      '2026-12-01',
      '2026-12-03'
    );
    expect(r).toEqual({ dias: 2, mediaCalorias: 2200, mediaProteinas: 10, diasExcluidos: 1 });
  });

  test('con meta excluye los días por debajo del 40 %', () => {
    const comidas = [comida('2026-11-30', 2000), comida('2026-12-01', 799), comida('2026-12-02', 800)];
    const r = resumenSemanaNutricion(comidas, '2026-12-01', '2026-12-07', { metaKcal: 2000 });
    expect(r).toEqual({ dias: 2, mediaCalorias: 1400, mediaProteinas: 10, diasExcluidos: 1 });
    expect(resumenSemanaNutricion(comidas, '2026-12-01', '2026-12-07').dias).toBe(3);
  });

  test('esSinCalorias exige las cuatro cifras en 0', () => {
    expect(esSinCalorias({ calorias: 0, proteinas: 0, carbohidratos: 0, grasas: 0 })).toBe(true);
    expect(esSinCalorias({ calorias: 0, proteinas: 5, carbohidratos: 0, grasas: 0 })).toBe(false);
  });
});

describe('CA-3 y CA-4: semana pasada con umbral y días posibles', () => {
  // Hoy martes 2026-12-08: la semana pasada es del 2026-11-30 al 2026-12-06.
  const hoy = '2026-12-08';
  const resumen = {
    '2026-12-03': { comidasCount: 3, calorias: 2000 },
    '2026-12-04': { comidasCount: 3, calorias: 2200 },
    '2026-12-05': { comidasCount: 2, calorias: 1800 },
    '2026-12-06': { comidasCount: 1, calorias: 400 },
  };

  test('el día a medias no entra en la media con meta', () => {
    const d = datosSemanaPasada({ resumenPorFecha: resumen, metaKcal: 2000, hoy });
    expect(d.kcal).toEqual({ media: 2000, meta: 2000, dias: 3 });
    const sinMeta = datosSemanaPasada({ resumenPorFecha: resumen, hoy });
    expect(sinMeta.kcal.dias).toBe(4);
  });

  test('diasPosibles cuenta desde el primer registro de la app', () => {
    const d = datosSemanaPasada({ resumenPorFecha: resumen, hoy, primeraActividad: '2026-12-03' });
    expect(d.diasPosibles).toBe(4);
    expect(lineasSemanaPasada(d)[0]).toBe('Activo 4 de 4 días');
    const prompt = construirPromptExplicacionSemana(construirContextoSemana(d));
    expect(prompt).toContain('Días con algún registro: 4 de 4.');
  });

  test('sin primera actividad o si empezó antes, 7', () => {
    expect(datosSemanaPasada({ resumenPorFecha: resumen, hoy }).diasPosibles).toBe(7);
    const antes = datosSemanaPasada({ resumenPorFecha: resumen, hoy, primeraActividad: '2026-10-01' });
    expect(antes.diasPosibles).toBe(7);
    expect(lineasSemanaPasada(antes)[0]).toBe('Activo 4 de 7 días');
  });
});
