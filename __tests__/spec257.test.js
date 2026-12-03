/**
 * Spec 257: metas de proteína y agua realistas (peso de referencia con IMC 25 como tope).
 */
import {
  calcularMetaAgua,
  detalleMetaNutricional,
  pesoReferencia,
  resolverMetaActiva,
  resolverMetaAgua,
} from '../src/utils/metaNutricional';
import { siguienteAccion } from '../src/utils/siguienteAccion';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const HOY = new Date(2026, 11, 2);

const LUPITA = {
  sexo: 'Mujer',
  fechaNacimiento: '1993-05-10',
  alturaCm: 158,
  pesoKgActual: 76,
  objetivo: 'Definición',
  preferenciaProteina: 'auto',
  nivelActividad: 'sedentaria',
  diasEntrenoSemana: 3,
};

const NORMAL = { ...LUPITA, alturaCm: 170, pesoKgActual: 60 };

describe('CA-1: pesoReferencia', () => {
  test('acota al peso de un IMC de 25 para su estatura', () => {
    expect(pesoReferencia(LUPITA, HOY)).toBeCloseTo(25 * 1.58 ** 2, 5);
  });
  test('con IMC menor de 25 es el peso actual', () => {
    expect(pesoReferencia(NORMAL)).toBe(60);
  });
  test('en menores de 18 no hay tope: el peso actual', () => {
    const menor = { ...LUPITA, fechaNacimiento: '2010-01-01' };
    expect(pesoReferencia(menor, HOY)).toBe(76);
    expect(pesoReferencia({ ...LUPITA, fechaNacimiento: '2008-12-02' }, HOY)).toBeCloseTo(25 * 1.58 ** 2, 5);
  });
  test('sin estatura válida es el peso actual', () => {
    expect(pesoReferencia({ pesoKgActual: 76 })).toBe(76);
    expect(pesoReferencia({ pesoKgActual: 76, alturaCm: 40 })).toBe(76);
    expect(pesoReferencia({ pesoKgActual: 76, alturaCm: null })).toBe(76);
  });
});

describe('CA-2: proteína con el peso de referencia', () => {
  test('Lupita: 125 g ± 1 (antes 152)', () => {
    const d = detalleMetaNutricional(LUPITA, HOY);
    expect(Math.abs(d.proteinas - 125)).toBeLessThanOrEqual(1);
  });
  test('un perfil con IMC < 25 no cambia (2 g/kg del peso actual en Definición)', () => {
    expect(detalleMetaNutricional(NORMAL, HOY).proteinas).toBe(120);
  });
});

describe('CA-3: agua con 30 ml por kilo de referencia', () => {
  test('Lupita sedentaria y 3 días: 2000 ml', () => {
    expect(calcularMetaAgua(LUPITA)).toBe(2000);
  });
});

describe('CA-4: sugerencia de proteína según hora y kcal restantes', () => {
  const BASE = {
    perfilCompleto: true,
    hayMeta: true,
    ejerciciosHoy: 1,
    diasEntrenadosSemana: 3,
    metaSemanal: 3,
    proteinas: 40,
    metaProteinas: 125,
    aguaMl: 2000,
    metaAgua: 2000,
    comidasHoy: 3,
    kcal: 1000,
    metaKcal: 1600,
  };
  test('antes de las 21 y con kcal suficientes, sale', () => {
    // Faltan 85 g → 425 kcal; quedan 600.
    expect(siguienteAccion(BASE, 15).id).toBe('proteina');
  });
  test('a las 21 o más, no sale', () => {
    expect(siguienteAccion(BASE, 21).id).not.toBe('proteina');
  });
  test('si las kcal que quedan no alcanzan, pasa a la siguiente', () => {
    // El caso de Lupita: 1550 de 1590 kcal.
    expect(siguienteAccion({ ...BASE, kcal: 1550, metaKcal: 1590 }, 15).id).not.toBe('proteina');
  });
  test('sin meta de kcal, solo cuenta la hora', () => {
    expect(siguienteAccion({ ...BASE, metaKcal: 0 }, 15).id).toBe('proteina');
  });
});

describe('CA-5: metas propias intactas', () => {
  test('agua y nutrición guardadas a mano se respetan', () => {
    expect(resolverMetaAgua(3000, LUPITA)).toBe(3000);
    const manual = { modo: 'manual', calorias: 1800, proteinas: 152, carbohidratos: 150, grasas: 60 };
    expect(resolverMetaActiva(LUPITA, manual, HOY).proteinas).toBe(152);
  });
});
