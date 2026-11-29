/**
 * Constantes, utilidades y subcomponentes de módulo.
 * Extraído sin cambios de CambioFisicoView.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 */

export const MAX_FOTOS_POR_ANALISIS = 10;

export const MOMENTOS_DIA = ['En ayunas', 'Mediodía', 'Post-entreno', 'Noche'];

export const PASOS_BASCULA = [-1.0, -0.5, -0.1, 0.1, 0.5, 1.0];

// Spec 106 (D2): la hora va de 0 a 23, sin AM/PM.
export const obtenerEstadoHoraInicial = (fecha = new Date()) => {
  const horas24 = fecha.getHours();
  const minutos = fecha.getMinutes();

  let momentoSugerido = 'Mediodía';
  if (horas24 >= 5 && horas24 < 11) {
    momentoSugerido = 'En ayunas';
  } else if (horas24 >= 11 && horas24 < 16) {
    momentoSugerido = 'Mediodía';
  } else if (horas24 >= 16 && horas24 < 20) {
    momentoSugerido = 'Post-entreno';
  } else {
    momentoSugerido = 'Noche';
  }

  return {
    hora: horas24,
    minutos,
    momentoDia: momentoSugerido,
  };
};
