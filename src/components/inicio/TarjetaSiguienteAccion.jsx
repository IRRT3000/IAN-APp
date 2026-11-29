/**
 * Tarjeta «Siguiente acción» de Inicio (Spec 076, RF-2): una sugerencia y un botón que la resuelve.
 * La acción «+ 250 ml» suma agua aquí mismo con `useSumarVaso` (candado, confirmación y aviso si falla).
 */
import React from 'react';
import { StyleSheet } from 'react-native';
import { Boton, EncabezadoSeccion, Tarjeta, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { useSumarVaso } from '../../utils/useSumarVaso';

export default function TarjetaSiguienteAccion({ sugerencia, fechaHoy, onAguaSumada, manejadores = {} }) {
  const { sumarVaso, guardando } = useSumarVaso(fechaHoy, onAguaSumada);

  const { accion } = sugerencia;
  const alPulsar = accion.id === 'agua' ? sumarVaso : manejadores[accion.id];
  return (
    <Tarjeta>
      <EncabezadoSeccion etiqueta="Siguiente acción" style={styles.encabezado} />
      <Text style={styles.texto}>{sugerencia.texto}</Text>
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
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  encabezado: { minHeight: 0, marginBottom: TOKENS.spacing.sm },
  texto: { ...TOKENS.typography.body, color: TOKENS.colors.textPrimary, marginBottom: TOKENS.spacing.ms },
});
