/** Spec 091, CA-1: código de barras y productos (puro). */
import {
  esCodigoValido,
  limpiarCodigo,
  nombreConGramos,
  normalizarProducto,
  textoFaltan,
  textoPor100,
  totalesPorGramos,
} from '../src/utils/codigoBarras';

describe('esCodigoValido', () => {
  it.each([
    ['3017624010701', true], // EAN-13 (Nutella)
    ['7501055300075', true], // EAN-13
    ['96385074', true], // EAN-8
    ['036000291452', true], // UPC-A
    ['0036000291452', true], // UPC-A como EAN-13 con 0 delante (iOS)
    ['3017624010702', false], // dígito de control mal
    ['12345', false],
    ['30176240107a1', false],
    ['', false],
  ])('%s → %s', (codigo, esperado) => {
    expect(esCodigoValido(codigo)).toBe(esperado);
  });

  it('limpia lo que no es dígito', () => {
    expect(limpiarCodigo(' 301-762 4010701 ')).toBe('3017624010701');
  });
});

describe('normalizarProducto', () => {
  const base = (nutriments, extra = {}) => ({ status: 1, product: { product_name: 'Yogur', nutriments, ...extra } });

  it('kcal directas, nombre en español primero, marca y porción', () => {
    const p = normalizarProducto('1', {
      status: 1,
      product: {
        product_name: 'Yogurt',
        product_name_es: 'Yogur natural',
        brands: 'Marca A, Marca B',
        serving_quantity: '125',
        nutriments: { 'energy-kcal_100g': 60, proteins_100g: 3.5, carbohydrates_100g: 4.7, fat_100g: 3.1 },
      },
    });
    expect(p).toMatchObject({
      nombre: 'Yogur natural',
      marca: 'Marca A',
      unidad: 'g',
      porcionG: 125,
      faltan: [],
      por100: { calorias: 60, proteinas: 3.5, carbohidratos: 4.7, grasas: 3.1 },
    });
  });

  it('kcal desde kJ si faltan', () => {
    expect(normalizarProducto('1', base({ energy_100g: 418.4 })).por100.calorias).toBeCloseTo(100);
  });

  it('0 kcal es válido; sin kcal ni kJ o más de 900 → null', () => {
    expect(normalizarProducto('1', base({ 'energy-kcal_100g': 0 })).por100.calorias).toBe(0);
    expect(normalizarProducto('1', base({ proteins_100g: 3 }))).toBeNull();
    expect(normalizarProducto('1', base({ 'energy-kcal_100g': 1700 }))).toBeNull();
    expect(normalizarProducto('1', { status: 0 })).toBeNull();
  });

  it('macros ausentes valen 0 y se dicen', () => {
    const p = normalizarProducto('1', base({ 'energy-kcal_100g': 40 }));
    expect(p.por100).toMatchObject({ proteinas: 0, carbohidratos: 0, grasas: 0 });
    expect(textoFaltan(p.faltan)).toBe('Sin dato de proteínas, carbohidratos y grasas.');
  });

  it('líquidos en ml; porción fuera de rango se ignora; sin nombre → «Producto»', () => {
    const p = normalizarProducto('1', {
      status: 1,
      product: { product_quantity_unit: 'ml', serving_quantity: 0, nutriments: { 'energy-kcal_100g': 42 } },
    });
    expect(p).toMatchObject({ unidad: 'ml', porcionG: null, nombre: 'Producto' });
    expect(textoPor100(p)).toBe('Por 100 ml: 42 kcal · P 0 g · C 0 g · G 0 g');
  });
});

describe('escalado', () => {
  it('kcal enteras y macros a 1 decimal', () => {
    expect(totalesPorGramos({ calorias: 539, proteinas: 6.3, carbohidratos: 57.5, grasas: 30.9 }, 15)).toEqual({
      calorias: 81,
      proteinas: 0.9,
      carbohidratos: 8.6,
      grasas: 4.6,
    });
  });

  it('nombre con gramos recortado al límite', () => {
    expect(nombreConGramos('Yogur', 150)).toBe('Yogur (150 g)');
    const largo = nombreConGramos('x'.repeat(100), 2000, 'ml');
    expect(Array.from(largo)).toHaveLength(80);
    expect(largo.endsWith(' (2000 ml)')).toBe(true);
  });
});
