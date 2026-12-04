/**
 * Métrica (Spec 038, diseno.md §3): etiqueta arriba, valor tabular grande y unidad. Un solo nodo accesible.
 * `cumplida` añade el check verde «Meta cumplida»; el valor no se colorea.
 * Spec 190: `textoCumplida` cambia ese texto (p. ej. «En tu rango»); con `etiquetaAccesible` la lectura es la que se pasa.
 * Spec 307 (CA-6h): `lineasEtiqueta` limita las líneas de la etiqueta visible (la lectura no cambia).
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from './Texto';
import { TOKENS } from '../../theme/tokens';

import ContadorAnimado from './ContadorAnimado';

const conPuntosDeMiles = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

const ESTILO_VALOR = { XL: TOKENS.typography.metricXL, L: TOKENS.typography.metricL, M: TOKENS.typography.metricM };

export default function Metrica({
  valor,
  unidad,
  etiqueta,
  etiquetaAccesible,
  tamano = 'M',
  alineacion = 'start',
  cumplida = false,
  textoCumplida = 'Meta cumplida',
  animar = false,
  lineasEtiqueta,
  style,
}) {
  const centrada = alineacion === 'center';
  const leido = etiquetaAccesible ?? `${etiqueta}: ${valor}${unidad ? ` ${unidad}` : ''}${cumplida ? `, ${textoCumplida.toLowerCase()}` : ''}`;
  return (
    <View accessible accessibilityLabel={leido} style={[centrada && styles.centrada, style]}>
      {/* Spec 105g: sin numberOfLines; con letra grande la etiqueta pasa de línea por palabras. */}
      <Text style={styles.etiqueta} numberOfLines={lineasEtiqueta}>
        {etiqueta}
      </Text>
      <View style={[styles.filaValor, centrada && styles.filaCentrada]}>
        {animar && /^\d{1,3}(\.\d{3})*$|^\d+$/.test(String(valor)) ? (
          // Spec 075: la cifra cuenta hasta su valor; los puntos de miles se mantienen.
          <ContadorAnimado
            valor={Number(String(valor).replace(/\./g, ''))}
            formato={String(valor).includes('.') ? conPuntosDeMiles : String}
            style={[ESTILO_VALOR[tamano] ?? ESTILO_VALOR.M, styles.valor]}
          />
        ) : (
          <Text style={[ESTILO_VALOR[tamano] ?? ESTILO_VALOR.M, styles.valor]}>{valor}</Text>
        )}
        {unidad ? <Text style={styles.unidad}>{unidad}</Text> : null}
      </View>
      {cumplida ? (
        <View style={[styles.filaCumplida, centrada && styles.filaCentrada]}>
          <Feather name="check" size={14} color={TOKENS.colors.accent} />
          <Text style={styles.textoCumplida}>{textoCumplida}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  centrada: { alignItems: 'center' },
  etiqueta: { ...TOKENS.typography.label, color: TOKENS.colors.textMuted, marginBottom: 2 },
  filaValor: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' },
  filaCentrada: { justifyContent: 'center' },
  valor: { color: TOKENS.colors.textPrimary },
  unidad: { ...TOKENS.typography.callout, color: TOKENS.colors.textSecondary, marginLeft: 4 },
  filaCumplida: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  textoCumplida: { ...TOKENS.typography.caption, color: TOKENS.colors.accent },
});
