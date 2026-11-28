import { Platform, Vibration } from 'react-native';
import * as Haptics from 'expo-haptics';
import { hapticosActivos } from '../utils/estadoHapticos';

// Spec 075: sin hápticos en la web ni con «Vibraciones» apagado en Configuración.
const sinHapticos = () => Platform.OS === 'web' || !hapticosActivos();

/**
 * Emite el primer pulso háptico ligero al iniciar la presión del botón de eliminar (onPressIn).
 * Usa expo-haptics y cae en Vibration.vibrate(30) si el motor háptico no está disponible.
 */
export const vibrarInicioPresionBorrado = async () => {
  if (sinHapticos()) {
    return;
  }

  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    try {
      Vibration.vibrate(30);
    } catch {
      // Dispositivo sin vibrador
    }
  }
};

/**
 * Emite el segundo pulso háptico firme al completar 1 segundo de presión (onLongPress).
 * Usa expo-haptics (Warning) y además refuerza con Vibration.vibrate(120) en caso de fallo.
 */
export const vibrarConfirmacionBorrado = async () => {
  if (sinHapticos()) {
    return;
  }

  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  } catch {
    try {
      Vibration.vibrate(120);
    } catch {
      // Dispositivo sin vibrador
    }
  }
};

/**
 * Emite un pulso háptico inmediato al pulsar en un solo toque el botón
 * "Comparar con registro anterior" (RF-15).
 */
export const vibrarToqueComparacion = async () => {
  if (sinHapticos()) {
    return;
  }

  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch {
    try {
      Vibration.vibrate(45);
    } catch {
      // Dispositivo sin vibrador
    }
  }
};

/**
 * Emite un micro-pulso háptico suave al ajustar el peso en la báscula circular moderna
 * o al cambiar la hora/momento del día (RF-9, RF-10).
 */
export const vibrarSeleccionBascula = async () => {
  if (sinHapticos()) {
    return;
  }

  try {
    await Haptics.selectionAsync();
  } catch {
    try {
      Vibration.vibrate(15);
    } catch {
      // Dispositivo sin vibrador
    }
  }
};

export const vibrarAjusteBascula = vibrarSeleccionBascula;

/**
 * Emite un pulso háptico ligero al añadir una nueva serie en Live Mode (RF-10).
 */
export const vibrarSerieAgregada = async () => {
  if (sinHapticos()) {
    return;
  }

  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    try {
      Vibration.vibrate(20);
    } catch {
      // Dispositivo sin vibrador
    }
  }
};

/**
 * Emite un pulso háptico de notificación exitosa al concluir y consolidar un ejercicio (RF-15).
 */
export const vibrarEjercicioCompletado = async () => {
  if (sinHapticos()) {
    return;
  }

  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    try {
      Vibration.vibrate([0, 50, 70, 90]);
    } catch {
      // Dispositivo sin vibrador
    }
  }
};


/**
 * Hápticos de RESULTADO de una operación asíncrona (Spec 024, RF-4): éxito, error y aviso.
 * Se sienten aunque el usuario no esté mirando la pantalla (p. ej. un análisis de IA de varios segundos).
 * @param {'Success'|'Error'|'Warning'} tipo
 */
const vibrarNotificacion = async (tipo) => {
  if (sinHapticos()) {
    return;
  }

  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType[tipo]);
  } catch {
    // Dispositivo sin motor háptico: el resultado ya se muestra y se anuncia
  }
};

export const vibrarExito = () => vibrarNotificacion('Success');
export const vibrarError = () => vibrarNotificacion('Error');
export const vibrarAviso = () => vibrarNotificacion('Warning');

/**
 * Spec 075: toque ligero al pulsar (botón principal y tarjetas). Como mucho uno cada 80 ms.
 */
let ultimoToque = 0;
export const vibrarToqueLigero = () => {
  if (sinHapticos()) return;
  const ahora = Date.now();
  if (ahora - ultimoToque < 80) return;
  ultimoToque = ahora;
  Haptics.selectionAsync().catch(() => {});
};

export const __reiniciarToqueLigeroParaTests = () => {
  ultimoToque = 0;
};
