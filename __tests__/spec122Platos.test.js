/**
 * Spec 122: CA-1 (la lista de platos) y CA-2 (búsqueda), y el escalado de la CA-3. Puros.
 */
import { GRUPOS_PLATO, IDS_DESTACADOS, PLATOS_COMUNES } from '../src/data/platosComunes';
import {
  MAX_RESULTADOS,
  buscarPlatos,
  escalarPlato,
  normalizarBusqueda,
  platosDestacados,
} from '../src/utils/buscarPlatos';
import { esAproximado } from '../src/utils/textosNutricion';

const nombres = (lista) => lista.map((r) => r.nombre);

describe('CA-1: la lista de platos', () => {
  test('entre 140 y 160 platos, sin nombres ni ids repetidos', () => {
    expect(PLATOS_COMUNES.length).toBeGreaterThanOrEqual(140);
    expect(PLATOS_COMUNES.length).toBeLessThanOrEqual(160);
    const normalizados = new Set(PLATOS_COMUNES.map((p) => normalizarBusqueda(p.nombre)));
    expect(normalizados.size).toBe(PLATOS_COMUNES.length);
    expect(new Set(PLATOS_COMUNES.map((p) => p.id)).size).toBe(PLATOS_COMUNES.length);
  });

  test('cada plato tiene todos sus campos con valores válidos', () => {
    PLATOS_COMUNES.forEach((p) => {
      expect(typeof p.id).toBe('string');
      expect(p.nombre.trim().length).toBeGreaterThan(0);
      expect(p.porcion.trim().length).toBeGreaterThan(0);
      expect(GRUPOS_PLATO).toContain(p.grupo);
      expect(Array.isArray(p.sinonimos)).toBe(true);
      expect(p.kcal).toBeGreaterThanOrEqual(0);
      expect(p.kcal).toBeLessThanOrEqual(2000);
      expect(p.kcal % 10).toBe(0);
      ['proteinas', 'carbohidratos', 'grasas'].forEach((k) => {
        expect(Number.isInteger(p[k])).toBe(true);
        expect(p[k]).toBeGreaterThanOrEqual(0);
      });
    });
  });

  test('con más de 50 kcal, 4·P + 4·C + 9·G queda a ±20 % de las kcal', () => {
    const fuera = PLATOS_COMUNES.filter((p) => {
      if (p.kcal <= 50) return false;
      const atwater = 4 * p.proteinas + 4 * p.carbohidratos + 9 * p.grasas;
      return Math.abs(atwater - p.kcal) > 0.2 * p.kcal;
    });
    expect(nombres(fuera)).toEqual([]);
  });

  test('al menos 10 de desayunos, platos fuertes, bebidas, frutas y snacks', () => {
    ['desayuno', 'plato', 'bebida', 'fruta', 'snack'].forEach((grupo) => {
      expect(PLATOS_COMUNES.filter((p) => p.grupo === grupo).length).toBeGreaterThanOrEqual(10);
    });
  });

  test('la lista y sus platos no se pueden cambiar', () => {
    expect(Object.isFrozen(PLATOS_COMUNES)).toBe(true);
    expect(Object.isFrozen(PLATOS_COMUNES[0])).toBe(true);
  });

  test('los 8 destacados existen', () => {
    expect(IDS_DESTACADOS).toHaveLength(8);
    expect(platosDestacados()).toHaveLength(8);
  });
});

describe('CA-2: búsqueda', () => {
  test('«pollo arroz» incluye «Arroz con pollo»; mayúsculas iguales', () => {
    expect(nombres(buscarPlatos('pollo arroz'))).toContain('Arroz con pollo');
    expect(buscarPlatos('ARROZ')).toEqual(buscarPlatos('arroz'));
  });

  test('«cafe» encuentra «Café con leche» y «tortilla» los dos tipos de tortilla', () => {
    expect(nombres(buscarPlatos('cafe'))).toContain('Café con leche');
    const tortillas = nombres(buscarPlatos('tortilla'));
    expect(tortillas).toEqual(expect.arrayContaining(['Tortilla de patatas', 'Tortilla de maíz']));
  });

  test('busca también en los sinónimos', () => {
    expect(nombres(buscarPlatos('banana'))).toContain('Plátano');
  });

  test('los que empiezan igual van primero', () => {
    const r = nombres(buscarPlatos('arroz'));
    expect(r[0].startsWith('Arroz')).toBe(true);
    expect(r.indexOf('Paella valenciana')).toBeGreaterThan(r.indexOf('Arroz con pollo'));
  });

  test('nunca más de 20 resultados', () => {
    expect(buscarPlatos('a').length).toBeLessThanOrEqual(MAX_RESULTADOS);
    expect(buscarPlatos('a').length).toBe(20);
    const muchas = Array.from({ length: 30 }, (_, i) => ({ id: `m${i}`, nombre: `Arroz mío ${i}`, kcal: 100, proteinas: 1, carbohidratos: 1, grasas: 1 }));
    expect(buscarPlatos('arroz', { misComidas: muchas })).toHaveLength(20);
  });

  test('Mis comidas va antes que los platos comunes', () => {
    const mia = { id: 'x1', nombre: 'Zumo de la abuela', kcal: 120, proteinas: 1, carbohidratos: 28, grasas: 0 };
    const r = buscarPlatos('zumo', { misComidas: [mia] });
    expect(r[0]).toMatchObject({ nombre: 'Zumo de la abuela', origen: 'mias' });
    expect(r.slice(1).every((x) => x.origen === 'comun')).toBe(true);
    const sinTexto = buscarPlatos('', { misComidas: [mia] });
    expect(sinTexto[0].origen).toBe('mias');
    expect(sinTexto).toHaveLength(9);
  });

  test('sin texto, los 8 destacados siempre salen aunque haya muchas Mis comidas', () => {
    const muchas = Array.from({ length: 30 }, (_, i) => ({ id: `m${i}`, nombre: `Mía ${i}`, kcal: 100, proteinas: 1, carbohidratos: 1, grasas: 1 }));
    const r = buscarPlatos('', { misComidas: muchas });
    expect(r).toHaveLength(20);
    expect(r.filter((x) => x.origen === 'mias')).toHaveLength(12);
    expect(r.slice(12).map((x) => x.id)).toEqual(platosDestacados().map((x) => x.id));
  });

  test('plurales: «plátanos» y «huevos»', () => {
    expect(nombres(buscarPlatos('plátanos'))).toContain('Plátano');
    expect(nombres(buscarPlatos('huevos'))).toEqual(expect.arrayContaining(['Huevo cocido', 'Huevo frito']));
    expect(nombres(buscarPlatos('naranjas'))).toContain('Naranja');
  });

  test('un texto que no está en ningún plato no da resultados', () => {
    expect(buscarPlatos('xyzzy plutonio')).toEqual([]);
  });
});

describe('CA-3: escalar', () => {
  const arroz = buscarPlatos('arroz con pollo')[0];

  test('1½ de «Arroz con pollo» son 900 kcal con macros de 1 decimal', () => {
    expect(arroz.nombre).toBe('Arroz con pollo');
    expect(escalarPlato(arroz, 1.5)).toEqual({
      nombre: 'Arroz con pollo',
      calorias: 900,
      proteinas: 52.5,
      carbohidratos: 105,
      grasas: 27,
    });
  });

  test('½ y 2; un factor raro cuenta como 1', () => {
    expect(escalarPlato(arroz, 0.5).calorias).toBe(300);
    expect(escalarPlato(arroz, 2).calorias).toBe(1200);
    expect(escalarPlato(arroz, 7).calorias).toBe(600);
  });

  test('esAproximado', () => {
    expect(esAproximado('Valor aproximado (lista de IXN)')).toBe(true);
    expect(esAproximado('Nota de Gemini')).toBe(false);
    expect(esAproximado('Valor aproximado según la IA')).toBe(false);
    expect(esAproximado(undefined)).toBe(false);
  });
});
