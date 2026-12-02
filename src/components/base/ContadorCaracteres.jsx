import React, { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { Text } from './Texto';
import { TOKENS } from '../../theme/tokens';
import { anunciar } from '../../utils/accesibilidad';

/**
 * Spec 107 (RF-7): «n/max» debajo de un campo con tope. Al llegar al tope usa el color de aviso
 * (`danger`, no hay otro token de aviso) y anuncia «Máximo N caracteres» una vez cada vez que se llega.
 */
export default function ContadorCaracteres({ actual = 0, max, style }) {
  const enTope = actual >= max;
  // Si se abre ya en el tope (edición), no se anuncia hasta volver a llegar.
  const anunciadoRef = useRef(actual >= max);

  useEffect(() => {
    if (enTope && !anunciadoRef.current) {
      anunciadoRef.current = true;
      anunciar(`Máximo ${max} caracteres`);
    } else if (!enTope) {
      anunciadoRef.current = false;
    }
  }, [enTope, max]);

  return (
    <Text
      style={[styles.contador, enTope && styles.contadorEnTope, style]}
      maxFontSizeMultiplier={TOKENS.escalaTexto?.compacta}
      accessibilityLabel={`${actual} de ${max} caracteres`}
    >
      {`${actual}/${max}`}
    </Text>
  );
}

const styles = StyleSheet.create({
  contador: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '600',
    textAlign: 'right',
    marginTop: TOKENS.spacing.xs,
  },
  contadorEnTope: {
    color: TOKENS.colors.danger,
  },
});
