/**
 * ¿Qué hábitos ya están hechos hoy? (Spec 118, RF-3). Lógica pura; si está hecho, el aviso de hoy no sale.
 * - agua: `ml >= meta` (a propósito distinto del `> 0` del recordatorio general);
 * - peso: un cambio físico de hoy con un peso válido (20–300 kg);
 * - comida: una comida de hoy;
 * - estudio: minutos de hoy > 0 (un cronómetro en marcha no cuenta);
 * - ánimo y sueño: un check-in registrado hoy;
 * - entreno: cualquier entreno de hoy (también cardio);
 * - respaldo: el último respaldo se hizo en los últimos 6 días (hoy incluido).
 */
import { hayCheckinRegistrado } from '../services/checkin';
import { esFechaValida } from './dateUtilsLocal';
import { PESO_MAX_KG, PESO_MIN_KG } from './entradaNumerica';
import { diasEntre } from './tendenciaPeso';
import { DIAS_RESPALDO_RECIENTE } from './recordatoriosHabito';

export { DIAS_RESPALDO_RECIENTE };

const deHoy = (lista, hoy) => (Array.isArray(lista) ? lista.filter((r) => r?.fecha === hoy) : []);

const pesoValido = (valor) => {
  if (valor === null || valor === undefined || valor === '') return false;
  const n = Number(valor);
  return Number.isFinite(n) && n >= PESO_MIN_KG && n <= PESO_MAX_KG;
};

export function hechoHoy({ hoy, agua, metaAgua, cambiosFisicos, comidas, sesiones, checkins, entrenamientos, ultimoRespaldo } = {}) {
  if (!esFechaValida(String(hoy ?? ''))) {
    return { agua: false, peso: false, comida: false, estudio: false, animo: false, entreno: false, respaldo: false };
  }
  const ml = Number(agua?.[hoy]) || 0;
  const meta = Number(metaAgua);
  const dias = esFechaValida(String(ultimoRespaldo ?? '')) ? diasEntre(ultimoRespaldo, hoy) : null;
  return {
    agua: Number.isFinite(meta) && meta > 0 && ml >= meta,
    peso: deHoy(cambiosFisicos, hoy).some((r) => pesoValido(r?.pesoKg)),
    comida: deHoy(comidas, hoy).length > 0,
    estudio: deHoy(sesiones, hoy).some((s) => Number(s?.minutos) > 0),
    animo: hayCheckinRegistrado(checkins?.[hoy]),
    entreno: deHoy(entrenamientos, hoy).length > 0,
    respaldo: dias !== null && dias >= 0 && dias <= DIAS_RESPALDO_RECIENTE,
  };
}
