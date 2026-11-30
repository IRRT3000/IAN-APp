/**
 * Anillos del día de Inicio (Spec 076, RF-1; Spec 090 suma Ánimo y Sueño). Cada anillo es un botón
 * que lleva a su área. Spec 104: bajo cada anillo, «valor / meta»; las columnas (3, 2 o 1) salen del
 * ancho real de la fila y de la escala efectiva del texto (Spec 103). Hasta el primer `onLayout`, 2.
 */
import React, { useCallback, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AnilloProgreso, Pulsable, Text } from '../base';
import ContadorAnimado from '../base/ContadorAnimado';
import { TOKENS } from '../../theme/tokens';
import { columnasAnillos } from '../../utils/anillosInicio';
import { useEscalaEfectiva } from '../../utils/escalaTexto';

const C = TOKENS.colors;
const COLUMNAS_INICIALES = 2;
const BASE_POR_COLUMNAS = { 1: '100%', 2: '50%', 3: '33.33%' };

// Spec 123: el anillo «Calorías» es el área Comida; el resto se llama igual que su área.
const areaDeAnillo = (clave) => (clave === 'calorias' ? 'comida' : clave);

export default function AnillosDelDia({ anillos: todos, areas }) {
  // Spec 123 (RF-2): solo los anillos de las áreas marcadas (sin `areas`, todos), en el orden de siempre.
  const anillos = Array.isArray(areas) ? todos.filter((a) => areas.includes(areaDeAnillo(a.clave))) : todos;
  const escala = useEscalaEfectiva();
  const [ancho, setAncho] = useState(0);
  const anchoRef = useRef(0);
  const alMedir = useCallback((e) => {
    const w = e?.nativeEvent?.layout?.width;
    if (typeof w !== 'number' || !Number.isFinite(w) || w === anchoRef.current) return;
    anchoRef.current = w;
    setAncho(w);
  }, []);
  const columnasQueCaben = ancho > 0 ? columnasAnillos({ ancho, escala }) : COLUMNAS_INICIALES;
  // Spec 123: con menos anillos, nunca más columnas que anillos; con 4, una cuadrícula de 2 × 2 (no 3 + 1).
  const columnas = Math.max(1, Math.min(columnasQueCaben, anillos.length === 4 ? 2 : anillos.length));
  const base = { flexBasis: BASE_POR_COLUMNAS[columnas] };

  return (
    <View style={styles.fila} testID="anillos-fila" onLayout={alMedir}>
      {anillos.map((a) => (
        <View key={a.clave} testID={`anillo-celda-${a.clave}`} style={[styles.celda, base]}>
          <Pulsable
            accessibilityRole="button"
            accessibilityLabel={a.etiquetaAccesible}
            onPress={a.onPress}
            haptico="ligero"
            style={styles.pulsable}
          >
            <AnilloProgreso valor={a.valor} meta={a.meta} color={a.color} cumplida={a.cumplida}>
              <Feather name={a.icono} size={20} color={C.textSecondary} />
            </AnilloProgreso>
            <View style={styles.filaCifra}>
              {typeof a.cifra === 'number' ? (
                <ContadorAnimado valor={a.cifra} formato={a.formato} style={styles.cifra} />
              ) : (
                <Text style={styles.cifra}>{a.cifra}</Text>
              )}
              {a.metaTexto ? <Text style={styles.meta}>{a.metaTexto}</Text> : null}
            </View>
            <Text style={styles.etiqueta}>{a.etiqueta}</Text>
          </Pulsable>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', flexWrap: 'wrap', rowGap: TOKENS.spacing.md },
  celda: { flexGrow: 1, minWidth: 0 },
  pulsable: { alignItems: 'center', gap: TOKENS.spacing.xs, minHeight: TOKENS.touchTarget.minSize, paddingVertical: TOKENS.spacing.xs },
  filaCifra: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'baseline',
    columnGap: TOKENS.spacing.xs, // separa valor y meta solo si van en la misma línea
    marginTop: TOKENS.spacing.xs,
  },
  cifra: { ...TOKENS.typography.headline, color: C.textPrimary, fontVariant: ['tabular-nums'] },
  meta: { ...TOKENS.typography.caption, color: C.textSecondary, fontVariant: ['tabular-nums'] },
  etiqueta: { ...TOKENS.typography.label, color: C.textMuted, textAlign: 'center' },
});
