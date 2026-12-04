/**
 * Fila con interruptor (Spec 105c, RF-c3): toda la fila (icono, título y descripción, ≥ 44 de alto) cambia el valor.
 * - Web: una sola parada de Tab, la del `input role="switch"` del Switch de RNW (cambia con Espacio; Enter con
 *   `onKeyDown` propio, porque un checkbox nativo no reacciona a Enter). La fila no es enfocable ni tiene rol,
 *   y el Switch no recibe `accessibilityRole` (si lo recibe, RNW pinta un segundo elemento enfocable sin respuesta).
 * - Nativo: la fila es el elemento accesible (rol `switch`, `aria-checked`, nombre del título) y el Switch no se
 *   anuncia aparte.
 * En las dos plataformas el Switch está dentro de un `View pointerEvents="none"`: un toque sobre él lo recibe la fila,
 * así que `onCambiar` se llama una sola vez (nunca a la vez por la fila y por el control).
 * Spec 121 (B6): con `deshabilitado` la fila y el Switch no cambian el valor y se pintan atenuados; en nativo la fila
 * lleva `aria-disabled`, y en la web el `disabled` va al `input` del Switch (nunca a un `role="button"`, INC-035).
 * `nota` es un texto visible bajo la descripción que también va en `accessibilityHint`.
 */
import React from 'react';
import { Platform, StyleSheet, Switch, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Pulsable from './Pulsable';
import { Text } from './Texto';
import { TOKENS } from '../../theme/tokens';

const C = TOKENS.colors;

export default function InterruptorFila({
  icono,
  titulo,
  // Spec 237: nombre accesible propio (empieza por el título); sin él, el título.
  etiqueta,
  descripcion,
  valor,
  onCambiar,
  style,
  testID,
  deshabilitado = false,
  nota,
}) {
  const activo = Boolean(valor);
  const nombre = etiqueta || titulo;
  const cambiar = () => {
    if (deshabilitado) return;
    onCambiar?.(!activo);
  };
  const alCambiarControl = (v) => {
    if (deshabilitado) return;
    onCambiar?.(Boolean(v));
  };
  const pista = [typeof descripcion === 'string' ? descripcion : null, nota || null].filter(Boolean).join('. ') || undefined;
  const esWeb = Platform.OS === 'web';

  // En la web, el Pressable de RNW pone tabIndex 0 si no se le da otro: -1 lo saca del orden de Tab.
  const propsFila = esWeb
    ? { focusable: false, tabIndex: -1 }
    : {
        accessibilityRole: 'switch',
        'aria-checked': activo,
        ...(deshabilitado ? { 'aria-disabled': true } : {}),
        accessibilityLabel: nombre,
        accessibilityHint: pista,
      };
  const propsControl = esWeb
    ? {
        accessibilityLabel: nombre,
        ...(deshabilitado ? { disabled: true } : {}),
        onValueChange: alCambiarControl,
        onKeyDown: (e) => {
          if (e?.key === 'Enter') {
            e.preventDefault?.();
            cambiar();
          }
        },
        style: styles.controlWeb,
      }
    : {
        accessible: false,
        importantForAccessibility: 'no-hide-descendants',
        ...(deshabilitado ? { disabled: true } : {}),
        onValueChange: alCambiarControl,
      };

  return (
    <Pulsable {...propsFila} testID={testID} onPress={cambiar} style={[styles.fila, style]}>
      {icono ? <Feather name={icono} size={16} color={deshabilitado ? C.textMuted : C.textSecondary} /> : null}
      <View style={styles.textos}>
        <Text style={[styles.titulo, deshabilitado ? styles.tituloApagado : null]}>{titulo}</Text>
        {descripcion ? <Text style={styles.descripcion}>{descripcion}</Text> : null}
        {nota ? <Text style={styles.descripcion}>{nota}</Text> : null}
      </View>
      <View pointerEvents="none">
        <Switch
          {...propsControl}
          value={activo}
          // Spec 303 (CA-6): apagado, pista borderControl y pulgar textPrimary (≥ 3:1 frente a pista y fondo).
          trackColor={{ false: C.borderControl, true: C.accent }}
          thumbColor={C.textPrimary}
          // Spec 182: en la web, RN-web pinta el botón encendido con su verde azulado por defecto.
          // Spec 213: encendido, botón claro para que se distinga de apagado.
          activeThumbColor={C.textPrimary}
          ios_backgroundColor={C.borderControl}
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
  tituloApagado: { color: C.textMuted },
  descripcion: { ...TOKENS.typography.caption, fontWeight: '400', color: C.textMuted, marginTop: TOKENS.spacing.xs },
  controlWeb: { height: 24, width: 48 },
});
