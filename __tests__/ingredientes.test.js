/**
 * Ingredientes y ajuste de gramos (Spec 084, CA-1).
 */
import {
  aplicarCambioIngredientes,
  cifrasDe,
  escalarIngrediente,
  sanearIngredientes,
  sumarIngredientes,
} from '../src/utils/ingredientes';

const arroz = { nombre: 'Arroz', gramos: 200, calorias: 260, proteinas: 5.4, carbohidratos: 56, grasas: 0.6 };
const pollo = { nombre: 'Pollo', gramos: 150, calorias: 248, proteinas: 46.5, carbohidratos: 0, grasas: 5.4 };

describe('sanearIngredientes', () => {
  it('descarta inválidos, acepta texto con coma y numera tras filtrar', () => {
    const lista = sanearIngredientes([
      { nombre: '', gramos: 10, calorias: 1, proteinas: 0, carbohidratos: 0, grasas: 0 },
      arroz,
      { nombre: 'Salsa', gramos: 0.4, calorias: 2, proteinas: 0, carbohidratos: 0, grasas: 0 },
      { nombre: 'Aceite', gramos: '10,5', calorias: '90', proteinas: 0, carbohidratos: 0, grasas: '10' },
      { nombre: 'Malo', gramos: 50, calorias: -1, proteinas: 0, carbohidratos: 0, grasas: 0 },
      null,
    ]);
    expect(lista.map((i) => [i.id, i.nombre, i.gramos])).toEqual([
      [0, 'Arroz', 200],
      [1, 'Aceite', 11],
    ]);
    expect(sanearIngredientes('x')).toEqual([]);
  });

  it('tope de 15 y nombre recortado a 60', () => {
    const muchos = Array.from({ length: 20 }, (_, i) => ({ ...arroz, nombre: `${'a'.repeat(70)}${i}` }));
    const lista = sanearIngredientes(muchos);
    expect(lista).toHaveLength(15);
    expect(lista[0].nombre).toHaveLength(60);
  });
});

describe('escalar y sumar', () => {
  it('las cifras van en proporción a los gramos y se acotan', () => {
    const [a] = sanearIngredientes([arroz]);
    expect(cifrasDe(escalarIngrediente(a, 100)).calorias).toBe(130);
    expect(escalarIngrediente(a, -5).gramos).toBe(1);
    expect(escalarIngrediente(a, 9999).gramos).toBe(2000);
  });

  it('suma con calorías enteras y macros a 1 decimal', () => {
    expect(sumarIngredientes(sanearIngredientes([arroz, pollo]))).toEqual({
      calorias: 508,
      proteinas: 51.9,
      carbohidratos: 56,
      grasas: 6,
    });
  });
});

describe('aplicarCambioIngredientes (totales por diferencia)', () => {
  const lista = sanearIngredientes([arroz, pollo]);
  const menosArroz = lista.map((i) => (i.nombre === 'Arroz' ? escalarIngrediente(i, 190) : i));

  it('si la lista no suma el total, solo mueve lo que cambió', () => {
    // Total de la IA 600 kcal (incluye aceite que no está en la lista: 508).
    const r = aplicarCambioIngredientes({ calorias: '600', proteinas: '52', carbohidratos: '56', grasas: '16' }, lista, menosArroz);
    expect(r).toEqual({ calorias: 587, proteinas: 51.7, carbohidratos: 53.2, grasas: 16 });
  });

  it('parte del total editado a mano y nunca baja de 0', () => {
    expect(aplicarCambioIngredientes({ calorias: '5', proteinas: '', carbohidratos: '0', grasas: '0' }, lista, menosArroz)).toEqual({
      calorias: 0,
      proteinas: 0,
      carbohidratos: 0,
      grasas: 0,
    });
  });
});
