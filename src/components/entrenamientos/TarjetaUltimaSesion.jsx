/**
 * Tarjeta «La última vez» de Live Mode (Spec 036, RF-2). Sin lógica: Live Mode decide cuándo se ve.
 */
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import { etiquetaFecha } from '../../utils/etiquetasFecha';
import { formatearKg } from '../../utils/progresoEjercicio';

export const MAX_SERIES_RESUMEN = 5;

/** «60 × 10 · 60 × 8 kg», con «+N» si hay más de cinco series. */
export function resumenSeriesCorto(series) {
  const lista = Array.isArray(series) ? series : [];
  if (lista.length === 0) return '';
  const visibles = lista
    .slice(0, MAX_SERIES_RESUMEN)
    .map((s) => `${formatearKg(s.peso)} × ${s.repeticiones}`)
    .join(' · ');
  const resto = lista.length - MAX_SERIES_RESUMEN;
  return resto > 0 ? `${visibles} kg · +${resto}` : `${visibles} kg`;
}

export function etiquetaRepetir(ultimaSesion) {
  const n = ultimaSesion?.series?.length ?? 0;
  const fecha = etiquetaFecha(ultimaSesion?.fecha, { conAnio: false });
  return n === 1 ? `Repetir la serie del ${fecha}` : `Repetir las ${n} series del ${fecha}`;
}

export default function TarjetaUltimaSesion({ ultimaSesion, onRepetir }) {
  if (!ultimaSesion?.series?.length) return null;
  const fecha = etiquetaFecha(ultimaSesion.fecha, { conAnio: false });
  return (
    <View style={styles.tarjeta}>
      <View style={styles.bloqueTexto}>
        <View style={styles.filaTitulo}>
          <Feather name="clock" size={14} color={TOKENS.colors.textSecondary} style={{ marginRight: 6 }} />
          <Text style={styles.titulo} accessibilityRole="header">
            {`La última vez · ${fecha}`}
          </Text>
        </View>
        <Text style={styles.resumen}>{resumenSeriesCorto(ultimaSesion.series)}</Text>
      </View>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={etiquetaRepetir(ultimaSesion)}
        style={styles.boton}
        onPress={onRepetir}
        hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
      >
        <Feather name="rotate-ccw" size={16} color={TOKENS.colors.textInverse} style={{ marginRight: 6 }} />
        <Text style={styles.textoBoton}>Repetir</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: TOKENS.spacing.sm,
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.md,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    padding: TOKENS.spacing.md,
    marginBottom: TOKENS.layout.cardGap,
  },
  bloqueTexto: { flexGrow: 1, flexShrink: 1, flexBasis: 160 },
  filaTitulo: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  titulo: { ...TOKENS.typography.callout, fontWeight: '600', flexShrink: 1, color: TOKENS.colors.textSecondary },
  resumen: { ...TOKENS.typography.headline, color: TOKENS.colors.textPrimary, fontVariant: ['tabular-nums'] },
  boton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: TOKENS.touchTarget.minSize,
    minWidth: TOKENS.touchTarget.minSize,
    paddingHorizontal: TOKENS.spacing.md,
    borderRadius: TOKENS.radii.pill,
    backgroundColor: TOKENS.colors.accentWhite,
  },
  textoBoton: { ...TOKENS.typography.callout, fontWeight: '700', color: TOKENS.colors.textInverse },
});
