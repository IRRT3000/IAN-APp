import React from 'react';
import { StyleSheet, View } from 'react-native';
import Tocable from '../base/Tocable';
import { Text } from '../base/Texto';
import { PALETA_NIVELES_VASO } from '../../utils/waterGlassEngine';
import { etiquetaCeldaHeatmap } from '../../utils/etiquetasFecha';
import { TOKENS } from '../../theme/tokens';

/**
 * Celda individual de día en el mapa de calor anual.
 * Spec 006: Monocromo Matte Luxury con inversión tipográfica automática.
 * Memoizada con React.memo para evitar re-renderizados innecesarios de las 365 celdas.
 */
function HeatmapDayCell({
  fechaStr,
  dia,
  score = 0,
  nivelColor = 0,
  isFuture = false,
  isToday = false,
  isRestDay = false,
  hasPhoto = false,
  esVacio = false,
  onPress,
  tamanoGrande = false,
  tamanoCelda = 34,
}) {
  const estiloDimension = tamanoGrande
    ? { width: tamanoCelda, height: tamanoCelda }
    : null;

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
  const estiloNivel = PALETA_NIVELES_VASO[nivelSeguro] || PALETA_NIVELES_VASO[0];

  const handlePress = () => {
    if (isFuture) return;
    if (typeof onPress === 'function') {
      onPress(fechaStr);
    }
  };

  const colorTextoDia = isFuture
    ? TOKENS.colors.textMuted
    : isToday
    ? (nivelSeguro >= 3 ? TOKENS.colors.textInverse : TOKENS.colors.textPrimary)
    : estiloNivel.texto;

  return (
    <Tocable
      accessibilityRole="button" accessibilityLabel={etiquetaCeldaHeatmap({ fecha: fechaStr, nivel: nivelSeguro, esHoy: isToday, esFutura: isFuture })} aria-disabled={isFuture || undefined}
      disabled={isFuture}
      estiloDesactivado={false}
      onPress={handlePress}
      // Spec 109 (RF-3): el gestor de teclado web busca los días por fecha y arranca en hoy.
      dataSet={{ fecha: fechaStr, hoy: isToday ? '1' : undefined }}
      // Spec 304 (CA-4): en modo grande, área táctil de al menos 44×44 sin cambiar la celda visible.
      hitSlop={
        tamanoGrande
          ? slopUniforme(Math.max(2, (TOKENS.touchTarget.minSize - tamanoCelda) / 2))
          : { top: 3, bottom: 3, left: 3, right: 3 }
      }
      style={[
        styles.celda,
        tamanoGrande && styles.celdaGrande,
        estiloDimension,
        {
          backgroundColor: estiloNivel.fondo,
          borderColor: isToday ? TOKENS.colors.borderFocus : estiloNivel.borde,
          borderWidth: isToday ? (tamanoGrande ? 2 : 1.5) : 1,
        },
        isFuture && styles.celdaFutura,
        isFuture && !tamanoGrande && styles.celdaFuturaCompacta,
      ]}
    >
      {/* Spec 110 (RF-5): hoy lleva el borde de foco por fuera; si además tiene actividad, un anillo
          interior con el borde de actividad, para que se vea distinto de hoy sin registros. */}
      {isToday && nivelSeguro >= 1 && !isFuture ? (
        <View
          testID="anillo-actividad-hoy"
          pointerEvents="none"
          style={[styles.anilloActividadHoy, tamanoGrande && styles.anilloActividadHoyGrande]}
        />
      ) : null}

      {/* En modo grande mostramos el número del día con inversión de contraste automática */}
      {tamanoGrande ? (
        <Text
          style={[
            styles.textoDia,
            { color: colorTextoDia },
            isToday && styles.textoDiaHoy,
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
            tamanoGrande && styles.puntoFotoGrande,
          ]}
        />
      ) : null}

      {/* Indicador de descanso si no hay foto */}
      {isRestDay && !hasPhoto && !isFuture && nivelSeguro < 4 ? (
        <View
          style={[
            styles.puntoDescanso,
            tamanoGrande && styles.puntoDescansoGrande,
          ]}
        />
      ) : null}
    </Tocable>
  );
}

const slopUniforme = (n) => ({ top: n, bottom: n, left: n, right: n });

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
  textoDiaHoy: {
    fontWeight: '700',
  },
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
