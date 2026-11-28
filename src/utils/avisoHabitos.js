/**
 * Aviso de «cambiaron los hábitos del día» (Spec 077, RF-7). Quien guarda agua, metas o perfil
 * llama a `avisarCambioHabitos`; App escucha y recalcula el mapa de calor.
 */
const oyentes = new Set();

export const avisarCambioHabitos = () => {
  oyentes.forEach((fn) => {
    try {
      fn();
    } catch (error) {
      console.error('[avisoHabitos] Un oyente falló:', error);
    }
  });
};

export const suscribirCambioHabitos = (fn) => {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
};
