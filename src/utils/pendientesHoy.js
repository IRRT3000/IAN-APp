/**
 * Spec 294 (CA-2): lo que falta hoy en Inicio («Hoy te falta»), solo de áreas activas y en orden fijo.
 * Mientras no está todo leído (`cargado` falso) no hay pendientes: nunca sale una fila que luego desaparece.
 * - entreno: sin entreno hecho (ejercicios de hoy o uno en curso) y sin descanso del plan hoy.
 * - comida: sin comidas hoy (`0`; `null` es que aún no se sabe).
 * - animo / sueno: sin anotar hoy.
 */
const ORDEN = ['entreno', 'comida', 'animo', 'sueno'];

export function pendientesDeHoy({ areas, cargado, entrenoHecho, descansoPlanHoy, comidasHoy, faltaAnimo, faltaSueno }) {
  if (!cargado || !Array.isArray(areas)) return [];
  const falta = {
    entreno: !entrenoHecho && !descansoPlanHoy,
    comida: comidasHoy === 0,
    animo: Boolean(faltaAnimo),
    sueno: Boolean(faltaSueno),
  };
  return ORDEN.filter((clave) => areas.includes(clave) && falta[clave]);
}
