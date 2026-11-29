import { Alert, Platform } from 'react-native';
import { pedirDialogo } from './dialogoApp';

/**
 * Utilidad universal de alertas multiplataforma (Mobile & Web).
 * En Android/iOS nativo invoca Alert.alert con los mismos argumentos.
 * En Web (PWA/navegador), donde Alert.alert no ejecuta callbacks, pide el diálogo de la app
 * (<DialogoApp/>, Spec 096): muestra todos los botones en orden y cada `onPress` se ejecuta solo
 * al pulsarlo. Nunca usa los avisos del navegador.
 *
 * @param {string} titulo
 * @param {string} [mensaje]
 * @param {Array<{ text: string, style?: 'default' | 'cancel' | 'destructive', onPress?: () => void }>} [botones]
 */
export function mostrarAlerta(titulo, mensaje, botones = [{ text: 'OK' }]) {
  const listaBotones = Array.isArray(botones) && botones.length > 0 ? botones : [{ text: 'OK' }];

  if (Platform.OS === 'web') {
    pedirDialogo({ titulo, mensaje, botones: listaBotones });
    return;
  }

  Alert.alert(titulo, mensaje, listaBotones);
}
