/**
 * Hoja «Cómo va» del plan «Empiezo de cero» (Spec 125, RF-3): sesiones hechas, semanas que faltan y la progresión.
 * Se abre desde Entrenos (no encima de otro modal), así que cierra con Escape (`cerrarConEscape`).
 */
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import ModalAccesible from '../ModalAccesible';
import { Text } from '../base/Texto';
import Boton from '../base/Boton';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { conNumero } from '../../utils/plural';
import { lineasProgresion } from '../../utils/planCero';
import { AVISO_PLAN, SEMANAS_PLAN } from '../../constants/planesCero';

const C = TOKENS.colors;
const T = TOKENS.typography;

export default function HojaComoVaPlan({ visible, resumen, onCerrar }) {
  const insets = useSafeInsets();
  if (!resumen) return null;
  const { plan, terminado } = resumen;
  const minutos = plan?.caminata?.minutosPorSemana;
  return (
    <ModalAccesible
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCerrar}
      cerrarConEscape
    >
      <View
        style={[styles.fondo, { paddingTop: insets.top + TOKENS.spacing.md, paddingBottom: insets.bottom + TOKENS.spacing.md }]}
      >
        <View style={styles.tarjeta} testID="hoja-como-va">
          <Text style={styles.titulo} accessibilityRole="header" aria-level={2}>
            Cómo va el plan
          </Text>
          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
            <Text style={styles.subtitulo}>{plan.titulo}</Text>
            <Text style={styles.dato}>{`Sesiones hechas: ${resumen.sesionesHechas}`}</Text>
            <Text style={styles.dato}>
              {terminado
                ? `Terminaste las ${SEMANAS_PLAN} semanas.`
                : `Semana ${resumen.semana} de ${SEMANAS_PLAN} · ${
                    resumen.semanasRestantes === 0
                      ? 'es la última semana'
                      : `${conNumero(resumen.semanasRestantes, 'semana', 'semanas')} más después de esta`
                  }`}
            </Text>
            <Text style={styles.etiqueta}>Progresión</Text>
            {lineasProgresion(plan).map((linea) => (
              <Text key={linea} style={styles.linea}>
                {linea}
              </Text>
            ))}
            {Array.isArray(minutos) ? (
              <Text style={styles.linea}>
                {`Caminata: ${minutos[0]} min las semanas 1 y 2, ${minutos[2]} min las 3 y 4 y ${minutos[4]} min las 5 y 6.`}
              </Text>
            ) : null}
            <Text style={styles.aviso}>{AVISO_PLAN}</Text>
          </ScrollView>
          <Boton variante="secundario" texto="Listo" anchoCompleto onPress={onCerrar} style={styles.botonListo} />
        </View>
      </View>
    </ModalAccesible>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: C.scrim, justifyContent: 'flex-end', paddingHorizontal: TOKENS.spacing.md },
  tarjeta: {
    backgroundColor: C.surface,
    borderColor: C.borderDefault,
    borderWidth: TOKENS.borders.width,
    borderRadius: TOKENS.radii.lg,
    flexShrink: 1,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
    padding: TOKENS.spacing.md,
  },
  titulo: { ...T.tituloHoja, color: C.textPrimary, marginBottom: TOKENS.spacing.sm },
  scroll: { flexShrink: 1 },
  subtitulo: { ...T.headline, color: C.textPrimary, marginBottom: TOKENS.spacing.xs },
  dato: { ...T.callout, color: C.textPrimary, marginTop: TOKENS.spacing.xs },
  etiqueta: { ...T.labelCategory, marginTop: TOKENS.spacing.md, marginBottom: TOKENS.spacing.xs },
  linea: { ...T.callout, color: C.textSecondary, marginTop: TOKENS.spacing.xs },
  aviso: { ...T.caption, color: C.textMuted, marginTop: TOKENS.spacing.md },
  botonListo: { marginTop: TOKENS.spacing.sm },
});
