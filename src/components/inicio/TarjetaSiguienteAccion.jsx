/**
 * Tarjeta «Siguiente acción» de Inicio (Spec 076, RF-2): una sugerencia y un botón que la resuelve.
 * La acción «+ 250 ml» suma agua aquí mismo, con candado contra el doble toque y aviso si falla.
 */
import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Boton, EncabezadoSeccion, Tarjeta, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { sumarAgua } from '../../services/storage';
import { vibrarError, vibrarExito } from '../../services/haptics';
import { reproducirSonido } from '../../services/sonidos';
import { anunciar, anunciarError } from '../../utils/accesibilidad';
import { mostrarAlerta } from '../../utils/alertUtils';
import { mostrarConfirmacion } from '../../utils/confirmacionGuardado';

export default function TarjetaSiguienteAccion({ sugerencia, fechaHoy, onAguaSumada, manejadores = {} }) {
  const [guardando, setGuardando] = useState(false);

  const sumarVaso = async () => {
    // Candado contra el doble toque: el botón se deshabilita mientras guarda.
    if (guardando) return;
    setGuardando(true);
    try {
      const mapa = await sumarAgua(fechaHoy, 250);
      onAguaSumada?.(mapa?.[fechaHoy] ?? 0);
      vibrarExito();
      mostrarConfirmacion('Agua sumada');
      anunciar('Sumaste 250 mililitros de agua');
    } catch {
      vibrarError();
      reproducirSonido('error');
      anunciarError('No se pudo guardar el agua');
      mostrarAlerta('No se pudo guardar el agua', 'Inténtalo de nuevo en un momento.');
    } finally {
      setGuardando(false);
    }
  };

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
          etiqueta={accion.id === 'agua' ? 'Sumar 250 mililitros de agua' : accion.texto}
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
