/**
 * Código de barras y productos de Open Food Facts (Spec 091). Lógica pura.
 */
import { LIMITE_NOMBRE_COMIDA } from './validacionComida';

export const GRAMOS_MIN = 1;
export const GRAMOS_MAX = 2000;
export const GRAMOS_POR_DEFECTO = 100;
export const KCAL_MAX_POR_100 = 900;
const KJ_POR_KCAL = 4.184;
const LARGO_NOMBRE_PRODUCTO = 60;
const LONGITUDES = [8, 12, 13, 14];

export const limpiarCodigo = (texto) => String(texto ?? '').replace(/\D/g, '');

/** GTIN-8/12/13/14 con dígito de control correcto. */
export function esCodigoValido(codigo) {
  const c = String(codigo ?? '');
  if (!/^\d+$/.test(c) || !LONGITUDES.includes(c.length)) return false;
  const digitos = c.split('').map(Number);
  const control = digitos.pop();
  // Desde la derecha (sin el de control): peso 3, 1, 3, 1…
  const suma = digitos.reverse().reduce((acc, d, i) => acc + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (suma % 10)) % 10 === control;
}

const numeroOpcional = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

const recortar = (texto, largo) => Array.from(String(texto)).slice(0, largo).join('').trim();

/**
 * Producto de la respuesta de Open Food Facts, o null si no tiene calorías creíbles.
 * Macros ausentes valen 0 y se marcan en `faltan`.
 */
export function normalizarProducto(codigo, json) {
  const p = json?.product;
  if (!p || typeof p !== 'object') return null;
  const n = p.nutriments && typeof p.nutriments === 'object' ? p.nutriments : {};
  let kcal = numeroOpcional(n['energy-kcal_100g']);
  if (kcal === null) {
    const kj = numeroOpcional(n.energy_100g);
    kcal = kj === null ? null : kj / KJ_POR_KCAL;
  }
  if (kcal === null || kcal > KCAL_MAX_POR_100) return null;
  const faltan = [];
  const macro = (clave, nombre) => {
    const v = numeroOpcional(n[clave]);
    if (v === null) faltan.push(nombre);
    return v ?? 0;
  };
  const por100 = {
    calorias: kcal,
    proteinas: macro('proteins_100g', 'proteinas'),
    carbohidratos: macro('carbohydrates_100g', 'carbohidratos'),
    grasas: macro('fat_100g', 'grasas'),
  };
  const nombreCrudo = [p.product_name_es, p.product_name].find((t) => typeof t === 'string' && t.trim());
  const marca = typeof p.brands === 'string' ? recortar(p.brands.split(',')[0], 40) : '';
  // Valores «por 100 ml» si cualquiera de las dos unidades es ml (OFF los guarda igual en `_100g`).
  const unidad = [p.serving_quantity_unit, p.product_quantity_unit].some((u) => String(u).toLowerCase() === 'ml')
    ? 'ml'
    : 'g';
  const porcion = numeroOpcional(p.serving_quantity);
  return {
    codigo: String(codigo),
    nombre: nombreCrudo ? recortar(nombreCrudo, LARGO_NOMBRE_PRODUCTO) : 'Producto',
    marca,
    unidad,
    por100,
    faltan,
    porcionG: porcion !== null && porcion >= GRAMOS_MIN && porcion <= GRAMOS_MAX ? Math.round(porcion) : null,
  };
}

const un1 = (n) => Math.round(n * 10) / 10;

/** Totales para una cantidad: kcal enteras y macros con 1 decimal. */
export function totalesPorGramos(por100, gramos) {
  const f = (Number(gramos) || 0) / 100;
  return {
    calorias: Math.round((por100?.calorias || 0) * f),
    proteinas: un1((por100?.proteinas || 0) * f),
    carbohidratos: un1((por100?.carbohidratos || 0) * f),
    grasas: un1((por100?.grasas || 0) * f),
  };
}

export const gramosValidos = (g) => Number.isInteger(g) && g >= GRAMOS_MIN && g <= GRAMOS_MAX;

export const acotarGramos = (g) => Math.min(GRAMOS_MAX, Math.max(GRAMOS_MIN, Math.round(Number(g) || GRAMOS_MIN)));

/** «Yogur natural (150 g)», recortado por code points al límite del nombre de comida. */
export function nombreConGramos(nombre, gramos, unidad = 'g') {
  const sufijo = ` (${gramos} ${unidad})`;
  const base = recortar(nombre || 'Producto', LIMITE_NOMBRE_COMIDA - Array.from(sufijo).length);
  return `${base}${sufijo}`;
}

const NOMBRES_MACRO = { proteinas: 'proteínas', carbohidratos: 'carbohidratos', grasas: 'grasas' };
const num = (n) => String(Math.round(n * 10) / 10).replace('.', ',');

/** «Por 100 g: 250 kcal · P 10 g · C 30 g · G 8 g» */
export function textoPor100(producto) {
  const p = producto.por100;
  const u = producto.unidad;
  return `Por 100 ${u}: ${Math.round(p.calorias)} kcal · P ${num(p.proteinas)} g · C ${num(p.carbohidratos)} g · G ${num(p.grasas)} g`;
}

/** «Sin dato de proteínas y grasas.» o '' */
export function textoFaltan(faltan) {
  const lista = (faltan || []).map((f) => NOMBRES_MACRO[f]).filter(Boolean);
  if (lista.length === 0) return '';
  const unidos = lista.length === 1 ? lista[0] : `${lista.slice(0, -1).join(', ')} y ${lista[lista.length - 1]}`;
  return `Sin dato de ${unidos}.`;
}
