/**
 * Anillos del día de Inicio (Spec 076, RF-1; Spec 090 suma Ánimo y Sueño). Cada anillo es un botón
 * que lleva a su área. Spec 104: bajo cada anillo, «valor / meta»; las columnas (3, 2 o 1) salen del
 * ancho real de la fila y de la escala efectiva del texto (Spec 103). Hasta el primer `onLayout`, 2.
 * Spec 156 (CA-2/CA-3): la primera vista del día los anillos se llenan en 600 ms; si el valor cambió desde la
 * última vez que se vio (memoria de la sesión), van del valor previo al nuevo en 300 ms; si no cambió, no animan.
 * Spec 160 (CA-2): `cifraApagada` pinta la cifra de texto («Anotar») en color apagado.
 */
import React, { useCallback, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { AnilloProgreso, Pulsable, Text } from '../base';
import ContadorAnimado from '../base/ContadorAnimado';
import { TOKENS } from '../../theme/tokens';
import { columnasAnillos } from '../../utils/anillosInicio';
import { useEscalaEfectiva } from '../../utils/escalaTexto';
import { claveDelDia, useUltimoValorVisto } from '../../utils/ultimoValorVisto';

const C = TOKENS.colors;
const COLUMNAS_INICIALES = 2;
const BASE_POR_COLUMNAS = { 1: '100%', 2: '50%', 3: '33.33%' };

// Spec 123: el anillo «Calorías» es el área Comida; el resto se llama igual que su área.
const areaDeAnillo = (clave) => (clave === 'calorias' ? 'comida' : clave);

export const DURACION_ANILLO_PRIMERA = 600;
export const DURACION_ANILLO_CAMBIO = 300;

/** Props de animación según la última vista: `desde` y `duracion` (sin `desde` en la primera vista del día). */
export const animacionSegunVista = ({ tipo, previo, valor }, duracionPrimera) => {
  if (tipo === 'cambio') return { desde: previo, duracion: DURACION_ANILLO_CAMBIO };
  if (tipo === 'igual') return { desde: valor, duracion: DURACION_ANILLO_CAMBIO };
  return duracionPrimera ? { duracion: duracionPrimera } : {};
};

function CeldaAnillo({ a, base }) {
  // Spec 156 (CA-2): sin datos cargados (`a.listo === false`) se pinta lo último visto hoy, sin comparar ni guardar.
  const listo = a.listo !== false;
  const vistaAnillo = useUltimoValorVisto(claveDelDia(`anillo-${a.clave}`), Number(a.valor) || 0, listo);
  const vistaCifra = useUltimoValorVisto(claveDelDia(`anillo-cifra-${a.clave}`), a.cifra, listo);
  const cifraMostrada = vistaCifra.valor;
  const anillo = animacionSegunVista(vistaAnillo, DURACION_ANILLO_PRIMERA);
  // La cifra conserva su conteo de la primera vista (Spec 075); en un cambio, del valor previo en 300 ms.
  const cifra =
    vistaCifra.tipo === 'cambio' && typeof vistaCifra.previo !== 'number' ? {} : animacionSegunVista(vistaCifra);
  return (
    <View testID={`anillo-celda-${a.clave}`} style={[styles.celda, base]}>
      <Pulsable
        accessibilityRole="button"
        accessibilityLabel={a.etiquetaAccesible}
        onPress={a.onPress}
        haptico="ligero"
        style={styles.pulsable}
      >
        <AnilloProgreso valor={vistaAnillo.valor} meta={a.meta} color={a.color} cumplida={a.cumplida} {...anillo}>
          <Feather name={a.icono} size={20} color={C.textSecondary} />
        </AnilloProgreso>
        <View style={styles.filaCifra}>
          {typeof cifraMostrada === 'number' ? (
            <ContadorAnimado valor={cifraMostrada} formato={a.formato} style={styles.cifra} {...cifra} />
          ) : (
            <Text style={[styles.cifra, a.cifraApagada && styles.cifraApagada]}>{cifraMostrada}</Text>
          )}
          {/* Spec 304 (CA-6): la meta no se encoge; si no cabe junto a la cifra, baja entera a su línea. */}
          {a.metaTexto ? (
            <Text style={styles.meta} numberOfLines={2}>
              {a.metaTexto}
            </Text>
          ) : null}
        </View>
        <Text style={styles.etiqueta}>{a.etiqueta}</Text>
      </Pulsable>
    </View>
  );
}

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
        <CeldaAnillo key={a.clave} a={a} base={base} />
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
  // Spec 160 (CA-2): «Anotar» en ánimo y sueño sin dato, en color apagado (texto, no cifra).
  cifraApagada: { color: C.textMuted },
  meta: {
    ...TOKENS.typography.caption,
    color: C.textSecondary,
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
    maxWidth: '100%',
    textAlign: 'center',
  },
  etiqueta: { ...TOKENS.typography.label, color: C.textMuted, textAlign: 'center' },
});
