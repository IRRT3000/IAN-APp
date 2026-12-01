/**
 * Imagen «Inicio → Ahora» de un ejercicio que se comparte (Spec 151, CA-3). 270 × 480 fijos (9:16, como el análisis
 * de la Spec 148): es lo que se captura (a 1080 × 1920). Sin datos del perfil. La letra no escala
 * (maxFontSizeMultiplier 1) y cada texto tiene un máximo de líneas para que la imagen nunca se desborde.
 */
import React, { forwardRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text as TextoBase } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import { formatearKg } from '../../utils/progresoEjercicio';
import { formatearPesoSerie } from '../../utils/formatoNumero';
import { NOMBRE_APP } from '../../utils/tarjetaCompartir';
import { etiquetaInicioAhora, textoDiferencia } from '../../utils/inicioAhora';

export const ANCHO_TARJETA_PROGRESO = 270;
export const ALTO_TARJETA_PROGRESO = 480;

const Text = (props) => <TextoBase maxFontSizeMultiplier={1} {...props} />;

function Bloque({ titulo, metrica, formatear }) {
  if (!metrica) return null;
  return (
    <View style={styles.bloque}>
      <Text style={styles.tituloBloque}>{titulo}</Text>
      <View style={styles.valores}>
        <Text style={styles.valorInicio} numberOfLines={1}>{`${formatear(metrica.inicio)} kg`}</Text>
        <Feather name="arrow-right" size={16} color={C.textMuted} style={styles.flecha} />
        <Text style={styles.valorAhora} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
          {`${formatear(metrica.ahora)} kg`}
        </Text>
      </View>
      <Text style={[styles.diferencia, metrica.diferenciaKg > 0 && styles.diferenciaPositiva]} numberOfLines={1}>
        {textoDiferencia(metrica)}
      </Text>
    </View>
  );
}

const TarjetaCompartirProgreso = forwardRef(function TarjetaCompartirProgreso({ progreso }, ref) {
  const { nombre, datos } = progreso ?? {};
  if (!datos) return null;
  return (
    <View
      ref={ref}
      collapsable={false}
      style={styles.tarjeta}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Imagen de progreso. ${etiquetaInicioAhora(nombre, datos)}`}
      testID="tarjeta-compartir-progreso"
    >
      <Text style={styles.etiqueta}>INICIO → AHORA</Text>
      <Text style={styles.titulo} numberOfLines={2}>
        {nombre || 'Ejercicio'}
      </Text>
      <Text style={styles.periodo} numberOfLines={1}>
        {datos.periodo}
      </Text>
      <View style={styles.cuerpo}>
        <Bloque titulo="PESO MÁXIMO" metrica={datos.pesoMaximo} formatear={formatearPesoSerie} />
        <Bloque titulo="1RM ESTIMADO" metrica={datos.mejor1RM} formatear={formatearKg} />
      </View>
      <Text style={styles.marca}>{NOMBRE_APP}</Text>
    </View>
  );
});

export default TarjetaCompartirProgreso;

const C = TOKENS.colors;
const T = TOKENS.typography;
const S = TOKENS.spacing;

const styles = StyleSheet.create({
  tarjeta: {
    width: ANCHO_TARJETA_PROGRESO,
    height: ALTO_TARJETA_PROGRESO,
    backgroundColor: C.canvas,
    borderRadius: TOKENS.radii.lg,
    borderWidth: 1,
    borderColor: C.borderDefault,
    padding: S.lg,
    overflow: 'hidden',
  },
  etiqueta: { ...T.label, color: C.textMuted },
  titulo: { ...T.headline, color: C.textPrimary, marginTop: S.sm },
  periodo: { ...T.caption, color: C.textSecondary, marginTop: S.xs },
  cuerpo: { flex: 1, justifyContent: 'center', gap: S.lg },
  bloque: {
    padding: S.ms,
    borderRadius: TOKENS.radii.md,
    backgroundColor: C.surface,
  },
  tituloBloque: { ...T.label, color: C.textMuted },
  valores: { flexDirection: 'row', alignItems: 'center', marginTop: S.xs },
  valorInicio: { ...T.callout, color: C.textSecondary, fontVariant: ['tabular-nums'] },
  flecha: { marginHorizontal: S.xs },
  valorAhora: { ...T.metricM, color: C.textPrimary, flexShrink: 1 },
  diferencia: { ...T.callout, fontWeight: '700', color: C.textSecondary, marginTop: S.xs },
  diferenciaPositiva: { color: C.accent },
  marca: { ...T.headline, color: C.accent, letterSpacing: 2, textAlign: 'center' },
});
