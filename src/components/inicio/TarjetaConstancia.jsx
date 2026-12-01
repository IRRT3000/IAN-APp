/**
 * «Tu constancia» de Inicio (Spec 150): mapa compacto de las últimas 8 semanas (7 filas × 8 columnas, de lunes a
 * domingo) y en grande los días activos de los últimos 14 (Spec 099: solo se cuentan días, nunca consecutivos).
 * Tocarla abre el mapa de calor completo.
 * - CA-1: activo con el tono alto de `PALETA_NIVELES_VASO` (nivel 4) e inactivo con el fondo de celda (nivel 0).
 * - CA-2: con 0 días activos, un estado de inicio motivador con el botón de registrar (sin mapa vacío).
 * - CA-4: la tarjeta lleva un resumen para lector de pantalla; el mapa se oculta a la accesibilidad.
 */
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Boton, EncabezadoSeccion, Tarjeta, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { PALETA_NIVELES_VASO } from '../../utils/waterGlassEngine';
import {
  SEMANAS_CONSTANCIA,
  celdasConstancia,
  diasActivosEnCeldas,
  resumenAccesibleConstancia,
  textoDiasActivosSemanas,
  textoDiasActivosVentana,
} from '../../utils/constancia';

const C = TOKENS.colors;
const T = TOKENS.typography;
export const TITULO_CONSTANCIA = 'Tu constancia';
export const TEXTO_CONSTANCIA_VACIA = 'Tu primer día activo empieza aquí';

const ACTIVO = PALETA_NIVELES_VASO[4];
const INACTIVO = PALETA_NIVELES_VASO[0];
const LADO_CELDA = 14;
const HUECO = 4;

export default function TarjetaConstancia({ fechas = [], hoy, primera = null, onAbrir, onRegistrar }) {
  const celdas = useMemo(() => celdasConstancia(fechas, hoy, SEMANAS_CONSTANCIA), [fechas, hoy]);
  const cifraVentana = useMemo(() => textoDiasActivosVentana(fechas, hoy, primera), [fechas, hoy, primera]);
  const resumen = useMemo(() => resumenAccesibleConstancia(fechas, hoy, primera), [fechas, hoy, primera]);
  if (celdas.length === 0) return null;
  const diasActivos = diasActivosEnCeldas(celdas);
  const hayActividad = diasActivos > 0;

  if (!hayActividad) {
    return (
      <Tarjeta testID="tarjeta-constancia">
        <View role="region" aria-label={TITULO_CONSTANCIA}>
          <EncabezadoSeccion etiqueta={TITULO_CONSTANCIA} style={styles.encabezado} />
          <Text style={styles.vacio}>{TEXTO_CONSTANCIA_VACIA}</Text>
          {typeof onRegistrar === 'function' ? (
            <Boton texto="Registrar" icono="plus" onPress={onRegistrar} style={styles.boton} />
          ) : null}
        </View>
      </Tarjeta>
    );
  }

  // Columnas = semanas (de la más antigua a la actual); filas = lunes a domingo.
  const semanas = Array.from({ length: SEMANAS_CONSTANCIA }, (_, i) => celdas.slice(i * 7, i * 7 + 7));
  const abrir = typeof onAbrir === 'function' ? onAbrir : undefined;

  return (
    <Tarjeta
      testID="tarjeta-constancia"
      onPress={abrir}
      etiqueta={abrir ? `${TITULO_CONSTANCIA}. ${resumen}. Abrir el mapa de calor` : undefined}
    >
      <View
        accessible={!abrir}
        accessibilityLabel={abrir ? undefined : `${TITULO_CONSTANCIA}. ${resumen}`}
        style={styles.fila}
      >
        <View style={styles.textos}>
          <EncabezadoSeccion etiqueta={TITULO_CONSTANCIA} style={styles.encabezado} />
          {cifraVentana ? (
            <Text style={styles.cifra} testID="dias-activos-constancia">
              {cifraVentana}
            </Text>
          ) : null}
          <Text style={styles.detalle}>{textoDiasActivosSemanas(diasActivos)}</Text>
        </View>
        <View
          style={styles.mapa}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          aria-hidden
          testID="mapa-constancia"
        >
          {semanas.map((semana) => (
            <View key={semana[0].fecha} style={styles.columna}>
              {semana.map((c) => (
                <View
                  key={c.fecha}
                  style={[
                    styles.celda,
                    c.futuro
                      ? styles.celdaFutura
                      : c.activo
                        ? { backgroundColor: ACTIVO.fondo, borderColor: ACTIVO.borde }
                        : { backgroundColor: INACTIVO.fondo, borderColor: INACTIVO.borde },
                  ]}
                />
              ))}
            </View>
          ))}
        </View>
      </View>
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  encabezado: { marginBottom: TOKENS.spacing.sm },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: TOKENS.spacing.md },
  textos: { flexShrink: 1 },
  cifra: { ...T.metricM, color: C.textPrimary },
  detalle: { ...T.caption, color: C.textSecondary, marginTop: TOKENS.spacing.xs },
  vacio: { ...T.body, color: C.textPrimary },
  boton: { marginTop: TOKENS.spacing.md, alignSelf: 'flex-start' },
  mapa: { flexDirection: 'row', gap: HUECO },
  columna: { gap: HUECO },
  celda: { width: LADO_CELDA, height: LADO_CELDA, borderRadius: 3, borderWidth: 1 },
  celdaFutura: { backgroundColor: 'transparent', borderColor: 'transparent' },
});
