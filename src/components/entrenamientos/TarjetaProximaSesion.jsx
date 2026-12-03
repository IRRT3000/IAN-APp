/**
 * «Mi próxima sesión» en «Ver progreso» (Spec 271, CA-12 y CA-13): la sugerencia de la regla de la app, sin IA.
 * Solo lee las rutinas (para el objetivo); no escribe nada ni llama a Gemini.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import { cargarRutinas } from '../../services/rutinas';
import { PIE_PROGRESION, decidirProgresion, textoProgresion, tratarComoMenor } from '../../utils/progresionSugerida';

const C = TOKENS.colors;
const T = TOKENS.typography;

export default function TarjetaProximaSesion({ nombre, entrenamientos, perfil = null }) {
  const [rutinas, setRutinas] = useState([]);
  useEffect(() => {
    let vigente = true;
    (async () => {
      const lista = await cargarRutinas();
      if (vigente) setRutinas(lista);
    })();
    return () => {
      vigente = false;
    };
  }, []);

  const decision = useMemo(
    () => decidirProgresion({ entrenamientos, nombre, rutinas, menor: tratarComoMenor(perfil) }),
    [entrenamientos, nombre, rutinas, perfil]
  );
  const { titulo, porque } = textoProgresion(decision);

  return (
    <View style={styles.tarjeta} testID="tarjeta-proxima-sesion">
      <Text style={styles.encabezado} accessibilityRole="header" aria-level={3}>
        Mi próxima sesión
      </Text>
      <Text style={styles.etiqueta}>Sugerencia</Text>
      <Text style={styles.titulo}>{titulo}</Text>
      <Text style={styles.porque}>{porque}</Text>
      {decision.motivo.limitadoPorEdad ? <Text style={styles.porque}>Sumamos repeticiones antes que peso.</Text> : null}
      <Text style={styles.pie}>{PIE_PROGRESION}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    marginBottom: TOKENS.spacing.md,
    backgroundColor: C.surfaceElevated,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.ms,
  },
  encabezado: { ...T.labelCategory, marginBottom: TOKENS.spacing.xs },
  etiqueta: { ...T.caption, color: C.textMuted },
  titulo: { ...T.title, marginTop: TOKENS.spacing.xs },
  porque: { ...T.callout, color: C.textSecondary, marginTop: TOKENS.spacing.xs },
  pie: { ...T.caption, color: C.textMuted, marginTop: TOKENS.spacing.sm },
});
