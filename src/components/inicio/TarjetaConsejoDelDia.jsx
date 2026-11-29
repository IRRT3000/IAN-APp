/**
 * Tarjeta «Consejo del día» de Inicio (Spec 079, RF-1 y RF-6). Sin consejo no se pinta.
 * El texto del botón lo pone la app según la acción; el agua suma aquí con `useSumarVaso`.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Boton, BotonIA, EncabezadoSeccion, Tarjeta, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { ACCIONES_CONSEJO } from '../../utils/consejoDiario';
import { useSumarVaso } from '../../utils/useSumarVaso';

export default function TarjetaConsejoDelDia({ consejo, fechaHoy, onAguaSumada, manejadores = {} }) {
  const { sumarVaso, guardando } = useSumarVaso(fechaHoy, onAguaSumada);
  if (!consejo) return null;

  const accion = ACCIONES_CONSEJO[consejo.accion];
  const alPulsar = consejo.accion === 'agua' ? sumarVaso : manejadores[consejo.accion];

  return (
    <Tarjeta>
      <View accessible accessibilityRole="summary" accessibilityLabel={`Consejo del día. ${consejo.titulo}. ${consejo.consejo}`} testID="consejo-del-dia">
        <EncabezadoSeccion etiqueta="Consejo del día" style={styles.encabezado} />
        <Text style={styles.titulo}>{consejo.titulo}</Text>
        <Text style={styles.texto}>{consejo.consejo}</Text>
      </View>
      {accion && typeof alPulsar === 'function' ? (
        <Boton
          variante="secundario"
          tamano="mediano"
          anchoCompleto
          icono={accion.icono}
          texto={accion.texto}
          etiqueta={accion.etiqueta ?? accion.texto}
          deshabilitado={consejo.accion === 'agua' && guardando}
          onPress={alPulsar}
        />
      ) : null}
    </Tarjeta>
  );
}

/**
 * Spec 115 (B2): sin clave, Inicio muestra esta tarjeta compacta con el botón de IA apagado (no hay consejo local
 * inventado). Con clave, el consejo sigue siendo automático (una llamada al día) y esta tarjeta no sale.
 */
export function TarjetaConsejoSinClave({ onIrAConfiguracion }) {
  return (
    <Tarjeta>
      <EncabezadoSeccion etiqueta="Consejo del día" style={styles.encabezado} />
      <BotonIA
        texto="Consejo del día con IA"
        etiquetaAccesible="Consejo del día con IA"
        variante="secundario"
        disponible={false}
        onIrAConfiguracion={onIrAConfiguracion}
        testID="boton-consejo-ia"
      />
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  encabezado: { minHeight: 0, marginBottom: TOKENS.spacing.sm },
  titulo: { ...TOKENS.typography.headline, color: TOKENS.colors.textPrimary, marginBottom: TOKENS.spacing.xs },
  texto: { ...TOKENS.typography.body, color: TOKENS.colors.textSecondary, marginBottom: TOKENS.spacing.ms },
});
