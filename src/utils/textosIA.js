/**
 * Spec 115 (RF-2): textos comunes de la IA sin clave, generalizados desde `nutricion/useExigirClave` (Spec 102).
 * Hoja sin imports de la app salvo `alertUtils`.
 */
import { mostrarAlerta } from './alertUtils';

export const TITULO_SIN_CLAVE_IA = 'Falta activar el análisis con IA';
export const MENSAJE_SIN_CLAVE_IA =
  'Para usar la IA necesitas una clave gratuita de Google (Gemini). Puedes activarla en Configuración.';
/** Nota visible bajo un botón de IA sin clave. */
export const NOTA_SIN_CLAVE_IA = 'Necesita tu clave de Gemini';
/** Final del nombre accesible de un botón de IA sin clave («Analizar mi sesión. No disponible: …»). */
export const SUFIJO_ACCESIBLE_SIN_CLAVE = 'No disponible: necesita tu clave de Gemini.';
/** RF-5: primera vez por apartado, bajo un botón de IA con clave. */
export const NOTA_PRIVACIDAD_IA = 'Se envía a Google Gemini solo lo necesario para este análisis.';

/** «Foto» + sufijo → «Foto. No disponible: necesita tu clave de Gemini.» (empieza por el texto visible, Spec 108). */
export const etiquetaSinClave = (etiqueta) => {
  const base = String(etiqueta ?? '').trim().replace(/[.:]+$/, '');
  return base ? `${base}. ${SUFIJO_ACCESIBLE_SIN_CLAVE}` : SUFIJO_ACCESIBLE_SIN_CLAVE;
};

/** Defensa 9 (App.js): la acción se lanza cuando el diálogo ya se cerró, para no apilar dos modales. */
export const RETARDO_TRAS_ALERTA_MS = 220;

/**
 * Explica por qué no se puede usar la IA y ofrece «Ir a Configuración». Nunca llama a Gemini.
 * @param {{ onIrAConfiguracion?: () => void, mensaje?: string }} [opciones]
 */
export function avisarSinClaveIA({ onIrAConfiguracion, mensaje = MENSAJE_SIN_CLAVE_IA } = {}) {
  const botones = [{ text: 'Cancelar', style: 'cancel' }];
  if (typeof onIrAConfiguracion === 'function') {
    botones.push({
      text: 'Ir a Configuración',
      onPress: () => {
        setTimeout(() => onIrAConfiguracion(), RETARDO_TRAS_ALERTA_MS);
      },
    });
  }
  mostrarAlerta(TITULO_SIN_CLAVE_IA, mensaje, botones);
}
