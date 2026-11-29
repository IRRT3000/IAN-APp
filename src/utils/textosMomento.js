/**
 * Nombre visible del momento del día de un peso (Spec 112, RF-3). El valor guardado (`'Post-entreno'`)
 * no cambia: esta función solo se usa para mostrar.
 */
const ETIQUETAS_MOMENTO = Object.freeze({
  'Post-entreno': 'Después de entrenar',
});

/** «Post-entreno» → «Después de entrenar». Cualquier otro valor se devuelve igual. */
export function etiquetaMomento(valor) {
  return typeof valor === 'string' && Object.hasOwn(ETIQUETAS_MOMENTO, valor) ? ETIQUETAS_MOMENTO[valor] : valor;
}
