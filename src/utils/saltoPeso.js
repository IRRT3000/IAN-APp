/**
 * «¿Seguro?» al anotar el peso corporal (Spec 120, RF-3). Lógica pura.
 * Compara con el registro anterior más cercano por fecha (en o antes de la fecha elegida).
 */
import { formatearDecimal } from './formatoNumero';

export const UMBRAL_SALTO_PESO_KG = 5;
const NBSP = ' ';
const kg = (n) => `${formatearDecimal(n)}${NBSP}kg`;
const esFecha = (f) => typeof f === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f);

/** Registro con la mayor fecha ≤ `fecha` (con la misma fecha, el de mayor `creadoEn`) y peso válido, o null. */
export function registroAnteriorPeso(registros, fecha) {
  if (!Array.isArray(registros) || !esFecha(fecha)) return null;
  let mejor = null;
  for (const r of registros) {
    const peso = Number(r?.pesoKg);
    if (!esFecha(r?.fecha) || r.fecha > fecha || !Number.isFinite(peso) || peso <= 0) continue;
    if (
      !mejor ||
      r.fecha > mejor.fecha ||
      (r.fecha === mejor.fecha && (Number(r.creadoEn) || 0) > (Number(mejor.creadoEn) || 0))
    ) {
      mejor = r;
    }
  }
  return mejor;
}

/**
 * `{ titulo, mensaje }` si `kg` se aleja más de 5 kg del registro anterior; si no, o sin registro, `null`.
 * «78,4 kg son 6,2 kg más que tu último registro (72,2 kg).»
 */
export function saltoPesoCorporal(pesoKg, registros, fecha) {
  const nuevo = Number(pesoKg);
  if (!Number.isFinite(nuevo)) return null;
  const previo = registroAnteriorPeso(registros, fecha);
  if (!previo) return null;
  const anterior = Number(previo.pesoKg);
  const diferencia = Math.round((nuevo - anterior) * 10) / 10;
  if (Math.abs(diferencia) <= UMBRAL_SALTO_PESO_KG) return null;
  const sentido = diferencia > 0 ? 'más' : 'menos';
  return {
    titulo: '¿Seguro que es correcto?',
    mensaje: `${kg(nuevo)} son ${kg(Math.abs(diferencia))} ${sentido} que tu último registro (${kg(anterior)}).`,
  };
}
