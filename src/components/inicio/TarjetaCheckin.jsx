/**
 * «¿Cómo estás hoy?»: ánimo (1–5) y horas de sueño en 2 toques (Spec 088, RF-2). Guarda al momento.
 * Spec 090: `pedirEdicion` (contador) la abre desde los anillos de Inicio y `racha` muestra los días seguidos.
 */
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BotonPaso, Pulsable, Tarjeta, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { anunciarError } from '../../utils/accesibilidad';
import { mostrarAlerta } from '../../utils/alertUtils';
import { leidoComodines } from '../../utils/textosRacha';
import { ETIQUETAS_ANIMO, textoSueno } from '../../utils/textosCheckin';
import { SUENO_MAX, SUENO_MIN } from '../../services/checkin';

export { ETIQUETAS_ANIMO, textoSueno };
export const SUENO_INICIAL = 7;
const PASO_SUENO = 0.5;


/** «3 días seguidos registrando» desde 2 días; '' si no. */
export const textoRachaCheckin = (n) => (Number(n) >= 2 ? `${n} días seguidos registrando` : '');

export default function TarjetaCheckin({ checkinHoy, onGuardar, pedirEdicion = 0, racha = null }) {
  const animo = Number.isInteger(checkinHoy?.animo) ? checkinHoy.animo : null;
  const sueno = typeof checkinHoy?.suenoHoras === 'number' ? checkinHoy.suenoHoras : null;
  const [abierta, setAbierta] = useState(false);
  // Un toque en los anillos sube el contador: se abre la edición (ajuste durante el render, sin efecto).
  const [pedidoVisto, setPedidoVisto] = useState(pedirEdicion);
  if (pedidoVisto !== pedirEdicion) {
    setPedidoVisto(pedirEdicion);
    if (pedirEdicion > 0) setAbierta(true);
  }
  const compacta = animo !== null && sueno !== null && !abierta;
  const textoRacha = textoRachaCheckin(racha?.actual);
  const textoComodines = textoRacha ? leidoComodines(racha?.comodines) : '';
  const lineaRacha = textoRacha ? (
    <Text style={styles.racha}>{textoComodines ? `${textoRacha}. ${textoComodines}` : `${textoRacha}.`}</Text>
  ) : null;

  const guardar = async (cambios) => {
    try {
      await onGuardar(cambios);
    } catch {
      anunciarError('No se pudo guardar. Vuelve a intentarlo.');
      mostrarAlerta('No se pudo guardar', 'Vuelve a intentarlo.');
    }
  };
  const pasoSueno = (delta) => {
    const siguiente = sueno === null ? SUENO_INICIAL : Math.min(SUENO_MAX, Math.max(SUENO_MIN, sueno + delta));
    guardar({ suenoHoras: siguiente });
  };

  if (compacta) {
    return (
      <Tarjeta>
        <View style={styles.filaCompacta}>
          <Text style={styles.resumen} numberOfLines={2}>
            {`Hoy: ${ETIQUETAS_ANIMO[animo - 1]} · ${textoSueno(sueno)} de sueño`}
          </Text>
          <Pulsable
            accessibilityRole="button"
            accessibilityLabel="Cambiar ánimo y sueño de hoy"
            onPress={() => setAbierta(true)}
            style={styles.enlace}
          >
            <Text style={styles.textoEnlace}>Cambiar</Text>
          </Pulsable>
        </View>
        {lineaRacha}
      </Tarjeta>
    );
  }

  return (
    <Tarjeta>
      <Text style={styles.titulo} accessibilityRole="header">
        ¿Cómo estás hoy?
      </Text>
      <View style={styles.animos} accessibilityRole="radiogroup" accessibilityLabel="Ánimo de hoy">
        {ETIQUETAS_ANIMO.map((etiqueta, i) => {
          const valor = i + 1;
          const elegido = animo === valor;
          return (
            <Pulsable
              key={etiqueta}
              accessibilityRole="radio"
              accessibilityLabel={`Ánimo: ${valor} de 5, ${etiqueta}`}
              aria-checked={elegido}
              haptico="ligero"
              onPress={() => guardar({ animo: valor })}
              contenedorStyle={styles.celdaAnimo}
              style={[styles.animo, elegido && styles.animoElegido]}
            >
              <Text style={[styles.numeroAnimo, elegido && styles.textoElegido]}>{String(valor)}</Text>
              <Text style={[styles.etiquetaAnimo, elegido && styles.textoElegido]} numberOfLines={1}>
                {etiqueta}
              </Text>
            </Pulsable>
          );
        })}
      </View>
      <View style={styles.filaSueno}>
        <Text style={styles.etiquetaSueno}>Dormiste</Text>
        <Text style={styles.valorSueno} accessibilityLiveRegion="polite">
          {sueno === null ? '—' : textoSueno(sueno)}
        </Text>
        <BotonPaso
          icono="minus"
          etiqueta="Dormir media hora menos"
          deshabilitado={sueno !== null && sueno <= SUENO_MIN}
          onPress={() => pasoSueno(-PASO_SUENO)}
        />
        <BotonPaso
          icono="plus"
          etiqueta="Dormir media hora más"
          deshabilitado={sueno !== null && sueno >= SUENO_MAX}
          onPress={() => pasoSueno(PASO_SUENO)}
        />
      </View>
      {abierta && animo !== null && sueno !== null ? (
        <Pulsable accessibilityRole="button" accessibilityLabel="Listo" onPress={() => setAbierta(false)} style={styles.enlace}>
          <Text style={styles.textoEnlace}>Listo</Text>
        </Pulsable>
      ) : null}
      {lineaRacha}
    </Tarjeta>
  );
}

const C = TOKENS.colors;
const T = TOKENS.typography;
const S = TOKENS.spacing;

const styles = StyleSheet.create({
  titulo: { ...T.headline, color: C.textPrimary, marginBottom: S.ms },
  animos: { flexDirection: 'row', gap: S.xs },
  celdaAnimo: { flex: 1 },
  animo: {
    minHeight: TOKENS.touchTarget.minSize + S.md,
    borderRadius: TOKENS.radii.md,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderDefault,
    backgroundColor: C.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: S.xs,
  },
  animoElegido: { backgroundColor: C.accentWhite, borderColor: C.accentWhite },
  numeroAnimo: { ...T.headline, color: C.textPrimary },
  etiquetaAnimo: { ...T.caption, color: C.textSecondary },
  textoElegido: { color: C.textInverse },
  filaSueno: { flexDirection: 'row', alignItems: 'center', gap: S.sm, marginTop: S.md },
  etiquetaSueno: { ...T.callout, color: C.textSecondary, flex: 1 },
  valorSueno: { ...T.headline, color: C.textPrimary, fontVariant: ['tabular-nums'], marginRight: S.xs },
  filaCompacta: { flexDirection: 'row', alignItems: 'center', gap: S.sm },
  resumen: { ...T.callout, color: C.textPrimary, flex: 1 },
  enlace: { minHeight: TOKENS.touchTarget.minSize, justifyContent: 'center', paddingHorizontal: S.sm, alignSelf: 'flex-end' },
  textoEnlace: { ...T.callout, color: C.textSecondary, fontWeight: '600' },
  racha: { ...T.caption, color: C.textMuted, marginTop: S.sm },
});
