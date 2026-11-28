/**
 * Momento del día de una comida (Spec 071). Funciones puras.
 */
export const TIPOS_COMIDA = ['Desayuno', 'Comida', 'Cena', 'Snack'];

/**
 * Sugerencia por la hora local: 05:00–10:59 Desayuno, 11:00–12:59 Snack, 13:00–16:59 Comida,
 * 17:00–18:59 Snack y 19:00–04:59 Cena.
 * @param {Date} [fecha=new Date()]
 * @returns {'Desayuno'|'Comida'|'Cena'|'Snack'}
 */
export function momentoPorHora(fecha = new Date()) {
  const h = fecha instanceof Date && !Number.isNaN(fecha.getTime()) ? fecha.getHours() : new Date().getHours();
  if (h >= 5 && h < 11) return 'Desayuno';
  if (h >= 11 && h < 13) return 'Snack';
  if (h >= 13 && h < 17) return 'Comida';
  if (h >= 17 && h < 19) return 'Snack';
  return 'Cena';
}
