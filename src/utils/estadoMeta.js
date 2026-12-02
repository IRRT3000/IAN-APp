import { HORAS_SUENO_AREA } from './waterGlassEngine';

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

/** Spec 232: por encima de estas horas el sueño ya no cuenta como meta cumplida. */
export const HORAS_SUENO_MAX_SANO = 10;

/**
 * Spec 232: estado del sueño de un día. Cumplido de `HORAS_SUENO_AREA` (7) a 10 h incluidas.
 * @returns {'en-curso'|'cumplida'|'por-encima'}
 */
export function estadoSueno(horas) {
  const h = valorSeguro(horas);
  if (h > HORAS_SUENO_MAX_SANO) return 'por-encima';
  return h >= HORAS_SUENO_AREA ? 'cumplida' : 'en-curso';
}
