import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Tocable from '../base/Tocable';
import { Text } from '../base/Texto';
import { Feather } from '@expo/vector-icons';
import MonthBlock from './MonthBlock';
import DaySummaryModal from './DaySummaryModal';
import LeyendaNiveles from './LeyendaNiveles';
import HojaGlosario, { BotonGlosario } from '../base/HojaGlosario';
import { anunciar } from '../../utils/accesibilidad';
import { TOKENS } from '../../theme/tokens';

const DOCE_MESES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const CLAVE_FECHA = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Spec 304 (CA-5): meses que se pintan. Si el año mostrado es el del primer registro, empieza en su mes;
 * sin registros (o con claves que no son fechas), los 12. Lee la clave con `slice`, sin pasar por Date.
 */
export const mesesDesdePrimerRegistro = (resumenAnual, year) => {
  const claves = Object.keys(resumenAnual || {}).filter((k) => CLAVE_FECHA.test(k)).sort();
  if (claves.length === 0) return DOCE_MESES;
  const primera = claves[0];
  const mes = Number(primera.slice(5, 7)) - 1;
  if (Number(primera.slice(0, 4)) !== Number(year) || mes < 0 || mes > 11) return DOCE_MESES;
  return DOCE_MESES.slice(mes);
};

export default function MapaCalorAnual({
  resumenAnual = {},
  contextoHabitos = null,
  // Spec 123: áreas marcadas (leyenda y resumen del día); sin ella, las seis.
  areasActivas,
  year = new Date().getFullYear(),
  onYearChange,
  fechaHoy,
  onAlternarDescanso,
  onIrAFitnessTracker,
  onIrANutricion,
}) {
  const anioActualLocal = new Date().getFullYear();
  const [fechaSeleccionada, setFechaSeleccionada] = useState(null);
  // Spec 114 (RF-6): «¿Qué significa?» junto a la leyenda, con su propia hoja.
  const [glosarioVisible, setGlosarioVisible] = useState(false);

  const puedeAvanzarAnio = year < anioActualLocal;
  const mesesIndices = mesesDesdePrimerRegistro(resumenAnual, year);
  const pocosMeses = mesesIndices.length <= 3;

  const handlePrevYear = () => {
    if (typeof onYearChange === 'function') {
      onYearChange(year - 1);
      anunciar(`Mostrando ${year - 1}`);
    }
  };

  const handleNextYear = () => {
    if (puedeAvanzarAnio && typeof onYearChange === 'function') {
      onYearChange(year + 1);
      anunciar(`Mostrando ${year + 1}`);
    }
  };

  const handleSelectDay = (fechaStr) => {
    setFechaSeleccionada(fechaStr);
  };

  const handleCloseModal = () => {
    setFechaSeleccionada(null);
  };

  return (
    <View style={styles.contenedor}>
      <View style={styles.encabezado}>
        <View style={styles.textosEncabezado}>
          <Text style={styles.titulo}>Constancia</Text>
          <Text style={styles.subtitulo}>Más intenso, día más completo</Text>
        </View>

        <View style={styles.selectorAnio}>
          <Tocable
            accessibilityRole="button" accessibilityLabel="Año anterior"
            style={styles.botonAnio}
            onPress={handlePrevYear}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="chevron-left" size={16} color={TOKENS.colors.textPrimary} />
          </Tocable>

          <Text style={styles.textoAnioActual} role="img" accessibilityLabel={`Año ${year}`}>
            {year}
          </Text>

          <Tocable
            accessibilityRole="button" accessibilityLabel="Año siguiente" aria-disabled={!puedeAvanzarAnio || undefined}
            style={[styles.botonAnio, !puedeAvanzarAnio && styles.botonAnioDeshabilitado]}
            disabled={!puedeAvanzarAnio}
            estiloDesactivado={false}
            onPress={handleNextYear}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather
              name="chevron-right"
              size={16}
              color={puedeAvanzarAnio ? TOKENS.colors.textPrimary : TOKENS.colors.textMuted}
            />
          </Tocable>
        </View>
      </View>

      {/* Spec 109 (RF-3): una sola parada de Tab para todo el año; las flechas cruzan de mes. */}
      <View style={styles.cuadriculaMeses} dataSet={{ mapaCalor: '1' }}>
        {mesesIndices.map((monthIndex) => (
          <MonthBlock
            key={`mes-${year}-${monthIndex}`}
            year={year}
            monthIndex={monthIndex}
            resumenAnual={resumenAnual}
            fechaHoy={fechaHoy}
            onSelectDay={handleSelectDay}
            // Spec 310 (CA-3): con 3 meses o menos, celdas grandes y sin caja propia (como el mes de Inicio).
            anchoCompleto={pocosMeses}
            tamanoGrande={pocosMeses}
          />
        ))}
      </View>

      {/* Spec 104: la misma leyenda que Inicio (LeyendaNiveles). */}
      <View style={styles.seccionLeyenda}>
        <LeyendaNiveles areas={areasActivas} />
        {/* Spec 114 (B2): hermano de la leyenda, fuera de su `role="img"`. */}
        <BotonGlosario onPress={() => setGlosarioVisible(true)} style={styles.botonGlosario} />
      </View>
      <HojaGlosario visible={glosarioVisible} enfoque="mapa" onCerrar={() => setGlosarioVisible(false)} />

      <DaySummaryModal
        visible={Boolean(fechaSeleccionada)}
        fechaStr={fechaSeleccionada}
        resumen={fechaSeleccionada ? resumenAnual[fechaSeleccionada] : null}
        contextoHabitos={contextoHabitos}
        areasActivas={areasActivas}
        fechaHoy={fechaHoy}
        onClose={handleCloseModal}
        onAlternarDescanso={onAlternarDescanso}
        onIrAEntrenos={onIrAFitnessTracker}
        onIrANutricion={onIrANutricion}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    elevation: 3,
  },
  encabezado: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: TOKENS.colors.borderSubtle,
  },
  textosEncabezado: {
    flex: 1,
  },
  titulo: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.base,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  subtitulo: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    marginTop: 2,
  },
  selectorAnio: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.pill,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
  },
  botonAnio: {
    padding: 4,
  },
  botonAnioDeshabilitado: {
    opacity: 0.3,
  },
  textoAnioActual: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.sm,
    fontWeight: '700',
    marginHorizontal: 8,
  },
  cuadriculaMeses: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  botonGlosario: { alignSelf: 'center', marginTop: TOKENS.spacing.xs },
  seccionLeyenda: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.borderSubtle,
    alignItems: 'center',
  },
});
