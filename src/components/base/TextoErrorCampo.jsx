import React from 'react';
import { Platform } from 'react-native';
import { Text } from './Texto';

/**
 * Spec 108 (B2): texto de error de un campo. Solo en la web lleva `role="alert"` (y `aria-live`), para que
 * el lector lo lea al aparecer; en nativo lo anuncia el `anunciarError` de quien valida (B3).
 * Acepta las mismas props que `Text` (p. ej. `nativeID` para el `aria-describedby` del campo).
 */
export default function TextoErrorCampo({ children, ...props }) {
  if (children === null || children === undefined || children === false || children === '') return null;
  const propsWeb = Platform.OS === 'web' ? { accessibilityRole: 'alert', 'aria-live': 'assertive' } : null;
  return (
    <Text {...props} {...propsWeb}>
      {children}
    </Text>
  );
}
