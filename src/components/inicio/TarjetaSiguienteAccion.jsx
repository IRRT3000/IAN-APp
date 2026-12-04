/**
 * Tarjeta «Siguiente acción» de Inicio (Spec 076, RF-2): una sugerencia y un botón que la resuelve.
 * La acción «+ 250 ml» suma agua aquí mismo con `useSumarVaso` (candado, confirmación y aviso si falla).
 * Spec 152 (CA-1): si la sugerencia trae `progreso` (la de completar el perfil), se ve una barra de avance.
 * Spec 158 (CA-3): «Resumen del día» es un enlace dentro de la tarjeta (`onResumenDia`), no un botón suelto.
 * Spec 161 (CA-3): sin etiqueta «Siguiente acción»; la sugerencia es el encabezado accesible.
 * Spec 164 (CA-3): su botón es secundario; la acción principal de Inicio es el «Registrar» fijo.
 * Spec 294 (CA-1): sin caja; la frase en `headline` y su acción como botón de texto (`fantasma`).
 * Spec 302 (CA-2): raya izquierda salvia (sin fondo ni radio) y la acción como chip tenue (`secundario`).
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BarraProgreso, Boton, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { useSumarVaso } from '../../utils/useSumarVaso';

export default function TarjetaSiguienteAccion({ sugerencia, fechaHoy, onAguaSumada, manejadores = {}, onResumenDia }) {
  const { sumarVaso, guardando } = useSumarVaso(fechaHoy, onAguaSumada);

  const { accion } = sugerencia;
  const alPulsar = accion.id === 'agua' ? sumarVaso : manejadores[accion.id];
  return (
    <View style={styles.bloque}>
      <Text style={styles.texto} accessibilityRole="header" aria-level={2} testID="siguiente-accion">
        {sugerencia.texto}
      </Text>
      {sugerencia.progreso ? (
        <BarraProgreso
          valor={sugerencia.progreso.hechos}
          meta={sugerencia.progreso.total}
          etiquetaAccesible={`Perfil: ${sugerencia.progreso.hechos} de ${sugerencia.progreso.total} pasos`}
          style={styles.barra}
        />
      ) : null}
      {typeof alPulsar === 'function' ? (
        <Boton
          variante="secundario"
          tamano="mediano"
          icono={accion.icono}
          texto={accion.texto}
          etiqueta={accion.id === 'agua' ? `${accion.texto}: sumar un vaso de agua` : accion.texto}
          deshabilitado={guardando}
          onPress={alPulsar}
          style={styles.accion}
        />
      ) : null}
      {typeof onResumenDia === 'function' ? (
        <Boton
          variante="fantasma"
          icono="file-text"
          texto="Resumen del día"
          etiqueta="Resumen del día"
          onPress={onResumenDia}
          style={styles.enlace}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bloque: {
    borderLeftWidth: TOKENS.borders.widthFocus,
    borderLeftColor: TOKENS.colors.accent,
    paddingLeft: TOKENS.spacing.md,
  },
  texto: { ...TOKENS.typography.headline, color: TOKENS.colors.textPrimary, marginBottom: TOKENS.spacing.ms },
  barra: { marginTop: TOKENS.spacing.sm, marginBottom: TOKENS.spacing.ms },
  accion: { alignSelf: 'flex-start' },
  enlace: { alignSelf: 'flex-start', marginTop: TOKENS.spacing.xs },
});
