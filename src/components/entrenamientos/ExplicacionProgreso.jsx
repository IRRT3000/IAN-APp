/**
 * «Explicar mi progreso» bajo la gráfica del ejercicio (Spec 124, RF-5).
 * - Siempre se ve el `BotonIA` (Spec 115): sin clave, apagado con «Ir a Configuración» y nunca llama.
 * - Con una explicación guardada para el ejercicio, la métrica y la fecha del último punto, se muestra la tarjeta
 *   sin volver a llamar (CA-5). Un fallo (también una respuesta que no cumple el esquema) avisa y no guarda.
 */
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BotonIA, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { explicarProgreso, firmaDeProgreso, leerExplicacionProgreso } from '../../services/explicacionProgreso';
import { claveExplicacionProgreso } from '../../utils/explicacionProgreso';
import { mostrarAlerta } from '../../utils/alertUtils';
import { anunciar } from '../../utils/accesibilidad';
import { vibrarError, vibrarExito } from '../../services/haptics';

const C = TOKENS.colors;
const T = TOKENS.typography;

export default function ExplicacionProgreso({ nombre, metrica, puntos, rango, ultimaSesion, onIrAConfiguracion }) {
  const ultimaFecha = puntos.length > 0 ? puntos[puntos.length - 1].fecha : null;
  // M2: la firma de los puntos y el rango también deciden si lo guardado sirve.
  const firma = firmaDeProgreso({ nombre, metrica, puntos });
  const base = claveExplicacionProgreso(nombre, metrica, ultimaFecha);
  const clave = base && firma ? `${base}|${firma}|${rango ?? ''}` : null;
  const [estado, setEstado] = useState({ clave: null, entrada: null });
  const [pidiendo, setPidiendo] = useState(null);
  const montadoRef = useRef(true);
  const claveRef = useRef(clave);
  useEffect(() => {
    claveRef.current = clave;
  }, [clave]);
  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!clave) return undefined;
    let vigente = true;
    leerExplicacionProgreso(nombre, metrica, ultimaFecha, { firma, rango }).then((entrada) => {
      if (vigente) setEstado({ clave, entrada });
    });
    return () => {
      vigente = false;
    };
  }, [clave, nombre, metrica, ultimaFecha, firma, rango]);

  if (!clave) return null;
  const entrada = estado.clave === clave ? estado.entrada : null;

  const pedir = async () => {
    const pedida = clave;
    setPidiendo(pedida);
    try {
      const nueva = await explicarProgreso({ nombre, metrica, puntos, rango, ultimaSesion });
      if (!montadoRef.current || !nueva || claveRef.current !== pedida) return;
      setEstado({ clave: pedida, entrada: nueva });
      vibrarExito();
      anunciar('Explicación del progreso lista');
    } catch (error) {
      if (!montadoRef.current || claveRef.current !== pedida) return;
      vibrarError();
      mostrarAlerta('No se pudo explicar tu progreso', error?.message || 'Gemini no respondió. Inténtalo de nuevo.', [
        { text: 'Entendido', style: 'cancel' },
      ]);
    } finally {
      if (montadoRef.current) setPidiendo((actual) => (actual === pedida ? null : actual));
    }
  };

  if (entrada) {
    return (
      <View style={styles.tarjeta} testID="explicacion-progreso">
        <Text style={styles.etiqueta} accessibilityRole="header" aria-level={3}>
          TU PROGRESO, SEGÚN LA IA
        </Text>
        <Text style={styles.resumen}>{entrada.resumen}</Text>
        <Text style={styles.etiquetaConsejo}>Próximas sesiones</Text>
        <Text style={styles.consejo}>{entrada.consejo}</Text>
      </View>
    );
  }

  return (
    <BotonIA
      texto="Explicar mi progreso"
      etiquetaAccesible="Explicar mi progreso con IA"
      variante="secundario"
      apartado="entrenos"
      ocupado={pidiendo === clave}
      onPress={pedir}
      onIrAConfiguracion={onIrAConfiguracion}
      testID="boton-explicar-progreso"
      style={styles.boton}
    />
  );
}

const styles = StyleSheet.create({
  boton: { marginTop: TOKENS.spacing.sm },
  tarjeta: {
    marginTop: TOKENS.spacing.sm,
    backgroundColor: C.surfaceElevated,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.ms,
  },
  etiqueta: { ...T.labelCategory, marginBottom: TOKENS.spacing.xs },
  resumen: { ...T.callout, color: C.textPrimary },
  etiquetaConsejo: { ...T.caption, color: C.textPrimary, marginTop: TOKENS.spacing.sm },
  consejo: { ...T.callout, color: C.textSecondary, marginTop: 2 },
});
