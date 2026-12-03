/**
 * Tarjeta del plan «Empiezo de cero» activo en Entrenos (Spec 125, RF-3): «Empiezo de cero · Semana 2 de 6»,
 * «Hoy toca: Sesión B» y los botones «Empezar sesión», «Cómo va» y «Dejar el plan». Al pasar la semana 6,
 * «¡Terminaste el plan!» con «Ver plantillas» y «Repetir el plan». Sin lógica de guardado: todo llega por props.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../base/Texto';
import Boton from '../base/Boton';
import { TOKENS } from '../../theme/tokens';
import { NOTA_DESCANSO_PLAN, SEMANAS_PLAN } from '../../constants/planesCero';
import { conNumero } from '../../utils/plural';

const C = TOKENS.colors;
const T = TOKENS.typography;

/** «Sesión B» o, en «Caminar y movilidad», «caminar 15 min y movilidad». */
const queToca = (resumen) =>
  resumen.minutos ? `caminar ${resumen.minutos} min y movilidad` : `Sesión ${resumen.sesion}`;

/** Spec 134 (E5): con la sesión de hoy ya hecha, sustituye a la nota del descanso y a «La próxima…».
 * Spec 278 (CA-2): el plan deja un día de descanso entre sesiones. */
export const TEXTO_HECHO_HOY = 'Hecho por hoy. Mañana descansa: la siguiente sesión, pasado mañana.';

/** «Hoy toca: Sesión B»; con la sesión de hoy ya terminada, «Sesión de hoy terminada»; el día después de una
 * sesión, «Hoy toca descansar» (Spec 278, CA-3). */
export function textoHoyToca(resumen) {
  if (!resumen || resumen.terminado) return '';
  if (resumen.hechaHoy) return 'Sesión de hoy terminada';
  return resumen.descansoHoy ? 'Hoy toca descansar' : `Hoy toca: ${queToca(resumen)}`;
}

/** Spec 278 (CA-3): en el día de descanso, «Mañana: Sesión B. Si prefieres, puedes hacerla hoy.». */
export function textoDescansoHoy(resumen) {
  return `Mañana: ${queToca(resumen)}. Si prefieres, puedes hacerla hoy.`;
}

export default function TarjetaPlanActivo({ resumen, onEmpezarSesion, onComoVa, onDejar, onVerPlantillas, onRepetir }) {
  if (!resumen) return null;
  const { plan, terminado } = resumen;

  if (terminado) {
    return (
      <View style={styles.tarjeta} testID="tarjeta-plan-activo">
        <Text style={styles.etiqueta}>Empiezo de cero</Text>
        <Text style={styles.titulo} accessibilityRole="header" aria-level={2}>
          ¡Terminaste el plan!
        </Text>
        <Text style={styles.texto}>
          {`Completaste las ${SEMANAS_PLAN} semanas de «${plan.titulo}» con ${conNumero(
            resumen.sesionesHechas,
            'sesión',
            'sesiones'
          )}. Puedes seguir con una plantilla o repetir el plan.`}
        </Text>
        <View style={styles.acciones}>
          <Boton variante="secundario" icono="list" texto="Ver plantillas" anchoCompleto onPress={onVerPlantillas} />
          <Boton variante="secundario" icono="rotate-ccw" texto="Repetir el plan" anchoCompleto onPress={onRepetir} />
          <Boton variante="fantasma" icono="x" texto="Dejar el plan" anchoCompleto onPress={onDejar} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.tarjeta} testID="tarjeta-plan-activo">
      <Text style={styles.etiqueta}>{`Empiezo de cero · Semana ${resumen.semana} de ${SEMANAS_PLAN} del plan`}</Text>
      <Text style={styles.titulo} accessibilityRole="header" aria-level={2}>
        {textoHoyToca(resumen)}
      </Text>
      <Text style={styles.texto}>{plan.titulo}</Text>
      {resumen.hechaHoy ? (
        <Text style={styles.texto}>{TEXTO_HECHO_HOY}</Text>
      ) : resumen.descansoHoy ? (
        <Text style={styles.texto}>{textoDescansoHoy(resumen)}</Text>
      ) : (
        <Text style={styles.nota}>{NOTA_DESCANSO_PLAN}</Text>
      )}
      <View style={styles.acciones}>
        {/* Spec 134 (E5): con la sesión de hoy ya hecha, el botón queda desactivado y su nombre lo dice.
            Spec 164 (CA-3): secundario; la acción principal de Entrenos es «Empezar ejercicio». */}
        <Boton
          variante="secundario"
          icono="play"
          texto="Empezar sesión"
          etiqueta={`Empezar sesión: ${resumen.rutina?.nombre ?? plan.titulo}${
            resumen.hechaHoy ? '. Hecho por hoy, la siguiente sesión es pasado mañana' : ''
          }`}
          deshabilitado={resumen.hechaHoy}
          anchoCompleto
          onPress={onEmpezarSesion}
        />
        <View style={styles.filaSecundaria}>
          <Boton
            variante="secundario"
            icono="bar-chart-2"
            texto="Cómo va"
            etiqueta="Cómo va el plan"
            anchoCompleto
            onPress={onComoVa}
            style={styles.botonFila}
          />
          <Boton
            variante="fantasma"
            icono="x"
            texto="Dejar el plan"
            anchoCompleto
            onPress={onDejar}
            style={styles.botonFila}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: C.surface,
    borderRadius: TOKENS.radii.lg,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderStrong,
    padding: TOKENS.layout.cardPadding,
  },
  etiqueta: { ...T.labelCategory },
  titulo: { ...T.headline, color: C.textPrimary, marginTop: TOKENS.spacing.xs },
  texto: { ...T.callout, color: C.textSecondary, marginTop: TOKENS.spacing.xs },
  nota: { ...T.caption, color: C.textMuted, marginTop: TOKENS.spacing.sm },
  acciones: { gap: TOKENS.spacing.sm, marginTop: TOKENS.spacing.md },
  filaSecundaria: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm },
  botonFila: { flexGrow: 1, flexBasis: 140 },
});
