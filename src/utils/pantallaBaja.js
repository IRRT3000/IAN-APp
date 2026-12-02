/**
 * Spec 245: «pantalla baja» (ventana de menos de 700 px de alto o letra a 1,3 o más). La usan Live Mode
 * (Spec 199) y la cabecera de Nutrición y Entrenos, que en pantalla baja se desplaza con la lista.
 */
import { useWindowDimensions } from 'react-native';
import { useEscalaEfectiva } from './escalaTexto';

export const ALTO_PANTALLA_BAJA = 700;
// Spec 199 (CA-2): con la letra a 1,3 o más, cabecera y pie compactos aunque la ventana sea alta.
export const ESCALA_PIE_COMPACTO = 1.3;

export const esPantallaBaja = (alto, escala) => Number(alto) < ALTO_PANTALLA_BAJA || Number(escala) >= ESCALA_PIE_COMPACTO;

export function usePantallaBaja() {
  const { height } = useWindowDimensions();
  return esPantallaBaja(height, useEscalaEfectiva());
}
