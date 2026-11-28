/**
 * Banner de día pasado (Spec 038, diseno.md §3). Sustituye las copias de «modo historial» de cada vista.
 */
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from './Texto';
import Boton from './Boton';
import { TOKENS } from '../../theme/tokens';
import { etiquetaFecha } from '../../utils/etiquetasFecha';
import { anunciar } from '../../utils/accesibilidad';

export default function BannerHistorial({ fecha, onVolverHoy, style }) {
  const legible = etiquetaFecha(fecha, { conAnio: false });
  // Convención de la Spec 023: los cambios se anuncian con anunciar(), no con regiones en vivo.
  useEffect(() => {
    if (legible) anunciar(`Viendo el ${legible}`);
  }, [legible]);
  return (
    <View style={[styles.banner, style]}>
      <Feather name="clock" size={16} color={TOKENS.colors.textSecondary} />
      <Text style={styles.texto}>{`Viendo el ${legible}`}</Text>
      {onVolverHoy ? <Boton variante="fantasma" tamano="pequeno" texto="Volver a hoy" onPress={onVolverHoy} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.sm,
    minHeight: 48,
    padding: TOKENS.spacing.ms,
    borderRadius: TOKENS.radii.md,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: TOKENS.borders.width,
    borderColor: TOKENS.colors.borderDefault,
  },
  texto: { ...TOKENS.typography.callout, color: TOKENS.colors.textPrimary, flex: 1 },
});
