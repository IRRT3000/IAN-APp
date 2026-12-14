import React from 'react';
import { StyleSheet, View } from 'react-native';
import Tocable from '../base/Tocable';
import { Text } from '../base/Texto';
import { PALETA_NIVELES_VASO } from '../../utils/waterGlassEngine';
import { etiquetaCeldaHeatmap } from '../../utils/etiquetasFecha';
import { TOKENS } from '../../theme/tokens';

const M = TOKENS.maqueta.mapa;

/**
 * Celda individual de día en el mapa de calor anual.
 * Spec 006: Monocromo Matte Luxury con inversión tipográfica automática.
 * Memoizada con React.memo para evitar re-renderizados innecesarios de las 365 celdas.
 */
function HeatmapDayCell({
  fechaStr,
  dia,
  nivelColor = 0,
  isFuture = false,
  isToday = false,
  isRestDay = false,
  hasPhoto = false,
  esVacio = false,
  onPress,
  tamanoGrande = false,
  tamanoCelda = 34,
  altoCeldaInicio,
}) {
  const enInicio = altoCeldaInicio !== undefined;
  const mostrarNumero = enInicio || tamanoGrande;
  const estiloDimension = enInicio
    ? [styles.celdaInicio, { height: altoCeldaInicio }]
    : tamanoGrande ? { width: tamanoCelda, height: tamanoCelda } : null;

  if (esVacio) {
    return (
      <View
        style={[
          styles.celdaVacia,
          tamanoGrande && styles.celdaVaciaGrande,
          estiloDimension,
        ]}
      />
    );
  }

  const nivelSeguro = Math.max(0, Math.min(4, Number(nivelColor) || 0));
  const paleta = TOKENS.colors.maqueta;
  const estiloNivel = paleta.mapa.niveles[nivelSeguro] || paleta.mapa.niveles[0];
  const bordeNivel = (PALETA_NIVELES_VASO[nivelSeguro] || PALETA_NIVELES_VASO[0]).borde;

  const handlePress = () => {
    if (isFuture) return;
    if (typeof onPress === 'function') {
      onPress(fechaStr);
    }
  };

  const colorTextoDia = isFuture
    ? (enInicio ? paleta.tintaSecundaria : TOKENS.colors.textMuted)
    : estiloNivel.tintaCelda;

  return (
    <Tocable
      accessibilityRole="button" accessibilityLabel={etiquetaCeldaHeatmap({ fecha: fechaStr, nivel: nivelSeguro, esHoy: isToday, esFutura: isFuture })} aria-disabled={isFuture || undefined}
      disabled={isFuture}
      estiloDesactivado={false}
      onPress={handlePress}
      // Spec 109 (RF-3): el gestor de teclado web busca los días por fecha y arranca en hoy.
      dataSet={{ fecha: fechaStr, hoy: isToday ? '1' : undefined }}
      // En Inicio responde la celda visible. Extenderla invadiría la zona del día vecino.
      hitSlop={
        enInicio ? undefined : tamanoGrande
          ? slopUniforme(Math.max(2, (TOKENS.touchTarget.minSize - tamanoCelda) / 2))
          : { top: 3, bottom: 3, left: 3, right: 3 }
      }
      style={[
        styles.celda,
        tamanoGrande && styles.celdaGrande,
        estiloDimension,
        {
          backgroundColor: enInicio && isFuture ? 'transparent' : estiloNivel.fondoCelda,
          borderColor: enInicio ? undefined : isToday ? TOKENS.colors.borderFocus : bordeNivel,
          borderWidth: enInicio ? 0 : isToday ? (tamanoGrande ? 2 : 1.5) : 1,
        },
        isFuture && !enInicio && styles.celdaFutura,
        isFuture && !enInicio && !tamanoGrande && styles.celdaFuturaCompacta,
      ]}
    >
      {enInicio && isToday && !isFuture ? (
        <View pointerEvents="none" testID="contorno-dia-hoy" style={[styles.contornoHoy, { borderColor: paleta.mapa.contorno }]} />
      ) : null}
      {/* Spec 110 (RF-5): hoy lleva el borde de foco por fuera; si además tiene actividad, un anillo
          interior con el borde de actividad, para que se vea distinto de hoy sin registros. */}
      {!enInicio && isToday && nivelSeguro >= 1 && !isFuture ? (
        <View
          testID="anillo-actividad-hoy"
          pointerEvents="none"
          style={[styles.anilloActividadHoy, tamanoGrande && styles.anilloActividadHoyGrande]}
        />
      ) : null}

      {/* En modo grande mostramos el número del día con inversión de contraste automática */}
      {mostrarNumero ? (
        <Text
          style={[
            styles.textoDia,
            { color: colorTextoDia },
            enInicio && styles.textoDiaInicio,
          ]}
        >
          {dia}
        </Text>
      ) : null}

      {/* Micro-anillo de foto de progreso (Monocromo platino) */}
      {hasPhoto && !isFuture ? (
        <View
          style={[
            styles.puntoFoto,
            mostrarNumero && styles.puntoFotoGrande,
          ]}
        />
      ) : null}

      {/* Indicador de descanso si no hay foto */}
      {isRestDay && !hasPhoto && !isFuture && nivelSeguro < 4 ? (
        <View
          style={[
            styles.puntoDescanso,
            mostrarNumero && styles.puntoDescansoGrande,
          ]}
        />
      ) : null}
    </Tocable>
  );
}

const slopUniforme = (n) => ({ top: n, bottom: n, left: n, right: n });
const bordeExterior = -(M.anchoContorno + M.separacionContorno);

export default React.memo(HeatmapDayCell);

const styles = StyleSheet.create({
  celda: {
    width: 14,
    height: 14,
    borderRadius: 3,
    margin: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Spec 109 (RF-5, B3): 40 px con margen 3 (el ancho real lo fija `tamanoCelda` de MonthBlock).
  celdaGrande: {
    width: 40,
    height: 40,
    borderRadius: 7,
    margin: 3,
  },
  celdaVacia: {
    width: 14,
    height: 14,
    margin: 1.5,
    backgroundColor: 'transparent',
  },
  celdaVaciaGrande: {
    width: 40,
    height: 40,
    margin: 3,
    backgroundColor: 'transparent',
  },
  celdaInicio: {
    flex: 1,
    width: 'auto',
    minWidth: 0,
    margin: 0,
    borderRadius: M.radioCelda,
  },
  contornoHoy: {
    position: 'absolute',
    top: bordeExterior,
    bottom: bordeExterior,
    left: bordeExterior,
    right: bordeExterior,
    borderWidth: M.anchoContorno,
    borderRadius: M.radioCelda + M.separacionContorno,
  },
  anilloActividadHoy: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 1.5,
    borderWidth: 1,
    borderColor: TOKENS.colors.heatmap.bordeActividad,
  },
  anilloActividadHoyGrande: {
    top: 1,
    left: 1,
    right: 1,
    bottom: 1,
    borderRadius: 4,
  },
  // Spec 304 (CA-4): sin opacity; el número futuro en textMuted sólido sobre surface (≥ 4,5:1).
  celdaFutura: {
    backgroundColor: TOKENS.colors.surface,
    borderColor: TOKENS.colors.borderSubtle,
  },
  // Spec 308 (CA-7d): en «Tu año» la celda no lleva número; un borde sólido más visible para que se lea en oscuro.
  celdaFuturaCompacta: { borderColor: TOKENS.colors.borderStrong },
  textoDia: {
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
  },
  textoDiaInicio: { fontWeight: '600' },
  puntoFoto: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: TOKENS.colors.accentWhite,
    borderWidth: 0.5,
    borderColor: TOKENS.colors.canvas,
  },
  puntoFotoGrande: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  puntoDescanso: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: TOKENS.colors.textSecondary,
  },
  puntoDescansoGrande: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
});
