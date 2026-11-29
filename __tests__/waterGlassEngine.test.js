import { calcularAreasDia, calcularScoreVaso, obtenerNivelColor, PALETA_NIVELES_VASO } from '../src/utils/waterGlassEngine';

describe('calcularScoreVaso', () => {
  test('dia vacio vale 0', () => {
    expect(calcularScoreVaso({})).toBe(0);
    expect(calcularScoreVaso()).toBe(0);
    expect(calcularScoreVaso(null)).toBe(0);
  });

  test('las comidas aportan hasta 0.5 y no pasan de 3', () => {
    expect(calcularScoreVaso({ comidasCount: 1 })).toBe(0.17);
    expect(calcularScoreVaso({ comidasCount: 3 })).toBe(0.5);
    expect(calcularScoreVaso({ comidasCount: 9 })).toBe(0.5);
  });

  test('entrenar o descansar aporta 0.5 y no se suman entre si', () => {
    expect(calcularScoreVaso({ hasWorkout: true })).toBe(0.5);
    expect(calcularScoreVaso({ isRestDay: true })).toBe(0.5);
    expect(calcularScoreVaso({ hasWorkout: true, isRestDay: true })).toBe(0.5);
  });

  test('dia completo vale 1', () => {
    expect(calcularScoreVaso({ comidasCount: 3, hasWorkout: true })).toBe(1);
  });

  test('ignora valores invalidos', () => {
    expect(calcularScoreVaso({ comidasCount: -2 })).toBe(0);
    expect(calcularScoreVaso({ comidasCount: 'abc' })).toBe(0);
  });
});

describe('obtenerNivelColor', () => {
  test('respeta los umbrales 0 / 0.35 / 0.65 / 1', () => {
    expect(obtenerNivelColor(0)).toBe(0);
    expect(obtenerNivelColor(0.17)).toBe(1);
    expect(obtenerNivelColor(0.35)).toBe(1);
    expect(obtenerNivelColor(0.36)).toBe(2);
    expect(obtenerNivelColor(0.65)).toBe(2);
    expect(obtenerNivelColor(0.66)).toBe(3);
    expect(obtenerNivelColor(0.99)).toBe(3);
    expect(obtenerNivelColor(1)).toBe(4);
  });

  test('entradas no numericas caen al nivel 0', () => {
    expect(obtenerNivelColor(undefined)).toBe(0);
    expect(obtenerNivelColor('x')).toBe(0);
  });

  test('cada nivel tiene entrada en la paleta', () => {
    for (const nivel of [0, 1, 2, 3, 4]) expect(PALETA_NIVELES_VASO[nivel]).toBeDefined();
  });
});

describe('Spec 077: cuatro áreas (CA-1)', () => {
  const TODO = { aguaCuenta: true, estudioCuenta: true, metaAgua: 2000, metaKcal: 2000 };

  test('las 4 áreas dan 1 y cada una sola da 0,25', () => {
    const lleno = { hasWorkout: true, comidasCount: 3, aguaMl: 2000, minutosEstudio: 30 };
    expect(calcularScoreVaso(lleno, TODO)).toBe(1);
    expect(calcularScoreVaso({ hasWorkout: true }, TODO)).toBe(0.25);
    expect(calcularScoreVaso({ comidasCount: 3 }, TODO)).toBe(0.25);
    expect(calcularScoreVaso({ aguaMl: 2000 }, TODO)).toBe(0.25);
    expect(calcularScoreVaso({ minutosEstudio: 10 }, TODO)).toBe(0.25);
    expect(obtenerNivelColor(calcularScoreVaso({ hasWorkout: true, minutosEstudio: 5 }, TODO))).toBe(2);
  });

  test('el agua a la mitad de la meta aporta 0,125', () => {
    expect(calcularAreasDia({ aguaMl: 1000 }, TODO).agua).toBe(0.5);
    expect(calcularScoreVaso({ aguaMl: 1000 }, TODO)).toBe(0.13);
    expect(calcularAreasDia({ aguaMl: 9000 }, TODO).agua).toBe(1);
  });

  test('las kcal al 90 % de la meta cuentan como comida completa', () => {
    expect(calcularAreasDia({ comidasCount: 1, calorias: 1800 }, TODO).comida).toBe(1);
    expect(calcularAreasDia({ comidasCount: 1, calorias: 1000 }, TODO).comida).toBe(0.5);
    // Sin meta de kcal solo cuentan las comidas.
    expect(calcularAreasDia({ comidasCount: 1, calorias: 1800 }, { ...TODO, metaKcal: null }).comida).toBeCloseTo(1 / 3);
  });

  test('sin agua ni estudio que cuenten, entreno y comida valen 50 % como antes', () => {
    expect(calcularScoreVaso({ hasWorkout: true, aguaMl: 3000, minutosEstudio: 60 })).toBe(0.5);
    expect(calcularAreasDia({ aguaMl: 3000 })).toMatchObject({ agua: null, estudio: null });
  });

  test('metas y entradas inválidas valen 0', () => {
    for (const meta of [0, -5, NaN, 'x']) {
      expect(calcularAreasDia({ calorias: 1500, aguaMl: 500 }, { ...TODO, metaKcal: meta }).comida).toBe(0);
      expect(calcularAreasDia({ aguaMl: 500 }, { ...TODO, metaAgua: meta }).agua).toBeNull();
    }
    expect(calcularScoreVaso({ aguaMl: -100, minutosEstudio: 'x', calorias: -3 }, TODO)).toBe(0);
  });
});

describe('Spec 077: paleta desde los tokens (CA-5)', () => {
  test('fondo, borde y texto de los 5 niveles', () => {
    const { TOKENS } = require('../src/theme/tokens');
    for (const n of [0, 1, 2, 3, 4]) {
      const t = TOKENS.colors.heatmap[`level${n}`];
      // Spec 110 (RF-5): con actividad (nivel ≥ 1) el borde es `bordeActividad`.
      const borde = n >= 1 ? TOKENS.colors.heatmap.bordeActividad : t.border;
      expect(PALETA_NIVELES_VASO[n]).toMatchObject({ fondo: t.bg, borde, texto: t.text });
    }
  });
});
