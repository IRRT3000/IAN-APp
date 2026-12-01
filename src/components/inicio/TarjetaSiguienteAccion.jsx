/**
 * Tarjeta «Siguiente acción» de Inicio (Spec 076, RF-2): una sugerencia y un botón que la resuelve.
 * La acción «+ 250 ml» suma agua aquí mismo con `useSumarVaso` (candado, confirmación y aviso si falla).
 * Spec 152 (CA-1): si la sugerencia trae `progreso` (la de completar el perfil), se ve una barra de avance.
 * Spec 158 (CA-3): «Resumen del día» es un enlace dentro de la tarjeta (`onResumenDia`), no un botón suelto.
 */
import React from 'react';
import { StyleSheet } from 'react-native';
import { BarraProgreso, Boton, EncabezadoSeccion, Tarjeta, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { useSumarVaso } from '../../utils/useSumarVaso';

export default function TarjetaSiguienteAccion({ sugerencia, fechaHoy, onAguaSumada, manejadores = {}, onResumenDia }) {
  const { sumarVaso, guardando } = useSumarVaso(fechaHoy, onAguaSumada);

  const { accion } = sugerencia;
  const alPulsar = accion.id === 'agua' ? sumarVaso : manejadores[accion.id];
  return (
    <Tarjeta>
      <EncabezadoSeccion etiqueta="Siguiente acción" style={styles.encabezado} />
      <Text style={styles.texto}>{sugerencia.texto}</Text>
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
          variante="primario"
          tamano="mediano"
          anchoCompleto
          icono={accion.icono}
          texto={accion.texto}
          etiqueta={accion.id === 'agua' ? `${accion.texto}: sumar un vaso de agua` : accion.texto}
          deshabilitado={guardando}
          onPress={alPulsar}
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
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  encabezado: { minHeight: 0, marginBottom: TOKENS.spacing.sm },
  texto: { ...TOKENS.typography.body, color: TOKENS.colors.textPrimary, marginBottom: TOKENS.spacing.ms },
  barra: { marginBottom: TOKENS.spacing.ms },
  enlace: { alignSelf: 'flex-start', marginTop: TOKENS.spacing.xs },
});
