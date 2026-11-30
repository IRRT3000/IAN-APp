/**
 * Espacio en casillas propias de la web (Spec 126, RF-1; INC-044).
 * En RNW 0.21 un `Pressable` con `role="checkbox"` responde a Enter pero no a Espacio, que es la tecla
 * de una casilla. `alPulsarEspacio(fn)` devuelve un `onKeyDown` para la web:
 * - Con Espacio llama a `preventDefault` (también al mantenerla, para que la página no se desplace) y,
 *   si no es una repetición del teclado (`e.repeat`), ejecuta `fn` una vez.
 * - Con cualquier otra tecla no hace nada: Enter ya lo gestiona RNW.
 * En nativo devuelve `undefined`, para no añadir nada a la vista.
 */
import { Platform } from 'react-native';

export const esTeclaEspacio = (e) => e?.key === ' ' || e?.key === 'Spacebar';

export const manejarEspacio = (e, fn) => {
  if (!esTeclaEspacio(e)) return false;
  e.preventDefault?.();
  if (e?.repeat) return false;
  fn?.();
  return true;
};

export const alPulsarEspacio = (fn) => (Platform.OS === 'web' ? (e) => manejarEspacio(e, fn) : undefined);
