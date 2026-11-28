/**
 * Textos de la racha con comodines (Spec 082, RF-3). Sin hablar de «perder» ni «romper».
 */
export const textoComodines = (n) => (n === 1 ? '1 comodín' : `${n} comodines`);

/** «Tienes 1 comodín: si un día no registras, tu racha sigue.» o '' sin comodines. */
export function leidoComodines(comodines, verbo = 'registras') {
  const n = Number(comodines) || 0;
  if (n <= 0) return '';
  return `Tienes ${textoComodines(n)}: si un día no ${verbo}, tu racha sigue.`;
}
