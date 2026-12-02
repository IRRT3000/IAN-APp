/**
 * Spec 262 (CA-3): en el teléfono el texto de la clave sigue diciendo «almacenamiento seguro de tu teléfono».
 * Archivo aparte porque `ES_WEB` se fija al importar el panel (la web se prueba en spec262.test.js).
 */
import '../test-utils/setupComponentes';
import { Platform } from 'react-native';
import { TEXTO_CLAVE_GUARDADA } from '../src/components/PanelConfiguracionLateral';

// Gesture Handler 3 instala enlaces de Worklets en un setImmediate que fallan en Jest: se simula el gesto (como spec251).
jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const encadenable = () => new Proxy({}, { get: () => () => encadenable() });
  return {
    GestureHandlerRootView: ({ children, style }) => React.createElement(require('react-native').View, { style }, children),
    GestureDetector: ({ children }) => children,
    Gesture: { Pan: encadenable, Tap: encadenable },
  };
});

test('en el teléfono, al guardar la clave dice «almacenamiento seguro de tu teléfono»', () => {
  expect(Platform.OS).not.toBe('web');
  expect(TEXTO_CLAVE_GUARDADA).toBe('Clave validada y guardada en el almacenamiento seguro de tu teléfono.');
});
