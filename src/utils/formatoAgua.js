/** «250 ml» por debajo de 1 L; desde 1 L, litros con coma y como mucho dos decimales («1,25 L»). */
export const formatearCantidadAgua = (ml) => {
  const valor = Math.max(0, Number(ml) || 0);
  if (valor < 1000) return `${valor} ml`;
  const litros = (valor / 1000).toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
  return `${litros} L`;
};

/**
 * Estado del agua del día (Spec 111, RF-9, D3). Orden: tope, luego neutro (200 % o más), luego cumplida.
 * @param {{ ml: number, meta: number, tope: number }} datos
 * @returns {'tope'|'neutro'|'cumplida'|'en-curso'}
 */
export function estadoAgua({ ml, meta, tope } = {}) {
  const v = Math.max(0, Number(ml) || 0);
  const m = Number(meta);
  const t = Number(tope);
  if (Number.isFinite(t) && t > 0 && v >= t) return 'tope';
  if (!Number.isFinite(m) || m <= 0) return 'en-curso';
  if (v >= m * 2) return 'neutro';
  return v >= m ? 'cumplida' : 'en-curso';
}

/** Texto bajo la barra según `estadoAgua`; null en curso. */
export function textoEstadoAgua(estado, { ml, tope } = {}) {
  if (estado === 'tope') return `Llegaste al tope diario de ${formatearCantidadAgua(tope)}.`;
  if (estado === 'neutro') return `Llevas ${formatearCantidadAgua(ml)} hoy.`;
  if (estado === 'cumplida') return 'Meta cumplida';
  return null;
}
