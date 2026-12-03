/**
 * Ejercicios que se anotan en segundos (Spec 260, CA-1): las planchas isométricas del catálogo y cualquier
 * ejercicio cuyo nombre (sin tildes ni mayúsculas) empiece por «plancha» o contenga «isometric».
 */
import { normalizarNombre } from './progresoEjercicio';

export function esEjercicioDeTiempo(nombre) {
  const clave = normalizarNombre(nombre);
  return clave.startsWith('plancha') || clave.includes('isometric');
}
