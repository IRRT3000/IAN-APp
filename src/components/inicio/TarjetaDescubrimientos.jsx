/**
 * Descubrimientos personales (Spec 088, RF-4). Presentacional.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Tarjeta, Text } from '../base';
import { TOKENS } from '../../theme/tokens';

export const pieDescubrimientos = (dias) =>
  `Con tus últimos ${dias} días. Es una relación, no una causa: puede ser coincidencia.`;

export default function TarjetaDescubrimientos({ descubrimientos }) {
  const lista = descubrimientos?.lista ?? [];
  if (lista.length === 0) return null;
  return (
    <Tarjeta>
      <Text style={styles.titulo} accessibilityRole="header" aria-level={2}>
        Descubrimientos
      </Text>
      {lista.map((d) => (
        <View key={d.clave} style={styles.fila}>
          <Feather name="compass" size={16} color={TOKENS.colors.textSecondary} style={styles.icono} />
          <Text style={styles.texto}>{d.texto}</Text>
        </View>
      ))}
      <Text style={styles.pie}>{pieDescubrimientos(descubrimientos.dias)}</Text>
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  titulo: { ...TOKENS.typography.headline, color: TOKENS.colors.textPrimary, marginBottom: TOKENS.spacing.sm },
  fila: { flexDirection: 'row', alignItems: 'flex-start', marginTop: TOKENS.spacing.sm },
  icono: { marginRight: TOKENS.spacing.sm, marginTop: 2 },
  texto: { ...TOKENS.typography.callout, color: TOKENS.colors.textPrimary, flex: 1 },
  pie: { ...TOKENS.typography.caption, color: TOKENS.colors.textMuted, marginTop: TOKENS.spacing.ms },
});
