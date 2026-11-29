/**
 * Spec 115 (RF-5): marca `iaAvisoVisto` de las preferencias. Lista cerrada de apartados y solo booleanos.
 * Hoja pura (la usan el respaldo y `services/avisoPrivacidadIA`).
 */
export const APARTADOS_IA = Object.freeze(['inicio', 'entrenos', 'nutricion', 'fisico', 'estudio']);

/** Copia limpia: solo apartados de la lista con valor booleano (nada de `__proto__` ni otras claves). */
export function sanearAvisoIA(valor) {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return {};
  return APARTADOS_IA.reduce((acc, apartado) => {
    const v = Object.prototype.hasOwnProperty.call(valor, apartado) ? valor[apartado] : undefined;
    return typeof v === 'boolean' ? { ...acc, [apartado]: v } : acc;
  }, {});
}
