/**
 * Spec 061, CA-1: media semanal de calorías y proteínas.
 */
import { resumenSemanaNutricion } from '../src/utils/resumenNutricion';

const comida = (fecha, calorias, proteinas) => ({ id: `${fecha}-${calorias}`, fecha, calorias, proteinas });

describe('resumenSemanaNutricion', () => {
  it('semana con 3 días registrados: media de esos días, no de siete', () => {
    // Semana del lunes 2026-11-23 al domingo 2026-11-29.
    const comidas = [
      comida('2026-11-23', 1800, 120),
      comida('2026-11-23', 400, 30), // dos comidas el mismo día suman
      comida('2026-11-24', 2000, 140),
      comida('2026-11-26', 1700, 100),
    ];
    expect(resumenSemanaNutricion(comidas, '2026-11-26', '2026-11-28')).toEqual({
      dias: 3,
      mediaCalorias: 1967, // 5900 / 3 = 1966,67
      mediaProteinas: 130, // 390 / 3
      diasExcluidos: 0,
    });
  });

  it('ignora los días fuera de la semana', () => {
    const comidas = [
      comida('2026-11-22', 9999, 999), // domingo anterior
      comida('2026-11-23', 2000, 100),
      comida('2026-11-24', 1000, 50),
      comida('2026-11-30', 9999, 999), // lunes siguiente
    ];
    expect(resumenSemanaNutricion(comidas, '2026-11-25', '2026-12-05')).toEqual({
      dias: 2,
      mediaCalorias: 1500,
      mediaProteinas: 75,
      diasExcluidos: 0,
    });
  });

  it('ignora los días posteriores a hoy', () => {
    const comidas = [comida('2026-11-23', 2000, 100), comida('2026-11-24', 1000, 50), comida('2026-11-27', 5000, 500)];
    expect(resumenSemanaNutricion(comidas, '2026-11-24', '2026-11-25')).toEqual({
      dias: 2,
      mediaCalorias: 1500,
      mediaProteinas: 75,
      diasExcluidos: 0,
    });
  });

  it('una semana pasada se resume entera, de lunes a domingo', () => {
    const comidas = [comida('2026-11-16', 2000, 100), comida('2026-11-22', 1000, 50)];
    expect(resumenSemanaNutricion(comidas, '2026-11-18', '2026-11-28').dias).toBe(2);
  });

  it('cruza cambio de mes y de año', () => {
    // Semana del lunes 2026-12-28 al domingo 2027-01-03.
    const anio = [
      comida('2026-12-27', 9999, 999), // domingo anterior
      comida('2026-12-31', 2200, 110),
      comida('2027-01-02', 1800, 90),
    ];
    expect(resumenSemanaNutricion(anio, '2027-01-02', '2027-01-03')).toEqual({
      dias: 2,
      mediaCalorias: 2000,
      mediaProteinas: 100,
      diasExcluidos: 0,
    });
    // Semana del lunes 2026-03-30 al domingo 2026-04-05.
    const mes = [comida('2026-03-31', 1000, 40), comida('2026-04-02', 2000, 60), comida('2026-04-06', 9999, 999)];
    expect(resumenSemanaNutricion(mes, '2026-04-01', '2026-04-10')).toEqual({
      dias: 2,
      mediaCalorias: 1500,
      mediaProteinas: 50,
      diasExcluidos: 0,
    });
  });

  it('lee las proteínas de proteinas o de macros.proteinas', () => {
    const comidas = [
      { fecha: '2026-11-23', calorias: 1000, proteinas: 80 },
      { fecha: '2026-11-24', calorias: 1000, macros: { proteinas: 40 } },
    ];
    // Spec 258: hoy no cuenta, así que «hoy» es el día siguiente al último registrado.
    expect(resumenSemanaNutricion(comidas, '2026-11-24', '2026-11-25').mediaProteinas).toBe(60);
  });

  it('lista vacía, no lista o fechas inválidas: cero días', () => {
    const vacio = { dias: 0, mediaCalorias: 0, mediaProteinas: 0, diasExcluidos: 0 };
    expect(resumenSemanaNutricion([], '2026-11-24', '2026-11-28')).toEqual(vacio);
    expect(resumenSemanaNutricion(null, '2026-11-24', '2026-11-28')).toEqual(vacio);
    expect(resumenSemanaNutricion([comida('2026-11-24', 1, 1)], 'no-es-fecha', '2026-11-28')).toEqual(vacio);
    // Semana entera en el futuro.
    expect(resumenSemanaNutricion([comida('2026-12-08', 1, 1)], '2026-12-07', '2026-11-28')).toEqual(vacio);
  });

  it('los valores no numéricos cuentan como 0 y, sin calorías, el día queda fuera (Spec 258)', () => {
    const comidas = [
      { fecha: '2026-11-23', calorias: 'mucho', proteinas: null },
      { fecha: '2026-11-24', calorias: 2000, proteinas: '100' },
      { fecha: '2026-11-25', calorias: NaN, proteinas: undefined },
      { fecha: null, calorias: 5000, proteinas: 500 },
      null,
    ];
    expect(resumenSemanaNutricion(comidas, '2026-11-25', '2026-11-26')).toEqual({
      dias: 1,
      mediaCalorias: 2000,
      mediaProteinas: 100,
      diasExcluidos: 2,
    });
  });
});
