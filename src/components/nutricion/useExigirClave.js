/**
 * Spec 102: «Foto» y «Galería» leen la clave de Gemini en el momento del toque (es BYOK: puede haberse borrado o
 * añadido con la app abierta). Sin clave no se abre la cámara ni el selector: se explica lo que falta y se ofrece
 * Configuración o registrar a mano. El valor de la clave nunca sale de aquí; solo el booleano.
 */
import { useCallback, useEffect, useRef } from 'react';
import { cargarApiKeyGemini } from '../../services/apiKeyStorage';
import { mostrarAlerta } from '../../utils/alertUtils';

// Defensa 9 (App.js): el modal se abre cuando la alerta ya se cerró, para no apilar dos modales a la vez.
export const RETARDO_TRAS_ALERTA_MS = 220;

export const TITULO_SIN_CLAVE = 'Falta activar el análisis con IA';
export const MENSAJE_SIN_CLAVE =
  'Para que la IA lea la foto necesitas una clave gratuita de Google (Gemini). Puedes activarla en Configuración o registrar la comida a mano.';

/**
 * @param {{ onRegistrarAMano: () => void, onAbrirConfiguracion?: () => void, onClaveLeida: (hay: boolean) => void }} opciones
 * @returns {() => Promise<boolean>} true si hay clave; false si no la hay o ya había una comprobación en curso.
 */
export function useExigirClave({ onRegistrarAMano, onAbrirConfiguracion, onClaveLeida }) {
  const enCursoRef = useRef(false);
  const timerRef = useRef(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    []
  );

  return useCallback(async () => {
    // Candado contra el doble toque mientras se lee la clave.
    if (enCursoRef.current) return false;
    enCursoRef.current = true;
    let clave = null;
    try {
      clave = await cargarApiKeyGemini();
    } catch {
      clave = null;
    } finally {
      enCursoRef.current = false;
    }
    const hay = Boolean(clave);
    onClaveLeida?.(hay);
    if (hay) return true;
    const trasCerrar = (accion) => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        accion?.();
      }, RETARDO_TRAS_ALERTA_MS);
    };
    mostrarAlerta(TITULO_SIN_CLAVE, MENSAJE_SIN_CLAVE, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Registrar a mano', onPress: trasCerrar(onRegistrarAMano) },
      { text: 'Ir a Configuración', onPress: trasCerrar(onAbrirConfiguracion) },
    ]);
    return false;
  }, [onRegistrarAMano, onAbrirConfiguracion, onClaveLeida]);
}
