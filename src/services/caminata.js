/**
 * Spec 143: anotar una caminata con un toque (tarjeta «¿Empezamos a caminar?» y fila «Caminé» de «Registrar»).
 * Guarda un cardio de caminar de hoy y, si Entreno no estaba marcado en «Qué cuenta en tu día», lo marca
 * (como el plan «Empiezo de cero», Spec 134).
 */
import { guardarCardio } from './storage';
import { asegurarAreaEntreno } from './preferenciaAreas';
import { esCardio, etiquetaActividad } from '../utils/cardio';

/**
 * Guarda una caminata de `minutos` en `fecha` (YYYY-MM-DD local). Lanza si los datos no son válidos o falla la
 * escritura.
 * @returns {Promise<{ lista: Array<Object>, entrenoMarcado: boolean }>}
 */
export const anotarCaminata = async (minutos, fecha) => {
  const lista = await guardarCardio(
    { actividad: 'caminar', ejercicio: etiquetaActividad('caminar'), minutos, distanciaKm: null },
    fecha
  );
  const entrenoMarcado = await asegurarAreaEntreno();
  return { lista, entrenoMarcado };
};

/** ¿Hay una caminata (cardio de caminar) en `hoy`? Acepta algo que no sea un arreglo. */
export const caminoHoy = (entrenamientos, hoy) =>
  Array.isArray(entrenamientos) && entrenamientos.some((r) => esCardio(r) && r?.actividad === 'caminar' && r?.fecha === hoy);

/** Texto del anuncio tras guardar. */
export const textoCaminataAnotada = (minutos) => `Caminata de ${minutos} minutos anotada`;
