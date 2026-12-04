/**
 * Barra del cronómetro de estudio (Spec 100, RF-7 y RF-12). Ocupa el sitio de «Nueva sesión»
 * en la barra fija con el mismo alto (ALTO_BARRA_ACCION_FIJA). Sin región viva: los cambios se anuncian con `anunciar`.
 * El tiempo sale de `useAhoraCronometro` (Spec 114), así el tick de 1 s solo re-renderiza esta barra
 * y no toda la vista de Estudio.
 * En anchos estrechos (< 360 dp) «Terminar» queda solo con icono; el nombre accesible no cambia.
 */
import React, { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Text } from '../base/Texto';
import Pulsable from '../base/Pulsable';
import { TOKENS } from '../../theme/tokens';
import {
  TEXTO_SIGUES_ESTUDIANDO,
  estaEnPausa,
  formatearCronometro,
  pareceOlvidado,
  textoCronometroLeido,
} from '../../utils/cronometroEstudio';
import { useAhoraCronometro } from '../../utils/useAhoraCronometro';
export const ANCHO_TERMINAR_SOLO_ICONO = 360;

const C = TOKENS.colors;
const T = TOKENS.typography;

// React 19: `ref` llega como prop y Pulsable la reenvía al Pressable (Spec 108, I8).
function BotonIcono({ icono, etiqueta, onPress, deshabilitado = false, pista, testID, ref }) {
  return (
    <Pulsable
      ref={ref}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityHint={pista}
      aria-disabled={deshabilitado}
      disabled={deshabilitado}
      onPress={deshabilitado ? undefined : onPress}
      style={({ pressed }) => [
        styles.botonIcono,
        pressed && !deshabilitado && styles.botonIconoPulsado,
        deshabilitado && styles.botonIconoDeshabilitado,
      ]}
    >
      <Feather name={icono} size={18} color={deshabilitado ? C.textMuted : C.textPrimary} />
    </Pulsable>
  );
}

function BarraCronometroEstudio({
  estado,
  marcaMs = 0,
  reanudarDeshabilitado = false,
  notaTope = '',
  onPausar,
  onReanudar,
  onTerminar,
  onDescartar,
  enfocarPausa = false,
  onPausaEnfocada,
}) {
  const { width } = useWindowDimensions();
  const pausarRef = useRef(null);
  const estrecho = width < ANCHO_TERMINAR_SOLO_ICONO;
  const enPausa = estaEnPausa(estado);
  // Spec 114: el tick lo da el hook compartido con la franja de Inicio.
  const transcurrido = useAhoraCronometro(estado, marcaMs);
  // Spec 310 (CA-5): más de 3 h sin pausa, se pregunta si sigue estudiando.
  const olvidado = pareceOlvidado(estado, transcurrido);

  // Spec 108 (I8): en la web, cuando el usuario acaba de iniciar el cronómetro, el foco va a «Pausar»
  // (el botón «Cronómetro» que tenía el foco ya no existe). Al montar con uno que ya corría, no.
  useEffect(() => {
    if (!enfocarPausa || enPausa) return undefined;
    if (Platform.OS !== 'web') {
      if (typeof onPausaEnfocada === 'function') onPausaEnfocada();
      return undefined;
    }
    const id = setTimeout(() => {
      pausarRef.current?.focus?.();
      if (typeof onPausaEnfocada === 'function') onPausaEnfocada();
    }, 0);
    return () => clearTimeout(id);
  }, [enfocarPausa, enPausa, onPausaEnfocada]);

  const leido = `Tiempo de estudio: ${textoCronometroLeido(transcurrido, enPausa)}${olvidado ? `. ${TEXTO_SIGUES_ESTUDIANDO}` : ''}${
    notaTope ? `. ${notaTope}` : ''
  }`;
  return (
    <View style={styles.fila} testID="barra-cronometro-estudio">
      <View style={styles.bloqueTiempo}>
        <Text
          accessibilityRole="timer"
          accessibilityLabel={leido}
          style={styles.tiempo}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}
        >
          {formatearCronometro(transcurrido)}
        </Text>
        {enPausa ? (
          <Text
            style={styles.enPausa}
            numberOfLines={1}
            maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}
            importantForAccessibility="no"
            aria-hidden
          >
            En pausa
          </Text>
        ) : null}
        {olvidado ? (
          <Text
            testID="cronometro-sigues"
            style={styles.enPausa}
            numberOfLines={1}
            maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}
            importantForAccessibility="no"
            aria-hidden
          >
            {TEXTO_SIGUES_ESTUDIANDO}
          </Text>
        ) : null}
      </View>

      {enPausa ? (
        <BotonIcono
          testID="cronometro-reanudar"
          icono="play"
          etiqueta="Reanudar cronómetro"
          pista={reanudarDeshabilitado ? notaTope : undefined}
          deshabilitado={reanudarDeshabilitado}
          onPress={onReanudar}
        />
      ) : (
        <BotonIcono ref={pausarRef} testID="cronometro-pausar" icono="pause" etiqueta="Pausar cronómetro" onPress={onPausar} />
      )}

      {enPausa ? (
        <BotonIcono testID="cronometro-descartar" icono="x" etiqueta="Descartar cronómetro" onPress={onDescartar} />
      ) : null}

      <Pulsable
        testID="cronometro-terminar"
        accessibilityRole="button"
        accessibilityLabel="Terminar y registrar la sesión"
        onPress={onTerminar}
        style={({ pressed }) => [
          styles.botonTerminar,
          estrecho && styles.botonTerminarIcono,
          pressed && styles.botonTerminarPulsado,
        ]}
      >
        {estrecho ? (
          <Feather name="check" size={20} color={C.onAccent} testID="cronometro-terminar-icono" />
        ) : (
          <Text style={styles.textoTerminar} numberOfLines={1} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
            Terminar
          </Text>
        )}
      </Pulsable>
    </View>
  );
}

export default React.memo(BarraCronometroEstudio);

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.sm,
    minHeight: TOKENS.touchTarget.ctaHeight,
  },
  bloqueTiempo: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  // Interlineado compacto: tiempo + «En pausa» con texto ×1,2 caben en ctaHeight (24 + 14 = 38 → 45,6).
  tiempo: {
    ...T.metricM,
    lineHeight: 24,
    color: C.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  enPausa: {
    ...T.caption,
    lineHeight: 14,
    color: C.textSecondary,
  },
  botonIcono: {
    minWidth: TOKENS.touchTarget.minSize,
    minHeight: TOKENS.touchTarget.minSize,
    borderRadius: TOKENS.radii.md,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderStrong,
    backgroundColor: C.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonIconoPulsado: { backgroundColor: C.surfaceInteractive },
  botonIconoDeshabilitado: { borderColor: C.borderSubtle },
  botonTerminar: {
    minHeight: TOKENS.touchTarget.ctaHeight,
    paddingHorizontal: TOKENS.spacing.md,
    borderRadius: TOKENS.radii.md,
    borderWidth: TOKENS.borders.width,
    borderColor: C.accent,
    backgroundColor: C.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonTerminarIcono: { minWidth: TOKENS.touchTarget.ctaHeight, paddingHorizontal: 0 },
  botonTerminarPulsado: { backgroundColor: C.accentPressed },
  textoTerminar: {
    ...T.headline,
    color: C.onAccent,
  },
});
