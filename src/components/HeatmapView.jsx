import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { EncabezadoPantalla, FilaMetricas } from './base';
import MapaCalorAnual from './heatmap/MapaCalorAnual';
import { TOKENS } from '../theme/tokens';
import { altoBarraPestanas, estiloScrollFocoWeb, useVentanaBaja } from '../utils/barraPestanas';
import { useSafeInsets } from '../utils/useSafeInsets';
import { AREAS_DEL_DIA, ordenarAreas } from '../utils/waterGlassEngine';

export default function HeatmapView({
  resumenAnual = {},
  contextoHabitos = null,
  // Spec 123: áreas de «Qué cuenta en tu día»; sin ella, las seis.
  areasActivas,
  anioSeleccionado = new Date().getFullYear(),
  onCambiarAnio,
  fechaHoy,
  onAlternarDescanso,
  onIrAFitnessTracker,
  onIrANutricion,
  onVolver,
}) {
  const insets = useSafeInsets();
  const baja = useVentanaBaja();
  const altoPestanas = altoBarraPestanas(insets.bottom, baja);
  const estadisticasAnio = useMemo(() => {
    const entries = Object.values(resumenAnual);
    let diasActivos = 0;
    let diasAlCien = 0;
    let diasDescanso = 0;

    for (let i = 0; i < entries.length; i += 1) {
      const e = entries[i];
      if (
        e?.hasWorkout ||
        (e?.comidasCount && e.comidasCount > 0) ||
        e?.isRestDay ||
        e?.aguaMl > 0 ||
        e?.minutosEstudio > 0 ||
        // Spec 090: ánimo y sueño son áreas.
        Number.isInteger(e?.animo) ||
        e?.suenoHoras > 0
      ) {
        diasActivos += 1;
      }
      if (e?.score >= 1.0) {
        diasAlCien += 1;
      }
      if (e?.isRestDay) {
        diasDescanso += 1;
      }
    }

    return { diasActivos, diasAlCien, diasDescanso };
  }, [resumenAnual]);

  const numeroAreas = (ordenarAreas(areasActivas) || AREAS_DEL_DIA).length;

  return (
    <ScrollView
      style={[styles.contenedor, estiloScrollFocoWeb(altoPestanas)]}
      contentContainerStyle={{ paddingBottom: altoPestanas + TOKENS.spacing.xl }}
      showsVerticalScrollIndicator={false}
    >
      <EncabezadoPantalla
        sinInsetSuperior
        areaMaqueta="inicio"
        titulo="Tu año"
        subtitulo={numeroAreas === 1 ? 'El área de cada día' : `Las ${numeroAreas} áreas de cada día`}
        volver={typeof onVolver === 'function' ? { etiqueta: 'Volver a Inicio', onPress: onVolver } : undefined}
      />

      <View style={styles.bloque}>
        <FilaMetricas
          items={[
            { etiqueta: 'Días activos', valor: String(estadisticasAnio.diasActivos) },
            { etiqueta: 'Al 100 %', valor: String(estadisticasAnio.diasAlCien), etiquetaAccesible: `Días al 100 %: ${estadisticasAnio.diasAlCien}` },
            { etiqueta: 'Descansos', valor: String(estadisticasAnio.diasDescanso) },
          ]}
        />
      </View>

      <MapaCalorAnual
        resumenAnual={resumenAnual}
        contextoHabitos={contextoHabitos}
        areasActivas={areasActivas}
        year={anioSeleccionado}
        onYearChange={onCambiarAnio}
        fechaHoy={fechaHoy}
        onAlternarDescanso={onAlternarDescanso}
        onIrAFitnessTracker={onIrAFitnessTracker}
        onIrANutricion={onIrANutricion}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
  },
  bloque: { marginVertical: TOKENS.maqueta.tarjeta.separacion },
});
