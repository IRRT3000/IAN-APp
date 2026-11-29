/**
 * Confirmar antes de descartar (Spec 096, RF-1 a RF-4). Cualquier salida sin guardar de un formulario
 * (X, «Cancelar», Atrás o Escape) llama a `pedirCierre()`: sin cambios cierra; con cambios pregunta con
 * los mismos textos que Live Mode al editar. El cierre tras guardar sigue llamando a `onCerrar` directo.
 */
import { useCallback, useRef } from 'react';
import { mostrarAlerta } from './alertUtils';

export const TEXTOS_DESCARTE = {
  titulo: 'Descartar cambios',
  mensaje: '¿Descartar los cambios?',
  seguir: 'Seguir editando',
  descartar: 'Descartar',
};

export function useConfirmarDescarte({ hayCambios, onCerrar }) {
  // Mientras la pregunta está abierta, un segundo Escape o toque en la X no abre otra.
  const preguntandoRef = useRef(false);
  return useCallback(() => {
    if (preguntandoRef.current) return;
    const cerrar = () => {
      if (typeof onCerrar === 'function') onCerrar();
    };
    if (!hayCambios) {
      cerrar();
      return;
    }
    preguntandoRef.current = true;
    mostrarAlerta(TEXTOS_DESCARTE.titulo, TEXTOS_DESCARTE.mensaje, [
      {
        text: TEXTOS_DESCARTE.seguir,
        style: 'cancel',
        onPress: () => {
          preguntandoRef.current = false;
        },
      },
      {
        text: TEXTOS_DESCARTE.descartar,
        style: 'destructive',
        onPress: () => {
          preguntandoRef.current = false;
          cerrar();
        },
      },
    ]);
  }, [hayCambios, onCerrar]);
}

export default useConfirmarDescarte;
