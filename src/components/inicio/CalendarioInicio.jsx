import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import MonthBlock from '../heatmap/MonthBlock';
import LeyendaNiveles from '../heatmap/LeyendaNiveles';
import HojaGlosario, { TITULO_GLOSARIO } from '../base/HojaGlosario';
import Tocable from '../base/Tocable';
import { Text } from '../base/Texto';
import { NOMBRES_MESES_COMPLETOS } from '../../utils/dateUtilsLocal';
import { useEscalaEfectiva } from '../../utils/escalaTexto';
import { TOKENS } from '../../theme/tokens';

const M = TOKENS.maqueta;
const ICONO_ENLACE = TOKENS.spacing.md + TOKENS.spacing.xs;

export default function CalendarioInicio({ anio, mes, resumenAnual, fechaHoy, onSelectDay, areas, onVerAnio }) {
  const [glosarioVisible, setGlosarioVisible] = useState(false);
  const escala = useEscalaEfectiva();
  const paleta = TOKENS.colors.maqueta;
  const titulo = `${NOMBRES_MESES_COMPLETOS[mes]} ${anio}`;

  return (
    <View testID="calendario-inicio" style={[styles.tarjeta, { backgroundColor: paleta.tarjeta }]}>
      <View style={styles.fila}>
        <Text accessibilityRole="header" aria-level={2} style={[styles.titulo, { color: paleta.tinta }]}>{titulo}</Text>
        {onVerAnio ? (
          <Tocable accessibilityRole="button" accessibilityLabel="Ver año completo" onPress={onVerAnio} hitSlop={TOKENS.hitSlop.textoCompacto} style={styles.enlace}>
            <Text style={[styles.textoEnlace, { color: paleta.tintaSecundaria }]}>Ver año</Text>
            <Feather name="chevron-right" size={ICONO_ENLACE} color={paleta.tintaSecundaria} style={styles.iconoEnlace} />
          </Tocable>
        ) : null}
      </View>
      <View dataSet={{ mapaCalor: '1' }}>
        <MonthBlock year={anio} monthIndex={mes} resumenAnual={resumenAnual} fechaHoy={fechaHoy} onSelectDay={onSelectDay} altoCeldaInicio={M.mapa.altoCelda * escala} />
      </View>
      <View style={styles.fila}>
        <LeyendaNiveles areas={areas} compacta />
        <Tocable accessibilityRole="button" accessibilityLabel={TITULO_GLOSARIO} onPress={() => setGlosarioVisible(true)} hitSlop={TOKENS.hitSlop.textoCompacto}>
          <Text style={[styles.textoEnlace, { color: paleta.tintaSecundaria }]}>{TITULO_GLOSARIO}</Text>
        </Tocable>
      </View>
      <HojaGlosario visible={glosarioVisible} enfoque="mapa" onCerrar={() => setGlosarioVisible(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: { borderRadius: M.tarjeta.radio, padding: M.tarjeta.relleno, marginTop: M.tarjeta.separacion },
  fila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: M.mapa.separacion, flexWrap: 'wrap' },
  titulo: { fontSize: TOKENS.fontSize.base, fontWeight: '700' },
  enlace: { flexDirection: 'row', alignItems: 'center', gap: M.botones.separacionEnlace },
  iconoEnlace: { lineHeight: ICONO_ENLACE },
  textoEnlace: { fontSize: TOKENS.fontSize.md, fontWeight: '600' },
});
