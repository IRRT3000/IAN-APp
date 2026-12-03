/**
 * Momento del día de una comida (Spec 071). Funciones puras.
 */
export const TIPOS_COMIDA = ['Desayuno', 'Comida', 'Cena', 'Snack'];

/** Spec 211: orden en el que se muestran las comidas de un día (distinto del orden de los botones). */
export const ORDEN_MOMENTO_DIA = ['Desayuno', 'Comida', 'Snack', 'Cena'];

/**
 * Spec 211 (CA-1, CA-2): comidas de un día por momento (`tipo`, exacto) y, dentro de cada uno, de la registrada antes a
 * la de después. La lista guardada va de la más nueva a la más antigua, así que el índice mayor es el más antiguo.
 * Sin momento válido, al final. No muta la lista.
 */
export function ordenarComidasDelDia(lista) {
  const posicion = (tipo) => {
    const i = ORDEN_MOMENTO_DIA.indexOf(tipo);
    return i < 0 ? ORDEN_MOMENTO_DIA.length : i;
  };
  return (Array.isArray(lista) ? lista : [])
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => posicion(a.item?.tipo) - posicion(b.item?.tipo) || b.idx - a.idx)
    .map(({ item }) => item);
}

/**
 * Spec 293 (CA-5): comidas de un día agrupadas por momento, en el orden de `ORDEN_MOMENTO_DIA`. Siempre los cuatro
 * momentos (vacíos incluidos) con sus comidas en el orden del día y la suma de kcal; las comidas sin momento válido
 * van en un grupo «Otras» al final, solo si hay alguna. No muta la lista.
 * @returns {{ momento: string, comidas: object[], kcal: number }[]}
 */
export function agruparPorMomento(comidas) {
  const ordenadas = ordenarComidasDelDia(comidas);
  const grupo = (momento, lista) => ({
    momento,
    comidas: lista,
    kcal: Math.round(lista.reduce((suma, c) => suma + (Number(c?.calorias) || 0), 0)),
  });
  const grupos = ORDEN_MOMENTO_DIA.map((m) => grupo(m, ordenadas.filter((c) => c?.tipo === m)));
  const otras = ordenadas.filter((c) => !ORDEN_MOMENTO_DIA.includes(c?.tipo));
  return otras.length > 0 ? [...grupos, grupo('Otras', otras)] : grupos;
}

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
