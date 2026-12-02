/**
 * Spec 231: reparte el redondeo de varios porcentajes para que los enteros sumen lo mismo que el total redondeado
 * (método de los restos mayores). Lógica pura.
 * @param {(number|null)[]} valores - porcentajes exactos; `null` se queda `null`
 * @returns {(number|null)[]}
 */
const EPSILON = 1e-9;

export function repartirRedondeo(valores) {
  const lista = Array.isArray(valores) ? valores : [];
  const exactos = lista.map((v) => (typeof v === 'number' && Number.isFinite(v) ? v : null));
  const suma = exactos.reduce((acc, v) => acc + (v ?? 0), 0);
  const objetivo = Math.round(suma + EPSILON);
  const bajos = exactos.map((v) => (v === null ? null : Math.floor(v + EPSILON)));
  let faltan = objetivo - bajos.reduce((acc, v) => acc + (v ?? 0), 0);
  const orden = exactos
    .map((v, i) => ({ i, resto: v === null ? -1 : v - bajos[i] }))
    .filter((x) => x.resto >= 0)
    .sort((a, b) => b.resto - a.resto || a.i - b.i);
  const resultado = [...bajos];
  for (const { i } of orden) {
    if (faltan <= 0) break;
    resultado[i] += 1;
    faltan -= 1;
  }
  return resultado;
}
