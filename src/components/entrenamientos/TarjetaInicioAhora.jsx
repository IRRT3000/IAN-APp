/**
 * Tarjeta «Inicio → Ahora» de «Ver progreso» (Spec 151, CA-2 y CA-3): primer registro frente a la mejor marca, con
 * la diferencia en kg y en % y el periodo. Con `onCompartir` (solo si el sistema puede compartir) muestra «Compartir».
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from '../base/Texto';
import { Boton } from '../base';
import { TOKENS } from '../../theme/tokens';
import { formatearKg } from '../../utils/progresoEjercicio';
import { formatearPesoSerie } from '../../utils/formatoNumero';
import { etiquetaInicioAhora, textoDiferencia } from '../../utils/inicioAhora';

function FilaMetrica({ titulo, metrica, formatear }) {
  if (!metrica) return null;
  return (
    <View style={styles.fila}>
      <Text style={styles.tituloFila}>{titulo}</Text>
      <View style={styles.valores}>
        <Text style={styles.valorInicio}>{`${formatear(metrica.inicio)} kg`}</Text>
        <Feather name="arrow-right" size={14} color={TOKENS.colors.textMuted} style={styles.flecha} />
        <Text style={styles.valorAhora}>{`${formatear(metrica.ahora)} kg`}</Text>
      </View>
      <Text style={[styles.diferencia, metrica.diferenciaKg > 0 && styles.diferenciaPositiva]}>
        {textoDiferencia(metrica)}
      </Text>
    </View>
  );
}

export default function TarjetaInicioAhora({ nombre, datos, onCompartir }) {
  if (!datos) return null;
  return (
    <View style={styles.tarjeta} testID="tarjeta-inicio-ahora">
      <View accessible accessibilityLabel={etiquetaInicioAhora(nombre, datos)}>
        <View style={styles.cabecera}>
          <Text style={styles.etiqueta}>INICIO → AHORA</Text>
          <Text style={styles.periodo}>{datos.periodo}</Text>
        </View>
        <FilaMetrica titulo="Peso máximo" metrica={datos.pesoMaximo} formatear={formatearPesoSerie} />
        <FilaMetrica titulo="1RM estimado" metrica={datos.mejor1RM} formatear={formatearKg} />
      </View>
      {onCompartir ? (
        <Boton
          variante="secundario"
          anchoCompleto
          icono="share"
          texto="Compartir"
          etiqueta="Compartir imagen de inicio y ahora"
          onPress={onCompartir}
          style={styles.boton}
        />
      ) : null}
    </View>
  );
}

const C = TOKENS.colors;
const S = TOKENS.spacing;

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: C.surfaceElevated,
    borderRadius: TOKENS.radii.md,
    padding: S.ms,
    marginBottom: S.md,
  },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: S.sm },
  etiqueta: { ...TOKENS.typography.labelCategory },
  periodo: { ...TOKENS.typography.caption, color: C.textSecondary },
  fila: { paddingVertical: S.xs },
  tituloFila: { ...TOKENS.typography.caption, color: C.textMuted },
  valores: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: 2 },
  valorInicio: { fontSize: TOKENS.fontSize.md, color: C.textSecondary, fontVariant: ['tabular-nums'] },
  flecha: { marginHorizontal: S.xs },
  valorAhora: { fontSize: TOKENS.fontSize.lg, fontWeight: '700', color: C.textPrimary, fontVariant: ['tabular-nums'] },
  diferencia: { fontSize: TOKENS.fontSize.sm, fontWeight: '600', color: C.textSecondary, marginTop: 2 },
  diferenciaPositiva: { color: C.accent },
  boton: { marginTop: S.sm },
});
