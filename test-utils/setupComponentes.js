/**
 * Setup de simulados para tests de componentes (Spec 022, plan §1b).
 * Se importa en la primera línea de cada test de componentes; NO se registra de forma global
 * para no alterar las suites de servicios.
 */
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  selectionAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy', Rigid: 'rigid', Soft: 'soft' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));
jest.mock('expo-image-picker', () => ({
  launchCameraAsync: jest.fn(() => Promise.resolve({ canceled: true })),
  launchImageLibraryAsync: jest.fn(() => Promise.resolve({ canceled: true })),
  requestCameraPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted', granted: true })),
  requestMediaLibraryPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted', granted: true })),
}));
jest.mock('react-native-safe-area-context', () => {
  const insets = { top: 47, bottom: 34, left: 0, right: 0 };
  return {
    SafeAreaProvider: ({ children }) => children,
    SafeAreaView: ({ children }) => children,
    useSafeAreaInsets: () => insets,
    useSafeAreaFrame: () => ({ x: 0, y: 0, width: 375, height: 812 }),
  };
});
require('react-native-gesture-handler/jestSetup');
// Spec 158: la tarjeta del día se congela por fecha en la memoria de la sesión; cada test empieza una sesión nueva.
beforeEach(() => {
  require('../src/utils/tarjetaDelDia').limpiarTarjetasDelDia();
});
// Spec 117: voz del resumen del día (las pruebas leen las llamadas de `speak`/`stop`).
jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(() => Promise.resolve()),
  getAvailableVoicesAsync: jest.fn(() => Promise.resolve([{ identifier: 'es-es-x', language: 'es-ES', name: 'es' }])),
  isSpeakingAsync: jest.fn(() => Promise.resolve(false)),
}));
jest.mock('expo-audio', () => ({
  setAudioModeAsync: jest.fn(() => Promise.resolve()),
  createAudioPlayer: jest.fn(() => ({
    volume: 1,
    seekTo: jest.fn(() => Promise.resolve()),
    play: jest.fn(),
    remove: jest.fn(),
  })),
}));

// Spec 085: compartir imagen. Por defecto no hay menú de compartir (la acción no aparece).
jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(() => Promise.resolve(false)),
  shareAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock('react-native-view-shot', () => ({
  captureRef: jest.fn(() => Promise.resolve('file://captura.png')),
}));

// Spec 087: notificaciones locales simuladas (sin permiso por defecto).
jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(() => Promise.resolve({ granted: false })),
  requestPermissionsAsync: jest.fn(() => Promise.resolve({ granted: false })),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve()),
  getAllScheduledNotificationsAsync: jest.fn(() => Promise.resolve([])),
  cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()),
  scheduleNotificationAsync: jest.fn(() => Promise.resolve('id')),
  // Spec 120 (B1): aviso de fin de descanso.
  dismissNotificationAsync: jest.fn(() => Promise.resolve()),
  AndroidImportance: { DEFAULT: 3 },
  SchedulableTriggerInputTypes: { DATE: 'date', TIME_INTERVAL: 'timeInterval' },
}));

// Spec 045: EntradaSuave recuerda a nivel de módulo qué claves ya animó; se reinicia antes de cada
// test para que los snapshots no dependan del orden de ejecución.
beforeEach(() => {
  require('../src/components/base/EntradaSuave').__reiniciarEntradasParaTests();
  // Spec 103: tamaño de texto «Normal» y animaciones activas al empezar cada test.
  require('../src/utils/estadoPantalla').__reiniciarPantallaParaTests();
  // Spec 107 (RF-3): un modal cerrado en el test anterior no bloquea las pestañas del siguiente.
  require('../src/utils/ultimoCierreModal').__reiniciarUltimoCierreModalParaTests();
  // Spec 115: cada test empieza sin saber si hay clave de Gemini y sin notas de privacidad reclamadas.
  require('../src/utils/useClaveIA').__reiniciarClaveIAParaTests();
  require('../src/services/avisoPrivacidadIA').__reiniciarAvisoPrivacidadParaTests();
});

// Spec 091: cámara del escáner. `useCameraPermissions` concede por defecto; los tests lo cambian con mockReturnValue.
jest.mock('expo-camera', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    CameraView: (props) => React.createElement(View, { testID: 'camara', ...props }),
    useCameraPermissions: jest.fn(() => [{ granted: true, canAskAgain: true }, jest.fn(), jest.fn()]),
  };
});
