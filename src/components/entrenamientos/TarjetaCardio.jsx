/**
 * Tarjeta de un cardio en la lista de Entrenos (Spec 097, RF-4): misma caja que la de fuerza,
 * icono `clock` y «Caminar · 30 min · 2,5 km». Sin «Ver progreso», sin series y sin récord.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from '../base/Texto';
import MenuOpcionesRegistro from './MenuOpcionesRegistro';
import { TOKENS } from '../../theme/tokens';
import { kcalCardio, textoCardio } from '../../utils/cardio';

const C = TOKENS.colors;
const T = TOKENS.typography;

export default function TarjetaCardio({ item, pesoKg, onEditar, onBorrar }) {
  const nombre = String(item?.ejercicio ?? '').trim() || 'cardio';
  // Spec 259 (CA-3): estimación informativa con el peso del perfil; sin ella, solo «Cardio».
  const kcal = kcalCardio(item, pesoKg);
  return (
    <View style={styles.tarjeta}>
      <View style={styles.cabecera}>
        <View style={styles.icono}>
          <Feather name="clock" size={20} color={C.textSecondary} />
        </View>
        <View style={styles.info}>
          <Text style={styles.texto}>{textoCardio(item)}</Text>
          <Text
            style={styles.subtitulo}
            accessibilityLabel={kcal === null ? undefined : `Cardio, unas ${kcal} kilocalorías estimadas`}
          >
            {kcal === null ? 'Cardio' : `Cardio · unas ${kcal}\u00A0kcal`}
          </Text>
          {/* Spec 267 (CA-4): las kcal del cardio no se suman a la meta; se dice por qué. */}
          {kcal === null ? null : <Text style={styles.subtitulo}>Tu meta ya cuenta tu actividad.</Text>}
        </View>
        {/* Spec 152 (CA-3): Editar y Borrar, en el menú «…». Spec 292 (CA-4): a la derecha, como en la fila de fuerza. */}
        <MenuOpcionesRegistro nombre={nombre} item={item} onEditar={onEditar} onBorrar={onBorrar} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Spec 292 (CA-4): fila sin caja, con línea fina abajo, como la de fuerza.
  tarjeta: {
    paddingVertical: TOKENS.spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.borderDefault,
  },
  cabecera: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  icono: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: TOKENS.spacing.ms,
  },
  info: { flex: 1 },
  texto: { ...T.headline, color: C.textPrimary, fontVariant: ['tabular-nums'] },
  subtitulo: { ...T.caption, color: C.textMuted, marginTop: 2 },
});
