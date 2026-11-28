/**
 * Emisor de la confirmación de guardado (Spec 075, RF-3). Quien guarda llama a `mostrarConfirmacion`;
 * <ConfirmacionGuardado/>, montado una vez en App, la muestra. El anuncio lo sigue haciendo quien guarda.
 */
const oyentes = new Set();

export const mostrarConfirmacion = (texto) => {
  oyentes.forEach((fn) => fn(String(texto || 'Guardado')));
};

export const suscribirConfirmacion = (fn) => {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
};
