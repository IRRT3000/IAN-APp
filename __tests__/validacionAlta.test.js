/**
 * Spec 095, CA-5: validación pura de los datos del alta (utils/validacionAlta.js).
 */
import {
  edadEnAnios,
  fechaISOoNull,
  partesFechaISO,
  validarEdadAlta,
  validarFechaAlta,
  validarMedidasAlta,
} from '../src/utils/validacionAlta';

const ANIO = 2026;
const HOY = '2026-11-23';
const NACIMIENTO = { anioMin: ANIO - 100, anioMax: ANIO - 10, hoyISO: HOY, nombre: 'nacimiento' };
const INICIO = { anioMin: 1950, anioMax: ANIO, hoyISO: HOY, nombre: 'inicio' };

describe('validarFechaAlta', () => {
  test.each([
    ['31/04 da error', { dia: 31, mes: 4, anio: 1990 }, 'Abril tiene 30 días.', { dia: true }],
    ['29/02/2023 da error', { dia: 29, mes: 2, anio: 2003 }, 'Febrero de 2003 tiene 28 días.', { dia: true }],
    ['año 1900 da error', { dia: 1, mes: 1, anio: 1900 }, 'El año de nacimiento va de 1926 a 2016.', { anio: true }],
    ['año actual − 9 da error', { dia: 1, mes: 1, anio: ANIO - 9 }, 'El año de nacimiento va de 1926 a 2016.', { anio: true }],
    ['mes 13 da error', { dia: 1, mes: 13, anio: 1990 }, 'El mes va de 1 a 12.', { mes: true }],
    ['día 0 da error', { dia: 0, mes: 1, anio: 1990 }, 'Enero tiene 31 días.', { dia: true }],
    ['todo vacío da «Escribe…»', { dia: null, mes: null, anio: null }, 'Escribe el día, el mes y el año de nacimiento.', { dia: true, mes: true, anio: true }],
    ['solo el año vacío', { dia: 1, mes: 1, anio: '' }, 'Escribe el año de nacimiento.', { anio: true }],
  ])('%s', (_caso, campos, mensaje, errores) => {
    expect(validarFechaAlta(campos, NACIMIENTO)).toEqual({ errores, mensaje });
  });

  test('29/02/2024 vale (bisiesto) y acepta textos', () => {
    expect(validarFechaAlta({ dia: 29, mes: 2, anio: 2004 }, NACIMIENTO)).toEqual({ errores: {}, mensaje: '' });
    expect(validarFechaAlta({ dia: '29', mes: '2', anio: '2024' }, INICIO).mensaje).toBe('');
  });

  test('29/02/2023 da error también en el inicio de entreno', () => {
    expect(validarFechaAlta({ dia: 29, mes: 2, anio: 2023 }, INICIO).mensaje).toBe('Febrero de 2023 tiene 28 días.');
  });

  test('una fecha de inicio de mañana da error; hoy vale', () => {
    expect(validarFechaAlta({ dia: 24, mes: 11, anio: 2026 }, INICIO)).toEqual({
      errores: { dia: true, mes: true, anio: true },
      mensaje: 'La fecha de inicio no puede ser posterior a hoy.',
    });
    expect(validarFechaAlta({ dia: 23, mes: 11, anio: 2026 }, INICIO).mensaje).toBe('');
  });

  test('el año mínimo puede llevar su propio mensaje (inicio antes de nacer + 5)', () => {
    const opciones = { ...INICIO, anioMin: 2005, mensajeAnioMin: 'El inicio de entreno debe ser al menos 5 años después de nacer.' };
    expect(validarFechaAlta({ dia: 1, mes: 1, anio: 2003 }, opciones).mensaje).toBe(
      'El inicio de entreno debe ser al menos 5 años después de nacer.'
    );
    expect(validarFechaAlta({ dia: 1, mes: 1, anio: 2027 }, opciones).mensaje).toBe('El año de inicio va de 2005 a 2026.');
  });
});

describe('validarEdadAlta', () => {
  test('quien nació el 31/12 del año actual − 10 tiene 9 años: mensaje de edad', () => {
    const campos = { dia: 31, mes: 12, anio: ANIO - 10 };
    expect(validarFechaAlta(campos, NACIMIENTO).mensaje).toBe('');
    expect(validarEdadAlta(campos, HOY).mensaje).toBe('Debes tener entre 10 y 100 años.');
  });

  test('10 y 100 años valen; 101 no', () => {
    expect(validarEdadAlta({ dia: 23, mes: 11, anio: 2016 }, HOY).mensaje).toBe('');
    expect(validarEdadAlta({ dia: 23, mes: 11, anio: 1926 }, HOY).mensaje).toBe('');
    expect(validarEdadAlta({ dia: 22, mes: 11, anio: 1925 }, HOY).mensaje).toBe('Debes tener entre 10 y 100 años.');
  });

  test('edadEnAnios cuenta el cumpleaños del día', () => {
    expect(edadEnAnios('2000-11-23', HOY)).toBe(26);
    expect(edadEnAnios('2000-11-24', HOY)).toBe(25);
  });
});

describe('validarMedidasAlta', () => {
  test('estatura «300» y peso «19,9» dan error', () => {
    expect(validarMedidasAlta({ estaturaCm: '300', pesoKg: '19,9', pesoObjetivoKg: null })).toEqual({
      errores: { estaturaCm: true, pesoKg: true },
      mensaje: 'La estatura va de 120 a 230 cm.',
    });
    expect(validarMedidasAlta({ estaturaCm: 170, pesoKg: '19,9' }).mensaje).toBe('El peso va de 20 a 300 kg.');
    expect(validarMedidasAlta({ estaturaCm: 170, pesoKg: '300,1' }).mensaje).toBe('El peso va de 20 a 300 kg.');
  });

  test('estatura con decimales da error; 120, 230, 20 y 300 valen (Spec 106, CA-5)', () => {
    expect(validarMedidasAlta({ estaturaCm: 170.5, pesoKg: 70 }).errores).toEqual({ estaturaCm: true });
    expect(validarMedidasAlta({ estaturaCm: 120, pesoKg: 20 }).mensaje).toBe('');
    expect(validarMedidasAlta({ estaturaCm: 230, pesoKg: '300' }).mensaje).toBe('');
    expect(validarMedidasAlta({ estaturaCm: 170, pesoKg: 70, pesoObjetivoKg: 20 }).mensaje).toBe('');
    expect(validarMedidasAlta({ estaturaCm: 170, pesoKg: 70, pesoObjetivoKg: '300' }).mensaje).toBe('');
    expect(validarMedidasAlta({ estaturaCm: 170, pesoKg: 70, pesoObjetivoKg: '19,9' }).errores).toEqual({ pesoObjetivoKg: true });
    expect(validarMedidasAlta({ estaturaCm: 170, pesoKg: 70, pesoObjetivoKg: '300,1' }).errores).toEqual({ pesoObjetivoKg: true });
  });

  test('un campo vacío da «Escribe…»', () => {
    expect(validarMedidasAlta({ estaturaCm: null, pesoKg: 70 }).mensaje).toBe('Escribe tu estatura.');
    expect(validarMedidasAlta({ estaturaCm: 170, pesoKg: '' }).mensaje).toBe('Escribe tu peso.');
  });

  test('peso objetivo vacío vale y «500» da error', () => {
    expect(validarMedidasAlta({ estaturaCm: 170, pesoKg: 70, pesoObjetivoKg: null }).mensaje).toBe('');
    expect(validarMedidasAlta({ estaturaCm: 170, pesoKg: 70, pesoObjetivoKg: '' }).mensaje).toBe('');
    expect(validarMedidasAlta({ estaturaCm: 170, pesoKg: 70, pesoObjetivoKg: '500' })).toEqual({
      errores: { pesoObjetivoKg: true },
      mensaje: 'El peso objetivo va de 20 a 300 kg.',
    });
    expect(validarMedidasAlta({ estaturaCm: 170, pesoKg: 70, pesoObjetivoKg: '65,5' }).mensaje).toBe('');
  });
});

describe('fechas sin valores por defecto', () => {
  test('fechaISOoNull arma la fecha con padStart o da null', () => {
    expect(fechaISOoNull({ dia: 4, mes: 3, anio: 1958 })).toBe('1958-03-04');
    expect(fechaISOoNull({ dia: null, mes: 3, anio: 1958 })).toBeNull();
  });

  test('partesFechaISO nunca cae en una fecha por defecto', () => {
    expect(partesFechaISO('1995-04-12')).toEqual({ anio: 1995, mes: 4, dia: 12 });
    expect(partesFechaISO('1990-04-31')).toBeNull();
    expect(partesFechaISO(null)).toBeNull();
    expect(partesFechaISO('')).toBeNull();
  });
});
