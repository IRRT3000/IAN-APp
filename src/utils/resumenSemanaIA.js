/**
 * Spec 255 (CA-4): resumen de los 7 días previos a hoy para el análisis y la comparación del físico.
 */
import { fechasPrevias } from './consejoDiario';

/**
 * @param {{ comidas?: Array, entrenamientos?: Array, fechaHoy: string }} datos
 * @returns {{ diasConComida: number, kcalMedia: number, diasConEntreno: number }}
 */
export function resumenSemanaParaIA({ comidas = [], entrenamientos = [], fechaHoy } = {}) {
  const fechas = new Set(fechasPrevias(fechaHoy, 7));
  const kcalPorDia = {};
  (Array.isArray(comidas) ? comidas : []).forEach((c) => {
    if (!fechas.has(c?.fecha)) return;
    kcalPorDia[c.fecha] = (kcalPorDia[c.fecha] || 0) + (Number(c.calorias) || 0);
  });
  const diasEntreno = new Set(
    (Array.isArray(entrenamientos) ? entrenamientos : [])
      .map((e) => e?.fecha)
      .filter((f) => fechas.has(f))
  );
  const dias = Object.keys(kcalPorDia);
  const total = dias.reduce((acc, f) => acc + kcalPorDia[f], 0);
  return {
    diasConComida: dias.length,
    kcalMedia: dias.length ? Math.round(total / dias.length) : 0,
    diasConEntreno: diasEntreno.size,
  };
}

/** Bloque de 3 líneas para los prompts. */
export function textoSemanaIA(r) {
  return [
    `- Días con comidas registradas: ${r?.diasConComida ?? 0} de 7`,
    `- Kcal medias en esos días: ${r?.kcalMedia ?? 0}`,
    `- Días con entreno (fuerza o cardio): ${r?.diasConEntreno ?? 0} de 7`,
  ].join('\n');
}
