/**
 * Constantes, utilidades y subcomponentes de módulo.
 * Extraído sin cambios de CambioFisicoView.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 */

export const MAX_FOTOS_POR_ANALISIS = 10;

export const MOMENTOS_DIA = ['En ayunas', 'Mediodía', 'Post-entreno', 'Noche'];

export const PASOS_BASCULA = [-1.0, -0.5, -0.1, 0.1, 0.5, 1.0];

export const obtenerEstadoHoraInicial = (fecha = new Date()) => {
  const horas24 = fecha.getHours();
  const minutos = fecha.getMinutes();
  const periodo = horas24 >= 12 ? 'PM' : 'AM';
  const hora12 = horas24 % 12 === 0 ? 12 : horas24 % 12;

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
    hora: hora12,
    minutos,
    periodo,
    momentoDia: momentoSugerido,
  };
};

export const formatearHora12h = (hora, minutos, periodo) => {
  const hh = String(hora).padStart(2, '0');
  const mm = String(minutos).padStart(2, '0');
  return `${hh}:${mm} ${periodo}`;
};
