/**
 * Spec 069: metas con actividad, días, ritmo, proteína y % de grasa (CA-1, CA-2 y CA-3).
 */
import {
  calcularMetaAgua,
  calcularMetaNutricional,
  detalleMetaNutricional,
  ritmoPorDefecto,
  ritmosPermitidos,
} from '../src/utils/metaNutricional';
import { metaAguaMasCercana } from '../src/utils/metaAgua';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const HOY = new Date(2026, 10, 28);

const ADULTO = {
  sexo: 'Hombre',
  fechaNacimiento: '1996-01-15', // 30 años
  alturaCm: 180,
  pesoKgActual: 80,
  objetivo: 'Definición',
  nivelActividad: 'ligera',
  diasEntrenoSemana: 4,
  ritmoKgSemana: 0.5,
  preferenciaProteina: 'auto',
};

describe('CA-1: caso a mano y límites de adulto', () => {
  test('hombre 30 años, 80 kg, 180 cm, ligera, 4 días, Definición 0,5', () => {
    const d = detalleMetaNutricional(ADULTO, HOY);
    expect(d.basal).toBe(1780);
    expect(d.factor).toBe(1.5);
    expect(d.gasto).toBe(2670);
    expect(d.calorias).toBe(2120);
    expect(d.proteinas).toBe(160);
    expect(d.grasas).toBe(59);
    expect(d.carbohidratos).toBe(238);
    expect(d.ajuste).toBe(-550);
    expect(d.menor).toBe(false);
    expect(calcularMetaAgua(ADULTO)).toBe(2500); // Spec 257: 30 ml/kg
  });

  test('Katch-McArdle con % de grasa', () => {
    const d = detalleMetaNutricional({ ...ADULTO, porcentajeGrasa: 20 }, HOY);
    // 370 + 21,6 × 64 = 1752,4
    expect(d.basal).toBe(1752);
  });

  test('el déficit no pasa del 25 % del gasto', () => {
    const pequeno = { ...ADULTO, pesoKgActual: 55, alturaCm: 160, nivelActividad: 'sedentaria', diasEntrenoSemana: 0, ritmoKgSemana: 0.75 };
    const d = detalleMetaNutricional(pequeno, HOY);
    expect(d.gasto - d.calorias).toBeLessThanOrEqual(Math.ceil(d.gasto * 0.25) + 5);
  });

  test('piso de 1200 kcal para mujer (o el gasto, si es menor) y nunca por debajo del basal', () => {
    const mujer = {
      ...ADULTO,
      sexo: 'Mujer',
      pesoKgActual: 45,
      alturaCm: 150,
      fechaNacimiento: '1960-01-01',
      nivelActividad: 'sedentaria',
      diasEntrenoSemana: 0,
      ritmoKgSemana: 0.75,
    };
    const d = detalleMetaNutricional(mujer, HOY);
    expect(d.calorias).toBeGreaterThanOrEqual(Math.min(1200, d.gasto) - 5);
    expect(d.calorias).toBeGreaterThanOrEqual(d.basal - 5);
    expect(d.calorias).toBeLessThanOrEqual(d.gasto + 5);
  });

  test('agua: opción de 500 en 500 más cercana, entre 1500 y 3500', () => {
    expect(metaAguaMasCercana(3086)).toBe(3000);
    expect(metaAguaMasCercana(900)).toBe(1500);
    expect(metaAguaMasCercana(5000)).toBe(3500);
    expect(calcularMetaAgua({ pesoKgActual: 60, diasEntrenoSemana: 0, nivelActividad: 'muy_activa' })).toBe(2500);
  });
});

describe('CA-2: menores de 18', () => {
  const MENOR = { ...ADULTO, fechaNacimiento: '2010-11-26', pesoKgActual: 74, alturaCm: 182 };

  test('el déficit no pasa del 10 % del gasto, aunque el ritmo pida más', () => {
    for (const ritmo of [0.25, 0.5, 0.75, undefined]) {
      const d = detalleMetaNutricional({ ...MENOR, ritmoKgSemana: ritmo }, HOY);
      expect(d.menor).toBe(true);
      expect(d.calorias).toBeGreaterThanOrEqual(Math.floor((d.gasto * 0.9) / 10) * 10);
    }
  });

  test('el superávit tampoco pasa del 10 %', () => {
    const d = detalleMetaNutricional({ ...MENOR, objetivo: 'Volumen', ritmoKgSemana: 0.5 }, HOY);
    expect(d.calorias - d.gasto).toBeLessThanOrEqual(Math.ceil(d.gasto * 0.1) + 5);
  });

  test('solo se ofrece 0,25 kg/semana', () => {
    expect(ritmosPermitidos('Definición', true)).toEqual([0.25]);
    expect(ritmosPermitidos('Volumen', true)).toEqual([0.25]);
    expect(ritmoPorDefecto('Definición', true)).toBe(0.25);
    expect(ritmosPermitidos('Definición', false)).toEqual([0.25, 0.5, 0.75]);
    expect(ritmoPorDefecto('Definición', false)).toBe(0.5);
    expect(ritmosPermitidos('Mantenimiento', false)).toEqual([]);
    expect(ritmoPorDefecto('Recomposición', false)).toBeNull();
  });
});

describe('CA-3: un perfil antiguo da los números de la Spec 028', () => {
  // Copia literal de la fórmula de la Spec 028.
  const AJUSTE = { Mantenimiento: 0, Volumen: 0.1, 'Definición': -0.2, 'Recomposición': -0.1 };
  const formula028 = (p, edad) => {
    const basal = Math.round(10 * p.pesoKgActual + 6.25 * p.alturaCm - 5 * edad + (p.sexo === 'Mujer' ? -161 : 5));
    const gasto = Math.round(basal * 1.55);
    const calorias = Math.round((gasto * (1 + AJUSTE[p.objetivo])) / 10) * 10;
    // Spec 257: proteína con el peso de referencia (IMC 25 como tope).
    const proteinas = Math.round(Math.min(p.pesoKgActual, 25 * (p.alturaCm / 100) ** 2) * 2);
    const kcalGrasa = calorias * 0.25;
    return {
      calorias,
      proteinas,
      carbohidratos: Math.max(0, Math.round((calorias - proteinas * 4 - kcalGrasa) / 4)),
      grasas: Math.round(kcalGrasa / 9),
      basal,
      gasto,
    };
  };

  test.each([
    [{ sexo: 'Hombre', fechaNacimiento: '1996-01-15', alturaCm: 180, pesoKgActual: 80, objetivo: 'Mantenimiento' }, 30],
    [{ sexo: 'Mujer', fechaNacimiento: '1990-06-01', alturaCm: 160, pesoKgActual: 55, objetivo: 'Definición' }, 36],
    [{ sexo: 'Hombre', fechaNacimiento: '1980-03-10', alturaCm: 175, pesoKgActual: 95, objetivo: 'Volumen' }, 46],
    [{ sexo: 'Mujer', fechaNacimiento: '2000-12-01', alturaCm: 168, pesoKgActual: 62, objetivo: 'Recomposición' }, 25],
  ])('perfil %#', (perfil, edad) => {
    expect(calcularMetaNutricional(perfil, HOY)).toEqual(formula028(perfil, edad));
  });

  test('un perfil cargado con los 5 campos en null (como lo devuelve cargarPerfilUsuario) da lo mismo', () => {
    const perfil = { sexo: 'Hombre', fechaNacimiento: '1996-01-15', alturaCm: 180, pesoKgActual: 80, objetivo: 'Mantenimiento' };
    const conNulls = { ...perfil, nivelActividad: null, diasEntrenoSemana: null, ritmoKgSemana: null, preferenciaProteina: null, porcentajeGrasa: null };
    expect(calcularMetaNutricional(conNulls, HOY)).toEqual(formula028(perfil, 30));
    expect(calcularMetaAgua(conNulls)).toBe(calcularMetaAgua({ ...perfil, diasEntrenoSemana: 3 }));
  });

  test('perfil extremo: actúa el piso de 1200 kcal', () => {
    const extremo = { sexo: 'Mujer', fechaNacimiento: '1966-01-01', alturaCm: 150, pesoKgActual: 42, objetivo: 'Definición' };
    expect(formula028(extremo, 60).calorias).toBeLessThan(1200);
    expect(calcularMetaNutricional(extremo, HOY).calorias).toBe(1200);
  });
});
