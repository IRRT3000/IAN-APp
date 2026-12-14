/**
 * Anillos del día de Inicio (Spec 076, RF-1; Spec 090 suma Ánimo y Sueño). Cada anillo es un botón
 * que lleva a su área. Spec 104: bajo cada anillo, «valor / meta»; las columnas (3, 2 o 1) salen del
 * ancho real de la fila y de la escala efectiva del texto (Spec 103). Hasta el primer `onLayout`, 2.
 * Spec 156 (CA-2/CA-3): la primera vista del día los anillos se llenan en 600 ms; si el valor cambió desde la
 * última vez que se vio (memoria de la sesión), van del valor previo al nuevo en 300 ms; si no cambió, no animan.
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

const A = TOKENS.maqueta.anillos;
const COLUMNAS_INICIALES = 2;
const BASE_POR_COLUMNAS = { 1: '100%', 2: '50%', 3: '33.33%' };
const AREAS_MAQUETA = { entreno: 'entrenos', calorias: 'nutricion', animo: 'animo', estudio: 'estudio', sueno: 'sueno', agua: 'agua' };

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
  const paleta = TOKENS.colors.maqueta;
  const area = AREAS_MAQUETA[a.clave];
  const colores = paleta.areas[area];
  const cumplida = a.cumplida ?? (a.meta > 0 && vistaAnillo.valor >= a.meta);
  const anillo = animacionSegunVista(vistaAnillo, DURACION_ANILLO_PRIMERA);
  // La cifra conserva su conteo de la primera vista (Spec 075); en un cambio, del valor previo en 300 ms.
  const cifra =
    vistaCifra.tipo === 'cambio' && typeof vistaCifra.previo !== 'number' ? {} : animacionSegunVista(vistaCifra);
  return (
    <View testID={`anillo-celda-${a.clave}`} style={[styles.celda, base]}>
      <Pulsable
        accessibilityRole="button"
        accessibilityLabel={a.etiquetaAccesible}
        accessibilityHint={cumplida ? 'Meta cumplida' : undefined}
        onPress={a.onPress}
        haptico="ligero"
        style={styles.pulsable}
      >
        <AnilloProgreso valor={vistaAnillo.valor} meta={a.meta} areaMaqueta={area} cumplida={cumplida} {...anillo}>
          <Feather name={a.icono} size={A.icono} color={cumplida ? colores.acento : colores.iconoAnillo} />
        </AnilloProgreso>
        {/* Spec 311 (CA-1): cifra y meta en un solo Text; la meta no se recorta en Android y, si no cabe, baja entera. */}
        <Text style={[styles.lineaCifra, { color: paleta.tinta }]}>
          {typeof cifraMostrada === 'number' ? (
            <ContadorAnimado valor={cifraMostrada} formato={a.formato} style={styles.cifra} {...cifra} />
          ) : (
            <Text style={[styles.cifra, { color: paleta.tinta }]}>{cifraMostrada}</Text>
          )}
          {a.metaTexto ? <Text style={[styles.meta, { color: paleta.tintaSecundaria }]}>{' '}{a.metaTexto}</Text> : null}
        </Text>
        <Text style={[styles.etiqueta, { color: paleta.tintaSecundaria }]}>{a.etiqueta}</Text>
      </Pulsable>
    </View>
  );
}

export default function AnillosDelDia({ anillos: todos, areas }) {
  // Spec 123 (RF-2): solo los anillos de las áreas marcadas (sin `areas`, todos).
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
    <View style={[styles.tarjeta, { backgroundColor: TOKENS.colors.maqueta.tarjeta }]}>
      <View style={styles.fila} testID="anillos-fila" onLayout={alMedir}>
        {anillos.map((a) => (
          <CeldaAnillo key={a.clave} a={a} base={base} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    borderRadius: TOKENS.maqueta.tarjeta.radio,
    paddingVertical: A.rellenoVertical,
    paddingHorizontal: A.rellenoHorizontal,
  },
  fila: { flexDirection: 'row', flexWrap: 'wrap', rowGap: A.separacionFilas },
  celda: { flexGrow: 1, minWidth: 0 },
  pulsable: { alignItems: 'center', minHeight: TOKENS.touchTarget.minSize },
  lineaCifra: { marginTop: A.margenInferior, textAlign: 'center', fontSize: TOKENS.fontSize.base },
  cifra: { fontSize: TOKENS.fontSize.base, fontWeight: '600', fontVariant: ['tabular-nums'] },
  meta: {
    fontSize: TOKENS.fontSize.sm,
    fontVariant: ['tabular-nums'],
    flexShrink: 0,
    maxWidth: '100%',
    textAlign: 'center',
  },
  etiqueta: { fontSize: TOKENS.fontSize.sm, fontWeight: '600', textAlign: 'center', marginTop: A.margenEtiqueta },
});
