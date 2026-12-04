/**
 * Banner de día pasado (Spec 038, diseno.md §3). Sustituye las copias de «modo historial» de cada vista.
 */
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from './Texto';
import Boton from './Boton';
import { TOKENS } from '../../theme/tokens';
import { etiquetaFechaConAnioSiOtro } from '../../utils/etiquetasFecha';
import { obtenerFechaLocal } from '../../utils/dateUtilsLocal';
import { anunciar } from '../../utils/accesibilidad';

export default function BannerHistorial({ fecha, onVolverHoy, detalle, style }) {
  // Spec 111 (RF-10): con el año si el día es de otro año.
  const legible = etiquetaFechaConAnioSiOtro(fecha, obtenerFechaLocal());
  // Convención de la Spec 023: los cambios se anuncian con anunciar(), no con regiones en vivo.
  useEffect(() => {
    if (legible) anunciar(`Viendo el ${legible}`);
  }, [legible]);
  return (
    <View style={[styles.banner, style]}>
      <Feather name="clock" size={16} color={TOKENS.colors.textSecondary} />
      {/* Sin detalle, el árbol es el de siempre (los snapshots de Físico no cambian). */}
      {detalle ? (
        <View style={styles.textos}>
          <Text style={styles.texto}>{`Viendo el ${legible}`}</Text>
          <Text style={styles.detalle}>{detalle}</Text>
        </View>
      ) : (
        <Text style={styles.textoSolo}>{`Viendo el ${legible}`}</Text>
      )}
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
    // Spec 295 (CA-4): sin caja; raya izquierda de 2 px.
    paddingVertical: TOKENS.spacing.ms,
    paddingLeft: TOKENS.spacing.md,
    borderLeftWidth: TOKENS.borders.widthFocus,
    borderLeftColor: TOKENS.colors.borderStrong,
  },
  textos: { flex: 1 },
  texto: { ...TOKENS.typography.callout, color: TOKENS.colors.textPrimary },
  textoSolo: { ...TOKENS.typography.callout, color: TOKENS.colors.textPrimary, flex: 1 },
  // Spec 051: texto secundario opcional («Puedes añadir o corregir registros de este día.»).
  detalle: { ...TOKENS.typography.caption, color: TOKENS.colors.textSecondary },
});
