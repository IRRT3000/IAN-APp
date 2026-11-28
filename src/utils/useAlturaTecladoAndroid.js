/**
 * Altura que tapa el teclado en Android para modales a pantalla completa (Spec 035).
 * Con edge-to-edge (SDK 58) la ventana de un Modal opaco no encoge con el teclado y
 * KeyboardAvoidingView no lo compensa ahí; el modal suma esta altura como paddingBottom.
 * En iOS y web devuelve siempre 0 (iOS usa KeyboardAvoidingView con `padding`).
 */
import { useEffect, useState } from 'react';
import { Dimensions, Keyboard, Platform } from 'react-native';

// `endCoordinates.height` no incluye la barra de navegación (≈24–48 dp). Si la distancia desde el borde del
// teclado al fondo de la pantalla supera la altura en más que esto, no es la barra: es otra ventana debajo
// (pantalla dividida, ventana libre), y se usa solo la altura del teclado.
export const MAX_BARRA_NAVEGACION = 64;

export function alturaTapadaPorTeclado(coordenadas, altoPantalla) {
  const alto = Number(coordenadas?.height);
  const y = Number(coordenadas?.screenY);
  const base = Number.isFinite(alto) && alto > 0 ? alto : 0;
  if (base === 0) return 0;
  const desdeArriba = Number.isFinite(y) && Number.isFinite(altoPantalla) ? altoPantalla - y : 0;
  const valor = desdeArriba > base && desdeArriba - base <= MAX_BARRA_NAVEGACION ? desdeArriba : base;
  return Math.round(valor);
}

const medir = (coordenadas) => alturaTapadaPorTeclado(coordenadas, Dimensions.get('screen').height);

export function useAlturaTecladoAndroid() {
  // Si el modal se monta con el teclado ya abierto, parte de las métricas actuales.
  const [altura, setAltura] = useState(() =>
    Platform.OS === 'android' && typeof Keyboard.metrics === 'function' ? medir(Keyboard.metrics()) : 0
  );

  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const mostrar = Keyboard.addListener('keyboardDidShow', (e) => setAltura(medir(e?.endCoordinates)));
    const ocultar = Keyboard.addListener('keyboardDidHide', () => setAltura(0));
    return () => {
      mostrar.remove();
      ocultar.remove();
    };
  }, []);

  return altura;
}
