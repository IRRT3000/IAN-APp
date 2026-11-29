/**
 * Tarjeta de un cardio en la lista de Entrenos (Spec 097, RF-4): misma caja que la de fuerza,
 * icono `clock` y «Caminar · 30 min · 2,5 km». Sin «Ver progreso», sin series y sin récord.
 */
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from '../base/Texto';
import BotonBorrar from '../base/BotonBorrar';
import { TOKENS } from '../../theme/tokens';
import { textoCardio } from '../../utils/cardio';

const C = TOKENS.colors;
const T = TOKENS.typography;

export default function TarjetaCardio({ item, onEditar, onBorrar }) {
  const nombre = String(item?.ejercicio ?? '').trim() || 'cardio';
  return (
    <View style={styles.tarjeta}>
      <View style={styles.cabecera}>
        <View style={styles.icono}>
          <Feather name="clock" size={20} color={C.textSecondary} />
        </View>
        <View style={styles.info}>
          <Text style={styles.texto}>{textoCardio(item)}</Text>
          <Text style={styles.subtitulo}>Cardio</Text>
        </View>
      </View>
      <View style={styles.filaAcciones}>
        {typeof onEditar === 'function' ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Editar ${nombre}`}
            style={styles.botonAccion}
            activeOpacity={0.7}
            onPress={() => onEditar(item)}
          >
            <Feather name="edit-2" size={14} color={C.textPrimary} style={styles.iconoAccion} />
            <Text style={styles.textoAccion} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
              Editar
            </Text>
          </TouchableOpacity>
        ) : null}
        <View style={styles.espaciador} />
        <BotonBorrar que={nombre} onBorrar={() => onBorrar?.(item)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: C.surface,
    borderRadius: TOKENS.radii.lg,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderDefault,
    padding: TOKENS.layout.cardPadding,
    marginBottom: TOKENS.layout.cardGap,
  },
  cabecera: { flexDirection: 'row', alignItems: 'center' },
  icono: {
    width: 40,
    height: 40,
    borderRadius: TOKENS.radii.md,
    backgroundColor: C.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: TOKENS.spacing.ms,
  },
  info: { flex: 1 },
  texto: { ...T.headline, color: C.textPrimary, fontVariant: ['tabular-nums'] },
  subtitulo: { ...T.caption, color: C.textMuted, marginTop: 2 },
  filaAcciones: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: TOKENS.spacing.sm,
    marginTop: TOKENS.spacing.ms,
  },
  botonAccion: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TOKENS.touchTarget.minSize,
    paddingHorizontal: TOKENS.spacing.ms,
    borderRadius: TOKENS.radii.md,
    backgroundColor: C.surfaceElevated,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderStrong,
  },
  textoAccion: { ...T.callout, fontWeight: '600', color: C.textPrimary },
  iconoAccion: { marginRight: TOKENS.spacing.sm },
  espaciador: { flexGrow: 1 },
});
