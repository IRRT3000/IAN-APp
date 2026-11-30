/**
 * Textos de la meta semanal según lo que cuenta (Spec 123, RF-4). Lógica pura.
 * Con `entreno` (o sin cuenta) los textos son los de siempre.
 */
import { plural } from './plural';

/** «» con entreno, « con estudio» o « con actividad». */
export const sufijoCuenta = (cuenta) => {
  if (cuenta === 'estudio') return ' con estudio';
  if (cuenta === 'cualquiera') return ' con actividad';
  return '';
};

/** «días», «días con estudio», «día con actividad»… */
export const unidadDiasMeta = (n, cuenta) => `${plural(n, 'día', 'días')}${sufijoCuenta(cuenta)}`;

/** «Esta semana entrenaste», «Esta semana estudiaste» o «Días con actividad esta semana». */
export const encabezadoSemana = (cuenta) => {
  if (cuenta === 'estudio') return 'Esta semana estudiaste';
  if (cuenta === 'cualquiera') return 'Días con actividad esta semana';
  return 'Esta semana entrenaste';
};

/** Lo que se dice cuando aún no cuenta ningún día. */
export const textoSinDias = (cuenta) => {
  if (cuenta === 'estudio') return 'aún no estudiaste';
  if (cuenta === 'cualquiera') return 'aún no hay días con actividad';
  return 'aún no entrenaste';
};

/** Opciones del selector «La meta cuenta días con» (Configuración). */
export const ETIQUETAS_CUENTA_META = Object.freeze({
  entreno: 'Entreno',
  estudio: 'Estudio',
  cualquiera: 'Cualquier área',
});

/** Aviso cuando el área elegida está desmarcada. */
export const avisoCuentaDesmarcada = (cuenta) =>
  `La meta cuenta «cualquier área» mientras ${ETIQUETAS_CUENTA_META[cuenta] ?? 'esa área'} esté desmarcado.`;
