/**
 * Escala del texto con el tamaño elegido en Configuración (Spec 103, RF-2).
 *
 * El tope de cada texto es su `maxFontSizeMultiplier` (o TOKENS.escalaTexto.max si no lo trae o no es
 * un número positivo). El factor de la app nunca pasa de ese tope, y la letra del sistema se limita
 * para que la suma de los dos tampoco lo pase: se escala el estilo por `f` y el multiplicador del
 * sistema queda en `tope / f` (siempre ≥ 1, porque f ≤ tope).
 */
import { useWindowDimensions, PixelRatio, StyleSheet } from 'react-native';
import { TOKENS } from '../theme/tokens';
import { useFactorTexto } from './estadoPantalla';

const esPositivo = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0;

/** Tope de un texto: su `maxFontSizeMultiplier` si es un número positivo; si no, 1,4. */
export const topeEscala = (maxFontSizeMultiplier) =>
  esPositivo(maxFontSizeMultiplier) ? maxFontSizeMultiplier : TOKENS.escalaTexto.max;

/**
 * @param {any} estilo estilo de RN (objeto, arreglo, número o undefined)
 * @param {number} factorApp 1, 1,15 o 1,3
 * @param {number} [maxFontSizeMultiplier]
 * @returns {{ style: any, maxFontSizeMultiplier: number }}
 */
export function escalarEstilo(estilo, factorApp, maxFontSizeMultiplier) {
  const tope = topeEscala(maxFontSizeMultiplier);
  const factor = esPositivo(factorApp) ? factorApp : 1;
  const f = Math.max(1, Math.min(factor, tope));
  if (f === 1) return { style: estilo, maxFontSizeMultiplier: tope };

  const plano = StyleSheet.flatten(estilo) || {};
  const tieneFuente = esPositivo(plano.fontSize);
  const tieneAltura = esPositivo(plano.lineHeight);
  const multiplicador = tope / f;
  // Un Text anidado sin fontSize hereda el del padre, que ya viene escalado: no gana uno propio.
  if (!tieneFuente && !tieneAltura) return { style: estilo, maxFontSizeMultiplier: multiplicador };

  const escalado = { ...plano };
  if (tieneFuente) escalado.fontSize = plano.fontSize * f;
  if (tieneAltura) escalado.lineHeight = plano.lineHeight * f;
  return { style: escalado, maxFontSizeMultiplier: multiplicador };
}

/**
 * Escala real del texto: letra del sistema × factor de la app, con el tope de 1,4.
 * La usa la Spec 104 (`columnasAnillos`) para decidir cuántas columnas caben.
 * @param {number} fontScale
 * @param {number} factorApp
 */
export const escalaEfectiva = (fontScale, factorApp) => {
  const fs = esPositivo(fontScale) ? fontScale : 1;
  const fa = esPositivo(factorApp) ? factorApp : 1;
  return Math.min(fs * fa, TOKENS.escalaTexto.max);
};

/** Hook reactivo: `escalaEfectiva(fontScale del sistema, factor de la app)`. */
export function useEscalaEfectiva() {
  const { fontScale } = useWindowDimensions();
  const factor = useFactorTexto();
  return escalaEfectiva(esPositivo(fontScale) ? fontScale : PixelRatio.getFontScale(), factor);
}
