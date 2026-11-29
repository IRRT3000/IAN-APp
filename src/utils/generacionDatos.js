/**
 * Generación de los datos guardados (Spec 103). «Borrar todos los datos» la sube; una tarea larga
 * (consejo del día, análisis de Estudio) guarda la generación al empezar y, si cambió al terminar,
 * no escribe ni devuelve nada: así no vuelve a crear claves después del borrado.
 */
let generacion = 0;

export const obtenerGeneracionDatos = () => generacion;
export const avanzarGeneracionDatos = () => {
  generacion += 1;
  return generacion;
};
export const esGeneracionActual = (g) => g === generacion;
