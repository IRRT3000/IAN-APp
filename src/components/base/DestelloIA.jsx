/**
 * Spec 167 (CA-1, CA-3): «destello», la única marca visual de la IA en la app. Estrella de 4 puntas en SVG.
 * Es decorativa: va oculta al lector (el nombre del botón ya dice lo que hace o por qué no está disponible).
 */
import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { TOKENS } from '../../theme/tokens';

// Estrella de 4 puntas con lados curvos hacia dentro, en una caja de 24 × 24.
const RUTA_DESTELLO = 'M12 2C12.7 7.4 16.6 11.3 22 12C16.6 12.7 12.7 16.6 12 22C11.3 16.6 7.4 12.7 2 12C7.4 11.3 11.3 7.4 12 2Z';

export default function DestelloIA({ tamano = 16, color = TOKENS.colors.accent, style, testID = 'destello-ia' }) {
  return (
    <View
      testID={testID}
      style={[{ width: tamano, height: tamano }, style]}
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={tamano} height={tamano} viewBox="0 0 24 24">
        <Path d={RUTA_DESTELLO} fill={color} />
      </Svg>
    </View>
  );
}
