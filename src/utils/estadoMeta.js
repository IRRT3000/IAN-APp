/**
 * Estado de una meta diaria (Spec 092). Lógica pura.
 * `rango`: cumplida entre 90 % y 110 %, por encima si pasa del 110 % (calorías).
 * `minimo`: cumplida desde el 100 % (proteína, agua…).
 */
const valorSeguro = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/** @returns {'sin-meta'|'en-curso'|'cumplida'|'por-encima'} */
export function estadoMeta(valor, meta, tipo = 'minimo') {
  const m = Number(meta);
  if (!Number.isFinite(m) || m <= 0) return 'sin-meta';
  const v = valorSeguro(valor);
  // Comparación en enteros (×100) para no depender de la coma flotante en los bordes.
  if (tipo === 'rango') {
    if (v * 100 > m * 110) return 'por-encima';
    return v * 100 >= m * 90 ? 'cumplida' : 'en-curso';
  }
  return v >= m ? 'cumplida' : 'en-curso';
}
