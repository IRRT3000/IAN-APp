/**
 * Spec 144: anillo de foco de teclado más grueso en la web.
 * React Native Web pone `outline-style: none` en línea en TextInput y Pressable, así que la regla
 * lleva `!important`. Grosor 2 px y, con la letra «Más grande» (`muy_grande`), 3 px; blanco cálido y
 * separado 2 px del control. Los títulos siguen sin marco (Spec 137, regla en `public/index.html`).
 * En nativo no hace nada.
 */
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { TOKENS } from '../theme/tokens';
import { useTamanoTexto } from './estadoPantalla';

export const ID_ESTILO_ANILLO_FOCO = 'ixn-anillo-foco';
export const GROSOR_FOCO_NORMAL = 2;
export const GROSOR_FOCO_GRANDE = 3;

/** Grosor del anillo según el tamaño de texto elegido. */
export const grosorAnilloFoco = (tamanoTexto) =>
  tamanoTexto === 'muy_grande' ? GROSOR_FOCO_GRANDE : GROSOR_FOCO_NORMAL;

/** Regla CSS del anillo de foco con el grosor dado. */
export const cssAnilloFoco = (grosor) =>
  `:focus-visible { outline: ${grosor}px solid ${TOKENS.colors.accentWhite} !important; outline-offset: 2px !important; }`;

/** Crea o actualiza el <style> del anillo. Se llama una vez desde App.js. */
export function useAnilloFocoWeb() {
  const tamanoTexto = useTamanoTexto();
  const grosor = grosorAnilloFoco(tamanoTexto);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined' || !document.head) return undefined;
    let estilo = document.getElementById(ID_ESTILO_ANILLO_FOCO);
    if (!estilo) {
      estilo = document.createElement('style');
      estilo.id = ID_ESTILO_ANILLO_FOCO;
      document.head.appendChild(estilo);
    }
    estilo.textContent = cssAnilloFoco(grosor);
    return () => {
      estilo.parentNode?.removeChild(estilo);
    };
  }, [grosor]);
}
