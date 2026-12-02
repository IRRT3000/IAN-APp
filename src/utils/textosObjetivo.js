/**
 * Nombre visible de cada objetivo (Spec 112, D1). Los valores guardados (`'Definición'`, etc.) no cambian:
 * esta función solo se usa para mostrar, nunca para comparar ni guardar.
 */
export const ETIQUETAS_OBJETIVO = Object.freeze({
  Definición: 'Bajar de peso',
  Mantenimiento: 'Mantener mi peso',
  Volumen: 'Ganar músculo',
  Recomposición: 'Perder grasa y ganar músculo',
});

/** «Definición» → «Bajar de peso». Un valor desconocido se devuelve tal cual. */
export function etiquetaObjetivo(valor) {
  return typeof valor === 'string' && Object.hasOwn(ETIQUETAS_OBJETIVO, valor) ? ETIQUETAS_OBJETIVO[valor] : valor;
}
