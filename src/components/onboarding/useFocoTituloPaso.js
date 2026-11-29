/**
 * Foco en el título del paso al cambiar de escena (Spec 095, RF-7 y M3).
 * Solo en la web: sin esto, el foco vuelve al inicio de la página tras «Empezar» y al acabar.
 * El primer render no enfoca nada, porque al abrir el modal ya lo hace `ModalAccesible`.
 * En el móvil se mantiene el anuncio «Paso N de M».
 */
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

export function enfocarNodo(nodo) {
  if (!nodo || typeof nodo.focus !== 'function') return false;
  // Igual que `enfocarDialogo` de ModalAccesible: un título no es enfocable sin tabindex.
  if (typeof nodo.setAttribute === 'function' && !(typeof nodo.hasAttribute === 'function' && nodo.hasAttribute('tabindex'))) {
    nodo.setAttribute('tabindex', '-1');
  }
  nodo.focus({ preventScroll: true });
  return true;
}

export function useFocoTituloPaso({ escena, visible, refTitulo, esWeb = Platform.OS === 'web' }) {
  const escenaPrevia = useRef(null);

  useEffect(() => {
    if (!visible) {
      escenaPrevia.current = null;
      return;
    }
    if (escenaPrevia.current === null) {
      escenaPrevia.current = escena;
      return;
    }
    if (escenaPrevia.current === escena) return;
    escenaPrevia.current = escena;
    if (!esWeb) return;
    enfocarNodo(refTitulo?.current);
  }, [escena, visible, esWeb, refTitulo]);
}
