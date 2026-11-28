/**
 * Opciones de la meta diaria de agua (Spec 066). Viven aquí, sin AsyncStorage,
 * para que el cálculo puro de metas (Spec 069) las pueda usar.
 */
export const METAS_AGUA_ML = [1500, 2000, 2500, 3000, 3500];
export const META_AGUA_POR_DEFECTO = 2000;

/** La opción de METAS_AGUA_ML más cercana a `ml` (empate: la mayor). */
export function metaAguaMasCercana(ml) {
  const n = Number(ml);
  if (!Number.isFinite(n)) return META_AGUA_POR_DEFECTO;
  return METAS_AGUA_ML.reduce((mejor, opcion) =>
    Math.abs(opcion - n) <= Math.abs(mejor - n) ? opcion : mejor
  );
}
