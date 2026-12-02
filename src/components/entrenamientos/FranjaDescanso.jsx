/**
 * Franja del descanso entre series en Live Mode (Spec 031, RF-4). Sin lógica: la cuenta la lleva el hook.
 * No es región en vivo: los anuncios los hace Live Mode al empezar y al terminar.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Tocable from '../base/Tocable';
import { Feather } from '@expo/vector-icons';
import { Text } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';

export const formatearCuenta = (segundos) => {
  const s = Math.max(0, Math.floor(Number(segundos) || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export default function FranjaDescanso({ restante, terminado, onSumar, onSaltar, incrustada = false, compacta = false }) {
  return (
    <View
      style={[
        styles.franja,
        incrustada && styles.franjaIncrustada,
        compacta && styles.franjaCompacta,
        terminado && styles.franjaTerminada,
      ]}
    >
      <View style={styles.bloqueTexto} accessible accessibilityRole="timer" accessibilityLabel={terminado ? 'Descanso terminado' : 'Descanso en curso'}>
        <Feather
          name={terminado ? 'check-circle' : 'clock'}
          size={16}
          color={terminado ? TOKENS.colors.textInverse : TOKENS.colors.textPrimary}
          style={{ marginRight: compacta ? 6 : 8 }}
        />
        <Text
          style={[styles.texto, terminado && styles.textoTerminado]}
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {terminado ? 'Descanso terminado' : `Descanso ${formatearCuenta(restante)}`}
        </Text>
      </View>
      {terminado ? null : (
        <View style={styles.acciones}>
          <Tocable
            accessibilityRole="button"
            accessibilityLabel="Sumar 15 segundos"
            style={[styles.boton, compacta && styles.botonCompacto]}
            onPress={onSumar}
          >
            <Text style={styles.textoBoton}>+15 s</Text>
          </Tocable>
          <Tocable
            accessibilityRole="button"
            accessibilityLabel="Saltar descanso"
            style={[styles.boton, compacta && styles.botonCompacto]}
            onPress={onSaltar}
          >
            <Text style={styles.textoBoton}>Saltar</Text>
          </Tocable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  franja: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.borderDefault,
    paddingHorizontal: TOKENS.spacing.md,
    paddingVertical: TOKENS.spacing.sm,
  },
  // Dentro de la barra inferior de Live Mode: tarjeta redondeada en lugar de borde superior.
  franjaIncrustada: {
    borderTopWidth: 0,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    borderRadius: TOKENS.radii.md,
  },
  // Spec 133: en ventanas bajas, menos relleno para que quepa en una línea (los toques siguen en 44 px).
  franjaCompacta: { paddingHorizontal: TOKENS.spacing.sm, paddingVertical: 0 },
  botonCompacto: { paddingHorizontal: TOKENS.spacing.sm },
  franjaTerminada: { backgroundColor: TOKENS.colors.accentWhite },
  bloqueTexto: { flexDirection: 'row', alignItems: 'center', minHeight: TOKENS.touchTarget.minSize },
  texto: { fontSize: TOKENS.fontSize.base, fontWeight: '700', color: TOKENS.colors.textPrimary, fontVariant: ['tabular-nums'] },
  textoTerminado: { color: TOKENS.colors.textInverse },
  acciones: { flexDirection: 'row', gap: TOKENS.spacing.sm },
  boton: {
    minHeight: TOKENS.touchTarget.minSize,
    minWidth: TOKENS.touchTarget.minSize,
    paddingHorizontal: TOKENS.spacing.md,
    borderRadius: TOKENS.radii.pill,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textoBoton: { fontSize: TOKENS.fontSize.sm, fontWeight: '700', color: TOKENS.colors.textPrimary },
});
