/**
 * Fila con interruptor (Spec 105c, RF-c3): toda la fila (icono, título y descripción, ≥ 44 de alto) cambia el valor.
 * - Web: una sola parada de Tab, la del `input role="switch"` del Switch de RNW (cambia con Espacio; Enter con
 *   `onKeyDown` propio, porque un checkbox nativo no reacciona a Enter). La fila no es enfocable ni tiene rol,
 *   y el Switch no recibe `accessibilityRole` (si lo recibe, RNW pinta un segundo elemento enfocable sin respuesta).
 * - Nativo: la fila es el elemento accesible (rol `switch`, `aria-checked`, nombre del título) y el Switch no se
 *   anuncia aparte.
 * En las dos plataformas el Switch está dentro de un `View pointerEvents="none"`: un toque sobre él lo recibe la fila,
 * así que `onCambiar` se llama una sola vez (nunca a la vez por la fila y por el control).
 */
import React from 'react';
import { Platform, StyleSheet, Switch, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Pulsable from './Pulsable';
import { Text } from './Texto';
import { TOKENS } from '../../theme/tokens';

const C = TOKENS.colors;

export default function InterruptorFila({ icono, titulo, descripcion, valor, onCambiar, style, testID }) {
  const activo = Boolean(valor);
  const cambiar = () => onCambiar?.(!activo);
  const esWeb = Platform.OS === 'web';

  // En la web, el Pressable de RNW pone tabIndex 0 si no se le da otro: -1 lo saca del orden de Tab.
  const propsFila = esWeb
    ? { focusable: false, tabIndex: -1 }
    : {
        accessibilityRole: 'switch',
        'aria-checked': activo,
        accessibilityLabel: titulo,
        accessibilityHint: typeof descripcion === 'string' ? descripcion : undefined,
      };
  const propsControl = esWeb
    ? {
        accessibilityLabel: titulo,
        onValueChange: (v) => onCambiar?.(Boolean(v)),
        onKeyDown: (e) => {
          if (e?.key === 'Enter') {
            e.preventDefault?.();
            cambiar();
          }
        },
        style: styles.controlWeb,
      }
    : { accessible: false, importantForAccessibility: 'no-hide-descendants', onValueChange: (v) => onCambiar?.(Boolean(v)) };

  return (
    <Pulsable {...propsFila} testID={testID} onPress={cambiar} style={[styles.fila, style]}>
      {icono ? <Feather name={icono} size={16} color={C.textSecondary} /> : null}
      <View style={styles.textos}>
        <Text style={styles.titulo}>{titulo}</Text>
        {descripcion ? <Text style={styles.descripcion}>{descripcion}</Text> : null}
      </View>
      <View pointerEvents="none">
        <Switch
          {...propsControl}
          value={activo}
          trackColor={{ false: C.borderStrong, true: C.textPrimary }}
          thumbColor={activo ? C.canvas : C.textSecondary}
          ios_backgroundColor={C.borderStrong}
        />
      </View>
    </Pulsable>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.ms,
    minHeight: TOKENS.touchTarget.minSize,
  },
  textos: { flex: 1 },
  titulo: { ...TOKENS.typography.callout, fontWeight: '600', color: C.textPrimary },
  descripcion: { ...TOKENS.typography.caption, fontWeight: '400', color: C.textMuted, marginTop: TOKENS.spacing.xs },
  controlWeb: { height: 24, width: 48 },
});
