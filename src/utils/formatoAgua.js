/** «250 ml» por debajo de 1 L; desde 1 L, litros con coma y como mucho dos decimales («1,25 L»). */
export const formatearCantidadAgua = (ml) => {
  const valor = Math.max(0, Number(ml) || 0);
  if (valor < 1000) return `${valor} ml`;
  const litros = (valor / 1000).toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
  return `${litros} L`;
};
