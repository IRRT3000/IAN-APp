import React from 'react';
import { StyleSheet, View } from 'react-native';
import Pulsable from './base/Pulsable';
import { Text } from './base/Texto';
import { Feather } from '@expo/vector-icons';
import { TOKENS } from '../theme/tokens';
import { vibrarSeleccionBascula } from '../services/haptics';

/**
 * Spec 291 (CA-3): una sesión es una fila sin caja ni insignias: «Materia · Tema», debajo
 * «Categoría · Comprensión» (con la fecha delante si `mostrarFecha`) y a la derecha «N min ›».
 */
const TarjetaSesionEstudio = React.memo(function TarjetaSesionEstudio({
  sesion,
  nombreMateria = 'Sin materia',
  categoriaMateria = 'Personal',
  mostrarFecha = false,
  fechaFormateada = '',
  onPress,
}) {
  const handlePress = () => {
    vibrarSeleccionBascula();
    if (typeof onPress === 'function') {
      onPress(sesion);
    }
  };

  // Spec 100: sin comprensión indicada no se pinta (nunca cae en «Bien»).
  const detalle = [mostrarFecha ? fechaFormateada || sesion.fecha : null, categoriaMateria, sesion.comprension]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pulsable
      onPress={handlePress}
      style={({ pressed }) => [styles.fila, pressed && styles.filaPulsada]}
      accessibilityRole="button"
      accessibilityLabel={`Sesión de ${nombreMateria}, tema: ${sesion.tema}, duración: ${sesion.minutos} minutos`}
    >
      <View style={styles.centro}>
        <Text style={styles.titulo} numberOfLines={2}>
          {`${nombreMateria} · ${sesion.tema}`}
        </Text>
        {detalle ? <Text style={styles.detalle}>{detalle}</Text> : null}
      </View>
      <Text style={styles.minutos}>{`${sesion.minutos} min`}</Text>
      <Feather name="chevron-right" size={18} color={TOKENS.colors.textMuted} />
    </Pulsable>
  );
});

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.sm,
    minHeight: TOKENS.touchTarget.minHeight,
    paddingVertical: TOKENS.spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: TOKENS.colors.borderDefault,
  },
  filaPulsada: {
    backgroundColor: TOKENS.colors.surfaceInteractive,
  },
  centro: {
    flex: 1,
    minWidth: 0,
  },
  titulo: {
    ...TOKENS.typography.body,
    color: TOKENS.colors.textPrimary,
  },
  detalle: {
    ...TOKENS.typography.callout,
    color: TOKENS.colors.textSecondary,
  },
  minutos: {
    ...TOKENS.typography.callout,
    color: TOKENS.colors.textSecondary,
    flexShrink: 0,
    fontVariant: ['tabular-nums'],
  },
});

export default TarjetaSesionEstudio;
