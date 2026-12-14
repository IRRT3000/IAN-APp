import React, { useMemo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Text } from '../base/Texto';
import HeatmapDayCell from './HeatmapDayCell';
import {
  DIAS_SEMANA_CORTO,
  NOMBRES_MESES,
  NOMBRES_MESES_COMPLETOS,
  esFechaFutura,
  generarMatrizMes,
} from '../../utils/dateUtilsLocal';
import { TOKENS } from '../../theme/tokens';

const M = TOKENS.maqueta.mapa;
const DIAS_INICIO = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const ANCHO_REJILLA_TACTIL = M.columnas * TOKENS.touchTarget.minSize + (M.columnas - 1) * M.separacion;
const ANCHO_INICIO_TACTIL = ANCHO_REJILLA_TACTIL + 2 * (TOKENS.maqueta.pantalla.margenHorizontal + TOKENS.maqueta.tarjeta.relleno);

// Espacio horizontal ocupado fuera de la cuadrícula en el widget de Inicio:
// padding de App (16*2) + padding de tarjeta (16*2) + padding del bloque (8*2) + margen de seguridad.
const MARGEN_HORIZONTAL_WIDGET = 86;
// Spec 109 (B3): celda de 40 desde unos 408 px de ancho; por debajo se reduce (unos 27 a 320) sin desbordar.
const MARGEN_CELDA_GRANDE = 6; // 3 por lado
const ANCHO_MAX_COLUMNA_GRANDE = 46; // Para celda de 40px

/**
 * Bloque individual de un mes dentro del Mapa de Calor.
 * Spec 006: Monocromo Matte Luxury editorial.
 */
export default function MonthBlock({
  year,
  monthIndex,
  resumenAnual = {},
  fechaHoy,
  onSelectDay,
  anchoCompleto = false,
  tamanoGrande = false,
  mostrarTitulo = true,
  altoCeldaInicio,
}) {
  const nombreMes = NOMBRES_MESES[monthIndex] || `M${monthIndex + 1}`;
  // Spec 109 (RF-3, M12): «Mapa de noviembre de 2026», con el mes en minúscula.
  const nombreGrupo = `Mapa de ${(NOMBRES_MESES_COMPLETOS[monthIndex] || nombreMes).toLowerCase()} de ${year}`;
  const { width: anchoPantalla } = useWindowDimensions();
  const escalaAmpliada = altoCeldaInicio > M.altoCelda;
  const rejillaAmplia = anchoPantalla >= ANCHO_INICIO_TACTIL;
  const altoDia = escalaAmpliada ? TOKENS.touchTarget.minSize : altoCeldaInicio;

  // En modo grande, la celda se ajusta para que 7 columnas quepan en pantallas estrechas (p. ej. 360dp)
  const anchoColumnaGrande = Math.min(
    ANCHO_MAX_COLUMNA_GRANDE,
    Math.max(30, Math.floor((anchoPantalla - MARGEN_HORIZONTAL_WIDGET) / 7))
  );
  const tamanoCelda = anchoColumnaGrande - MARGEN_CELDA_GRANDE;
  const estiloAnchoGrande = tamanoGrande
    ? { width: 7 * anchoColumnaGrande }
    : null;

  const celdas = useMemo(
    () => generarMatrizMes(year, monthIndex),
    [year, monthIndex]
  );
  const dibujarCelda = (item, idx) => {
    const datosDia = resumenAnual[item?.fechaStr];
    return (
      <HeatmapDayCell
        key={item?.fechaStr ?? `empty-${monthIndex}-${idx}`}
        fechaStr={item?.fechaStr}
        dia={item?.dia}
        nivelColor={datosDia?.nivelColor}
        isFuture={esFechaFutura(item?.fechaStr, fechaHoy)}
        isToday={item?.fechaStr === fechaHoy}
        isRestDay={Boolean(datosDia?.isRestDay)}
        hasPhoto={Boolean(datosDia?.hasPhoto)}
        esVacio={!item || item.esVacio}
        onPress={onSelectDay}
        tamanoGrande={tamanoGrande}
        tamanoCelda={tamanoCelda}
        altoCeldaInicio={altoDia}
      />
    );
  };

  if (altoCeldaInicio !== undefined) {
    const tinta = TOKENS.colors.maqueta.tinta;
    const semanas = Math.ceil(celdas.length / M.columnas);
    return (
      <View role="group" accessibilityLabel={nombreGrupo} dataSet={{ rejillaFechas: 'mes' }} style={[styles.mesInicio, escalaAmpliada && !rejillaAmplia && styles.mesInicioAmpliado]}>
        <View style={styles.semanaInicio}>
          {DIAS_INICIO.map((dia) => <Text key={dia} style={[styles.diaSemanaInicio, { color: tinta }]}>{dia}</Text>)}
        </View>
        {Array.from({ length: semanas }, (_, semana) => (
          <View key={semana} style={styles.semanaInicio}>
            {Array.from({ length: M.columnas }, (_, columna) => {
              const indice = semana * M.columnas + columna;
              return dibujarCelda(celdas[indice], indice);
            })}
          </View>
        ))}
      </View>
    );
  }

  return (
    <View
      style={[
        styles.contenedorMes,
        anchoCompleto && styles.contenedorMesCompleto,
      ]}
    >
      {mostrarTitulo ? (
        <Text
          style={[
            styles.tituloMes,
            tamanoGrande && styles.tituloMesGrande,
          ]}
        >
          {nombreMes.toUpperCase()}
        </Text>
      ) : null}

      {/* Cabecera de 7 columnas de días de la semana (L a D) */}
      <View
        style={[
          styles.filaDiasSemana,
          tamanoGrande && styles.filaDiasSemanaGrande,
          estiloAnchoGrande,
        ]}
      >
        {/* Spec 304 (CA-5): iniciales de una letra (el orden fijo distingue martes y miércoles), en una línea. */}
        {DIAS_SEMANA_CORTO.map((diaLetra, idx) => (
          <Text
            key={`cab-${monthIndex}-${idx}`}
            numberOfLines={1}
            style={[
              styles.textoDiaSemana,
              tamanoGrande && styles.textoDiaSemanaGrande,
              tamanoGrande && { width: tamanoCelda },
            ]}
          >
            {diaLetra.charAt(0)}
          </Text>
        ))}
      </View>

      {/* Cuadrícula de celdas del mes (Spec 109: grupo con nombre y rejilla de fechas para el teclado web) */}
      <View
        role="group"
        accessibilityLabel={nombreGrupo}
        dataSet={{ rejillaFechas: 'mes' }}
        style={[
          styles.cuadriculaMes,
          tamanoGrande && styles.cuadriculaMesGrande,
          estiloAnchoGrande,
        ]}
      >
        {celdas.map(dibujarCelda)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mesInicio: { marginVertical: M.margenVertical, gap: M.separacion },
  mesInicioAmpliado: { marginHorizontal: -(2 * M.separacion) },
  semanaInicio: { flexDirection: 'row', gap: M.separacion },
  diaSemanaInicio: { flex: 1, textAlign: 'center', fontSize: TOKENS.fontSize.xs, fontWeight: '700' },
  contenedorMes: {
    backgroundColor: TOKENS.colors.surface,
    borderRadius: 14,
    padding: 8,
    marginVertical: 4,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    width: '48.5%',
    alignItems: 'center',
  },
  // Spec 294 (CA-5): en Inicio, sin fondo ni borde exterior (anula los de `contenedorMes`).
  contenedorMesCompleto: {
    width: '100%',
    paddingVertical: TOKENS.spacing.ms,
    paddingHorizontal: TOKENS.spacing.sm,
    marginVertical: 0,
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  tituloMes: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 4,
    alignSelf: 'flex-start',
    paddingLeft: 2,
  },
  tituloMesGrande: {
    fontSize: TOKENS.fontSize.sm,
    letterSpacing: 1.4,
    marginBottom: 8,
    alignSelf: 'center',
  },
  filaDiasSemana: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    width: 7 * 17,
    marginBottom: 3,
  },
  filaDiasSemanaGrande: {
    marginBottom: 6,
    justifyContent: 'center',
  },
  textoDiaSemana: {
    width: 14,
    marginHorizontal: 1.5,
    textAlign: 'center',
    color: TOKENS.colors.textMuted, // Spec 023: antes #555555 (contraste ~2.6)
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
  },
  textoDiaSemanaGrande: {
    marginHorizontal: 3,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    color: TOKENS.colors.textSecondary,
  },
  cuadriculaMes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: 7 * 17,
    justifyContent: 'flex-start',
  },
  // Spec 172 (CA-1): a la izquierda, para que la última fila corta quede bajo sus columnas (el ancho ya es 7 × columna).
  cuadriculaMesGrande: {
    justifyContent: 'flex-start',
  },
});
