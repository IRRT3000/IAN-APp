/**
 * Spec 102: «Foto» y «Galería» leen la clave de Gemini en el momento del toque (es BYOK: puede haberse borrado o
 * añadido con la app abierta). Sin clave no se abre la cámara ni el selector: se explica lo que falta y se ofrece
 * Configuración o registrar a mano. El valor de la clave nunca sale de aquí; solo el booleano.
 */
import { useCallback, useEffect, useRef } from 'react';
import { cargarApiKeyGemini } from '../../services/apiKeyStorage';
import { mostrarAlerta } from '../../utils/alertUtils';
import { RETARDO_TRAS_ALERTA_MS, TITULO_SIN_CLAVE_IA } from '../../utils/textosIA';

// Spec 115: el retardo y el título viven en `utils/textosIA` (los comparten todos los botones de IA).
export { RETARDO_TRAS_ALERTA_MS };

export const TITULO_SIN_CLAVE = TITULO_SIN_CLAVE_IA;
export const MENSAJE_SIN_CLAVE =
  'Para que la IA lea la foto, actívala gratis en Configuración: solo necesitas una clave de Google. También puedes registrar la comida a mano.'; // Spec 250

/**
 * El candado cubre la lectura de la clave y la acción (abrir la cámara o el selector): un segundo toque mientras
 * tanto no lanza otra cámara ni otra alerta.
 * @param {{ onRegistrarAMano: () => void, onAbrirConfiguracion?: () => void, onClaveLeida: (hay: boolean) => void }} opciones
 * @returns {(accion: () => Promise<any>|any) => Promise<boolean>} ejecuta `accion` solo con clave; true si la ejecutó.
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

  return useCallback(
    async (accion) => {
      // Candado contra el doble toque mientras se lee la clave y mientras dura la acción.
      if (enCursoRef.current) return false;
      enCursoRef.current = true;
      try {
        let clave = null;
        try {
          clave = await cargarApiKeyGemini();
        } catch {
          clave = null;
        }
        const hay = Boolean(clave);
        onClaveLeida?.(hay);
        if (hay) {
          await accion?.();
          return true;
        }
        const trasCerrar = (abrir) => () => {
          if (timerRef.current) clearTimeout(timerRef.current);
          timerRef.current = setTimeout(() => {
            timerRef.current = null;
            abrir?.();
          }, RETARDO_TRAS_ALERTA_MS);
        };
        mostrarAlerta(TITULO_SIN_CLAVE, MENSAJE_SIN_CLAVE, [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Registrar a mano', onPress: trasCerrar(onRegistrarAMano) },
          { text: 'Ir a Configuración', onPress: trasCerrar(onAbrirConfiguracion) },
        ]);
        return false;
      } finally {
        enCursoRef.current = false;
      }
    },
    [onRegistrarAMano, onAbrirConfiguracion, onClaveLeida]
  );
}
