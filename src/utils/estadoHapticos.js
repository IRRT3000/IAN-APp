/**
 * Interruptor global de hápticos (Spec 075). Sin dependencias: lo lee `services/haptics.js` en cada vibración.
 * La preferencia guardada la carga `services/preferenciaHapticos.js` al arrancar y tras restaurar un respaldo.
 */
let activos = true;

export const hapticosActivos = () => activos;
export const fijarHapticosActivos = (valor) => {
  activos = valor !== false;
};
