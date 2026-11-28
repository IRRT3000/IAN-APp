/**
 * Comidas recientes (Spec 041, CA-1).
 */
import { comidasDelDiaAnterior, comidasRecientes, diaAnterior } from '../src/utils/comidasRecientes';

const c = (nombre, fecha, calorias = 500, extra = {}) => ({ id: `${nombre}-${fecha}`, nombre, fecha, calorias, ...extra });
const HOY = '2026-11-28';

describe('comidasRecientes', () => {
  it('deduplica por nombre normalizado, excluye hoy y ordena del más reciente', () => {
    const r = comidasRecientes(
      [
        c('Pollo con arroz', '2026-11-20', 700),
        c('pollo con ARROZ ', '2026-11-27', 800, { proteinas: 40.4 }),
        c('Avena', '2026-11-26', 350, { macros: { carbohidratos: 60 } }),
        c('Ensalada', HOY, 200),
      ],
      HOY
    );
    expect(r.map((x) => x.nombre)).toEqual(['pollo con ARROZ', 'Avena']);
    expect(r[0]).toMatchObject({ calorias: 800, proteinas: 40, carbohidratos: 0, grasas: 0, fecha: '2026-11-27' });
    expect(r[1].carbohidratos).toBe(60);
  });

  it('excluye lo anterior a 30 días, fechas inválidas, nombres vacíos y kcal no válidas', () => {
    const r = comidasRecientes(
      [
        c('Vieja', '2026-10-28'),
        c('Límite', '2026-10-29'),
        c('Mala fecha', '2026-13-01'),
        c('   ', '2026-11-27'),
        c('Sin kcal', '2026-11-27', 0),
        c('Texto kcal', '2026-11-27', 'abc'),
        c('Futura', '2026-12-01'),
      ],
      HOY
    );
    expect(r.map((x) => x.nombre)).toEqual(['Límite']);
  });

  it('usa la descripción si no hay nombre y corta en 8', () => {
    const muchas = Array.from({ length: 12 }, (_, i) => c(`Plato ${i}`, `2026-11-${String(10 + i).padStart(2, '0')}`));
    expect(comidasRecientes(muchas, HOY)).toHaveLength(8);
    expect(comidasRecientes([{ descripcion: 'Tacos', fecha: '2026-11-27', calorias: 600 }], HOY)[0].nombre).toBe('Tacos');
  });

  it('entradas no válidas', () => {
    expect(comidasRecientes(null, HOY)).toEqual([]);
    expect(comidasRecientes([c('A', '2026-11-27')], 'ayer')).toEqual([]);
  });
});

describe('comidasDelDiaAnterior (Spec 052, CA-1)', () => {
  it('devuelve el día anterior en orden de registro (la lista guardada va de nueva a antigua)', () => {
    const r = comidasDelDiaAnterior(
      [
        c('Ensalada', HOY, 200),
        c('Cena', '2026-11-27', 600, { tipo: 'Cena', proteinas: 30.4 }),
        c('Avena', '2026-11-27', 350, { tipo: 'Desayuno', macros: { carbohidratos: 60 } }),
        c('Avena', '2026-11-27', 350, { tipo: 'Snack' }),
        c('Otro día', '2026-11-26', 500),
      ],
      HOY
    );
    expect(r.map((x) => `${x.nombre}/${x.tipo}`)).toEqual(['Avena/Snack', 'Avena/Desayuno', 'Cena/Cena']);
    expect(r[1]).toEqual({ nombre: 'Avena', tipo: 'Desayuno', calorias: 350, proteinas: 0, carbohidratos: 60, grasas: 0 });
    expect(r[2].proteinas).toBe(30.4);
  });

  it('cruza el cambio de mes y de año', () => {
    expect(diaAnterior('2026-12-01')).toBe('2026-11-30');
    expect(diaAnterior('2027-01-01')).toBe('2026-12-31');
    expect(diaAnterior('2028-03-01')).toBe('2028-02-29');
    const r = comidasDelDiaAnterior([c('Pan', '2026-11-30', 200), c('Hoy', '2026-12-01')], '2026-12-01');
    expect(r.map((x) => x.nombre)).toEqual(['Pan']);
  });

  it('filtra nombres vacíos y kcal no válidas; tipo por defecto «Comida»', () => {
    const r = comidasDelDiaAnterior(
      [
        c('   ', '2026-11-27'),
        c('Sin kcal', '2026-11-27', 0),
        c('Texto', '2026-11-27', 'abc'),
        c('Negativa', '2026-11-27', -5),
        c('Válida', '2026-11-27', 120.6),
      ],
      HOY
    );
    expect(r).toEqual([{ nombre: 'Válida', tipo: 'Comida', calorias: 121, proteinas: 0, carbohidratos: 0, grasas: 0 }]);
  });

  it('lista vacía, no arreglo o fecha inválida devuelven []', () => {
    expect(comidasDelDiaAnterior([], HOY)).toEqual([]);
    expect(comidasDelDiaAnterior(null, HOY)).toEqual([]);
    expect(comidasDelDiaAnterior([c('Pan', '2026-11-27')], '2026-02-30')).toEqual([]);
    expect(diaAnterior('basura')).toBe('');
  });
});
