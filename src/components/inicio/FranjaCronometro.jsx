/**
 * Franja del cronómetro de estudio en Inicio (Spec 114, RF-5). Sale solo con un cronómetro en marcha o en
 * pausa y usa la instancia única de `useCronometroEstudio` (vive en App): «Pausar» aquí pausa lo mismo que
 * se ve en Estudio. El tiempo lo calcula `useAhoraCronometro`, así el tick solo re-renderiza la franja.
 * El cronómetro no guarda la materia (se elige al terminar), así que la franja no la muestra.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Boton, Tarjeta, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import {
  TEXTO_SIGUES_ESTUDIANDO,
  estaEnPausa,
  formatearCronometro,
  pareceOlvidado,
  textoCronometroLeido,
} from '../../utils/cronometroEstudio';
import { useAhoraCronometro } from '../../utils/useAhoraCronometro';

function FranjaCronometro({ estado, marcaMs = 0, enTope = false, onPausar, onReanudar, onAbrirEstudio }) {
  const transcurrido = useAhoraCronometro(estado, marcaMs);
  const enPausa = estaEnPausa(estado);
  const titulo = enPausa ? 'Estudio en pausa' : pareceOlvidado(estado, transcurrido) ? TEXTO_SIGUES_ESTUDIANDO : 'Estudiando';
  const notaTope = enTope ? 'Llegaste al máximo de 12 horas' : '';
  const leido = `${titulo}: ${textoCronometroLeido(transcurrido, enPausa)}${notaTope ? `. ${notaTope}` : ''}`;
  return (
    <Tarjeta style={styles.tarjeta}>
      <View testID="franja-cronometro">
        <View style={styles.filaTiempo}>
          <Text style={styles.titulo} numberOfLines={1}>
            {titulo}
          </Text>
          <Text
            accessibilityRole="timer"
            accessibilityLabel={leido}
            style={styles.tiempo}
            numberOfLines={1}
            maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}
          >
            {formatearCronometro(transcurrido)}
          </Text>
        </View>
        {notaTope ? <Text style={styles.nota}>{notaTope}</Text> : null}
        <View style={styles.filaBotones}>
          {enPausa ? (
            <Boton
              variante="secundario"
              icono="play"
              texto="Seguir"
              etiqueta="Seguir el cronómetro de estudio"
              deshabilitado={enTope}
              onPress={onReanudar}
            />
          ) : (
            <Boton
              variante="secundario"
              icono="pause"
              texto="Pausar"
              etiqueta="Pausar el cronómetro de estudio"
              onPress={onPausar}
            />
          )}
          <Boton variante="fantasma" texto="Abrir Estudio" etiqueta="Abrir Estudio" onPress={onAbrirEstudio} />
        </View>
      </View>
    </Tarjeta>
  );
}

export default React.memo(FranjaCronometro);

const C = TOKENS.colors;
const T = TOKENS.typography;

const styles = StyleSheet.create({
  tarjeta: { paddingVertical: TOKENS.spacing.ms },
  filaTiempo: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: TOKENS.spacing.sm },
  titulo: { ...T.callout, fontWeight: '600', color: C.textSecondary, flexShrink: 1 },
  tiempo: { ...T.metricM, color: C.textPrimary, fontVariant: ['tabular-nums'] },
  nota: { ...T.caption, color: C.textSecondary, marginTop: TOKENS.spacing.xs },
  filaBotones: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginTop: TOKENS.spacing.sm },
});
