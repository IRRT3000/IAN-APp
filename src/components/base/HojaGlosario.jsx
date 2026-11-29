/**
 * Hoja «¿Qué significa?» (Spec 114, RF-6): términos de la app en lenguaje llano (`constants/glosario`).
 * Va sobre `ModalAccesible` SIN `cerrarConEscape`: siempre se abre encima de otro modal, y el escuchador de
 * Escape de RNW (keyup) cierra solo el de arriba. Con el keydown propio, y «Quitar animaciones», el mismo
 * Escape cerraba también el modal de debajo. El foco va al título y Atrás la cierra. Cada término es un encabezado de nivel 2 seguido de su explicación.
 * `enfoque` (la `clave` de un término, p. ej. 'mapa') solo desplaza la lista hasta él; el foco sigue en el título.
 * Quien la abre tiene su propio estado y su propia instancia (con dos modales apilados, Escape cierra la de arriba).
 */
import React, { useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import ModalAccesible from '../ModalAccesible';
import Pulsable from './Pulsable';
import Boton from './Boton';
import { Text } from './Texto';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { GLOSARIO } from '../../constants/glosario';

export const TITULO_GLOSARIO = '¿Qué significa?';

export default function HojaGlosario({ visible, onCerrar, enfoque = null }) {
  const insets = useSafeInsets();
  const scrollRef = useRef(null);
  const posicionesRef = useRef({});

  const desplazarAlEnfoque = () => {
    if (!enfoque) return;
    const y = posicionesRef.current[enfoque];
    if (typeof y === 'number') scrollRef.current?.scrollTo?.({ y: Math.max(0, y - TOKENS.spacing.sm), animated: false });
  };

  return (
    <ModalAccesible
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCerrar}
    >
      <View style={[styles.fondo, { paddingTop: insets.top + TOKENS.spacing.md, paddingBottom: insets.bottom + TOKENS.spacing.md }]}>
        <View style={styles.tarjeta} testID="hoja-glosario">
          <View style={styles.cabecera}>
            <Text style={styles.titulo} accessibilityRole="header" aria-level={2}>
              {TITULO_GLOSARIO}
            </Text>
            <Pulsable
              accessibilityRole="button"
              accessibilityLabel="Cerrar «¿Qué significa?»"
              onPress={onCerrar}
              style={styles.botonCerrar}
            >
              <Feather name="x" size={20} color={TOKENS.colors.textSecondary} />
            </Pulsable>
          </View>
          <ScrollView
            ref={scrollRef}
            style={styles.scroll}
            contentContainerStyle={styles.contenido}
            showsVerticalScrollIndicator={false}
          >
            {GLOSARIO.map((t, i) => (
              <View
                key={t.clave}
                testID={`glosario-${t.clave}`}
                style={[styles.termino, i === GLOSARIO.length - 1 && styles.terminoUltimo]}
                onLayout={(e) => {
                  posicionesRef.current[t.clave] = e.nativeEvent.layout.y;
                  if (t.clave === enfoque) desplazarAlEnfoque();
                }}
              >
                <Text style={styles.nombre} accessibilityRole="header" aria-level={2}>
                  {t.termino}
                </Text>
                <Text style={styles.explicacion}>{t.explicacion}</Text>
              </View>
            ))}
          </ScrollView>
          <Boton variante="secundario" texto="Entendido" anchoCompleto onPress={onCerrar} style={styles.boton} />
        </View>
      </View>
    </ModalAccesible>
  );
}

/** Botón «¿Qué significa?» que abre la hoja (lo ponen la leyenda del mapa, Progreso y Configuración). */
export function BotonGlosario({ onPress, style, etiqueta = TITULO_GLOSARIO }) {
  return (
    <Boton
      variante="fantasma"
      tamano="mediano"
      icono="help-circle"
      texto={TITULO_GLOSARIO}
      etiqueta={etiqueta}
      onPress={onPress}
      style={style}
    />
  );
}

const C = TOKENS.colors;
const T = TOKENS.typography;

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: C.scrim, justifyContent: 'center', paddingHorizontal: TOKENS.spacing.md },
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
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: TOKENS.spacing.sm },
  titulo: { ...T.title2, color: C.textPrimary, flexShrink: 1 },
  botonCerrar: {
    width: TOKENS.touchTarget.minSize,
    height: TOKENS.touchTarget.minSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { flexShrink: 1 },
  contenido: { paddingBottom: TOKENS.spacing.xs },
  termino: {
    paddingVertical: TOKENS.spacing.sm,
    borderBottomWidth: TOKENS.borders.width,
    borderBottomColor: C.borderSubtle,
  },
  terminoUltimo: { borderBottomWidth: 0 },
  nombre: { ...T.headline, color: C.textPrimary },
  explicacion: { ...T.body, color: C.textSecondary, marginTop: TOKENS.spacing.xs },
  boton: { marginTop: TOKENS.spacing.sm },
});
