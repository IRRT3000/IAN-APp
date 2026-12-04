/**
 * «¿Cómo estás hoy?»: ánimo (1–5) y horas de sueño en 2 toques (Spec 088, RF-2). Guarda al momento.
 * Spec 090: `pedirEdicion` (contador) la abre desde los anillos de Inicio.
 * Spec 294 (CA-4): sin caja; el ánimo 1–5 son opciones de texto y la elegida lleva raya salvia.
 * Spec 302 (CA-4): el ánimo 1–5 son chips tenues; el elegido, chip `accentWhite` con texto `textInverse`.
 */
import React, { useCallback, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BotonPaso, Pulsable, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { anunciarError } from '../../utils/accesibilidad';
import { mostrarAlerta } from '../../utils/alertUtils';
import { ETIQUETAS_ANIMO, textoSueno } from '../../utils/textosCheckin';
import { SUENO_MAX, SUENO_MIN } from '../../services/checkin';
import { disposicionAnimo, useEscalaEfectiva } from '../../utils/escalaTexto';

export { ETIQUETAS_ANIMO, textoSueno };
export const SUENO_INICIAL = 7;
const PASO_SUENO = 0.5;

export default function TarjetaCheckin({
  checkinHoy,
  fechaHoy,
  onGuardar,
  pedirEdicion = 0,
  idTitulo,
  abrirAlMontar = false,
  areas = null,
}) {
  const animo = Number.isInteger(checkinHoy?.animo) ? checkinHoy.animo : null;
  const sueno = typeof checkinHoy?.suenoHoras === 'number' ? checkinHoy.suenoHoras : null;
  // Spec 158: si se monta porque se pidió desde los anillos (tarjeta del día), ya sale en edición.
  const [abierta, setAbierta] = useState(Boolean(abrirAlMontar));
  // Un toque en los anillos sube el contador: se abre la edición (ajuste durante el render, sin efecto).
  const [pedidoVisto, setPedidoVisto] = useState(pedirEdicion);
  if (pedidoVisto !== pedirEdicion) {
    setPedidoVisto(pedirEdicion);
    if (pedirEdicion > 0) setAbierta(true);
  }
  // Spec 136 (I1): al cambiar de día con la tarjeta abierta, vuelve a plegarse (ajuste durante el render).
  const [fechaVista, setFechaVista] = useState(fechaHoy);
  // Spec 198 (CA-3): las horas que se guardaron desde esta tarjeta (para el «Guardado» junto al valor).
  const [suenoGuardado, setSuenoGuardado] = useState(null);
  if (fechaVista !== fechaHoy) {
    setFechaVista(fechaHoy);
    setAbierta(false);
    setSuenoGuardado(null);
  }
  const compacta = animo !== null && sueno !== null && !abierta;
  // Spec 105g: fila o columna según el ancho medido y la escala efectiva del texto (sin cortar «Muy mal»).
  const escala = useEscalaEfectiva();
  const [anchoAnimos, setAnchoAnimos] = useState(0);
  const anchoRef = useRef(0);
  const medirAnimos = useCallback((e) => {
    const ancho = Math.round(e?.nativeEvent?.layout?.width ?? 0);
    if (ancho > 0 && ancho !== anchoRef.current) {
      anchoRef.current = ancho;
      setAnchoAnimos(ancho);
    }
  }, []);
  const enColumna = disposicionAnimo({ ancho: anchoAnimos, escala }) === 'columna';

  const guardar = async (cambios) => {
    try {
      await onGuardar(cambios);
      if ('suenoHoras' in cambios) setSuenoGuardado(cambios.suenoHoras);
    } catch {
      anunciarError('No se pudo guardar. Vuelve a intentarlo.');
      mostrarAlerta('No se pudo guardar', 'Vuelve a intentarlo.');
    }
  };
  // Spec 136 (I1): tocar el ánimo o los ± del sueño deja la tarjeta abierta; se pliega con «Listo».
  const pasoSueno = (delta) => {
    setAbierta(true);
    const siguiente = sueno === null ? SUENO_INICIAL : Math.min(SUENO_MAX, Math.max(SUENO_MIN, sueno + delta));
    guardar({ suenoHoras: siguiente });
  };

  // Spec 198 (CA-2): si ya está uno de los dos, se dice qué falta (solo si su área está activa).
  // Spec 220: el sueño que falta se dice en su fila («Sin anotar», Spec 305), no en el título sobre los botones de ánimo.
  const cuenta = (area) => !Array.isArray(areas) || areas.includes(area);
  const faltaSueno = animo !== null && sueno === null && cuenta('sueno');
  const titulo = sueno !== null && animo === null && cuenta('animo') ? 'Falta tu ánimo de hoy' : '¿Cómo estás hoy?';

  if (compacta) {
    return (
      <View>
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
      </View>
    );
  }

  return (
    <View>
      <Text style={styles.titulo} accessibilityRole="header" aria-level={2} nativeID={idTitulo}>
        {titulo}
      </Text>
      <View
        testID="animos"
        onLayout={medirAnimos}
        style={[styles.animos, enColumna && styles.animosColumna]}
        accessibilityRole="radiogroup"
        accessibilityLabel="Ánimo de hoy"
      >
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
              onPress={() => {
                setAbierta(true);
                guardar({ animo: valor });
              }}
              contenedorStyle={enColumna ? null : styles.celdaAnimo}
              style={[styles.animo, enColumna && styles.animoColumna, elegido && styles.animoElegido]}
            >
              <Text style={[styles.numeroAnimo, elegido && styles.textoElegido]}>{String(valor)}</Text>
              <Text style={[styles.etiquetaAnimo, !enColumna && styles.etiquetaAnimoFila, elegido && styles.textoElegido]}>
                {etiqueta}
              </Text>
            </Pulsable>
          );
        })}
      </View>
      <View style={styles.filaSueno}>
        <Text style={styles.etiquetaSueno}>Dormiste</Text>
        <Text style={faltaSueno ? styles.valorFalta : styles.valorSueno} accessibilityLiveRegion="polite">
          {faltaSueno ? 'Sin anotar' : sueno === null ? '—' : textoSueno(sueno)}
        </Text>
        {sueno !== null && suenoGuardado === sueno ? <Text style={styles.guardado}>Guardado</Text> : null}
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
        <Pulsable accessibilityRole="button" accessibilityLabel="Listo" onPress={() => setAbierta(false)} style={styles.listo}>
          <Text style={styles.textoEnlace}>Listo</Text>
        </Pulsable>
      ) : null}
    </View>
  );
}

const C = TOKENS.colors;
const T = TOKENS.typography;
const S = TOKENS.spacing;

const styles = StyleSheet.create({
  titulo: { ...T.headline, color: C.textPrimary, marginBottom: S.ms },
  animos: { flexDirection: 'row', gap: S.xs },
  animosColumna: { flexDirection: 'column' },
  celdaAnimo: { flex: 1 },
  // Spec 302 (CA-4): chip tenue, sin raya inferior.
  animo: {
    minHeight: TOKENS.touchTarget.minSize + S.md,
    backgroundColor: C.surfaceInteractive,
    borderRadius: TOKENS.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: S.xs,
  },
  // Spec 105g: en columna, número y nombre en la misma fila, a todo lo ancho.
  animoColumna: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: S.sm,
    minHeight: TOKENS.touchTarget.minSize,
    paddingHorizontal: S.ms,
  },
  animoElegido: { backgroundColor: C.accentWhite },
  numeroAnimo: { ...T.headline, color: C.textPrimary },
  etiquetaAnimo: { ...T.caption, color: C.textSecondary },
  etiquetaAnimoFila: { textAlign: 'center' },
  textoElegido: { color: C.textInverse },
  filaSueno: { flexDirection: 'row', alignItems: 'center', gap: S.sm, marginTop: S.md },
  etiquetaSueno: { ...T.callout, color: C.textSecondary, flex: 1 },
  valorSueno: { ...T.headline, color: C.textPrimary, fontVariant: ['tabular-nums'], marginRight: S.xs },
  // Spec 220
  valorFalta: { ...T.callout, color: C.textSecondary, marginRight: S.xs },
  guardado: { ...T.caption, color: C.textSecondary },
  filaCompacta: { flexDirection: 'row', alignItems: 'center', gap: S.sm },
  resumen: { ...T.callout, color: C.textPrimary, flex: 1 },
  enlace: { minHeight: TOKENS.touchTarget.minSize, justifyContent: 'center', paddingHorizontal: S.sm, alignSelf: 'flex-end' },
  textoEnlace: { ...T.callout, color: C.textSecondary, fontWeight: '600' },
  // Spec 312 (CA-4): «Listo» centrado bajo los dos botones de sueño, alineado con ellos.
  listo: {
    minHeight: TOKENS.touchTarget.minSize,
    width: TOKENS.touchTarget.minSize * 2 + S.sm,
    alignSelf: 'flex-end',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: S.xs,
  },
});
