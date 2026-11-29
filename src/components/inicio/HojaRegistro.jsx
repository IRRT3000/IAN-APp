/**
 * Hoja «Registrar» del botón «+» (Spec 078, RF-2): comida, entreno, peso, agua y estudio.
 * Comida, entreno, peso y estudio llevan a su pestaña (con el formulario abierto, salvo entreno);
 * el agua suma 250 ml aquí mismo. La pastilla de confirmación de App queda bajo el Modal, así que
 * la hoja muestra su propio «Sumaste 250 ml».
 */
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import ModalAccesible from '../ModalAccesible';
import Pulsable from '../base/Pulsable';
import Boton from '../base/Boton';
import { Text } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { formatearCantidadAgua } from '../../utils/formatoAgua';
import { useSumarVaso } from '../../utils/useSumarVaso';

export const OPCIONES_REGISTRO = [
  { tipo: 'comida', icono: 'pie-chart', titulo: 'Comida', ayuda: 'Foto o a mano', destino: 'Abrir Nutrición' },
  { tipo: 'entreno', icono: 'activity', titulo: 'Entreno', ayuda: 'Empieza o sigue tu sesión', destino: 'Abrir Entrenos' },
  { tipo: 'peso', icono: 'trending-down', titulo: 'Peso', ayuda: 'Anota tu peso de hoy', destino: 'Abrir Físico' },
  { tipo: 'estudio', icono: 'book-open', titulo: 'Estudio', ayuda: 'Registra una sesión', destino: 'Abrir Estudio' },
];

function FilaOpcion({ opcion, onPress }) {
  return (
    <Pulsable
      haptico="ligero"
      accessibilityRole="button"
      accessibilityLabel={`${opcion.titulo}: ${opcion.ayuda.toLowerCase()}. ${opcion.destino}`}
      onPress={onPress}
      style={styles.fila}
    >
      <View style={styles.icono}>
        <Feather name={opcion.icono} size={18} color={TOKENS.colors.textPrimary} />
      </View>
      <View style={styles.textos}>
        <Text style={styles.titulo}>{opcion.titulo}</Text>
        <Text style={styles.ayuda}>{opcion.ayuda}</Text>
      </View>
      <Feather name="chevron-right" size={18} color={TOKENS.colors.textMuted} />
    </Pulsable>
  );
}

export default function HojaRegistro({ visible, onCerrar, onElegir, fechaHoy, aguaMl = 0, metaAgua = null, onAguaSumada }) {
  const insets = useSafeInsets();
  const { height } = useWindowDimensions();
  const { sumarVaso, guardando } = useSumarVaso(fechaHoy, onAguaSumada);
  const [sumado, setSumado] = useState(false);

  const textoAgua = metaAgua
    ? `${formatearCantidadAgua(aguaMl)} de ${formatearCantidadAgua(metaAgua)}`
    : formatearCantidadAgua(aguaMl);

  const alSumar = async () => {
    const ok = await sumarVaso();
    setSumado(ok);
  };

  const cerrar = () => {
    setSumado(false);
    onCerrar?.();
  };

  const [comida, entreno, peso, estudio] = OPCIONES_REGISTRO;
  const elegir = (tipo) => () => {
    setSumado(false);
    onElegir?.(tipo);
  };

  return (
    <ModalAccesible visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={cerrar}>
      <View style={styles.raiz}>
        <Pressable style={styles.fondo} accessibilityRole="button" accessibilityLabel="Cerrar hoja" onPress={cerrar} />
        <View style={[styles.hoja, { paddingBottom: insets.bottom + TOKENS.spacing.md, maxHeight: Math.round(height * 0.85) }]}>
          <View style={styles.cabecera}>
            <Text style={styles.tituloHoja} accessibilityRole="header" aria-level={2}>
              Registrar
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Cerrar" onPress={cerrar} style={styles.botonCerrar}>
              <Feather name="x" size={20} color={TOKENS.colors.textSecondary} />
            </Pressable>
          </View>
          <ScrollView showsVerticalScrollIndicator={false}>
            <FilaOpcion opcion={comida} onPress={elegir('comida')} />
            <FilaOpcion opcion={entreno} onPress={elegir('entreno')} />
            <FilaOpcion opcion={peso} onPress={elegir('peso')} />

            <View style={[styles.fila, styles.filaAgua]} testID="fila-agua">
              <View style={styles.filaAguaTexto}>
                <View style={styles.icono}>
                  <Feather name="droplet" size={18} color={TOKENS.colors.dato.agua} />
                </View>
                <View style={styles.textos}>
                  <Text style={styles.titulo}>Agua</Text>
                  <Text style={styles.ayuda} accessibilityLabel={`Agua de hoy: ${textoAgua}`}>
                    {textoAgua}
                  </Text>
                </View>
              </View>
              <Boton
                variante="secundario"
                tamano="mediano"
                icono="plus"
                texto="250 ml"
                etiqueta="250 ml: sumar un vaso de agua"
                deshabilitado={guardando}
                onPress={alSumar}
              />
            </View>
            {sumado ? (
              <Text style={styles.sumado} accessibilityLiveRegion="polite">
                Sumaste 250 ml
              </Text>
            ) : null}

            <FilaOpcion opcion={estudio} onPress={elegir('estudio')} />
          </ScrollView>
        </View>
      </View>
    </ModalAccesible>
  );
}

const styles = StyleSheet.create({
  // El oscurecido va en la raíz: un Pressable absoluto con fondo no se pintaba en Android.
  raiz: { flex: 1, justifyContent: 'flex-end', backgroundColor: TOKENS.colors.scrim },
  fondo: { flex: 1 },
  hoja: {
    backgroundColor: TOKENS.colors.surface,
    borderTopLeftRadius: TOKENS.radii.lg,
    borderTopRightRadius: TOKENS.radii.lg,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    paddingHorizontal: TOKENS.spacing.md,
    paddingTop: TOKENS.spacing.sm,
  },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: TOKENS.spacing.sm },
  tituloHoja: { ...TOKENS.typography.headline, color: TOKENS.colors.textPrimary },
  botonCerrar: {
    width: TOKENS.touchTarget.minSize,
    height: TOKENS.touchTarget.minSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingVertical: TOKENS.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: TOKENS.colors.borderDefault,
    gap: TOKENS.spacing.ms,
  },
  // Al 130 % la fila del agua pasa a dos líneas: texto arriba y botón abajo.
  filaAgua: { flexWrap: 'wrap', justifyContent: 'space-between' },
  filaAguaTexto: { flexDirection: 'row', alignItems: 'center', gap: TOKENS.spacing.ms, flexGrow: 1, flexShrink: 1 },
  icono: {
    width: 36,
    height: 36,
    borderRadius: TOKENS.radii.sm,
    backgroundColor: TOKENS.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textos: { flex: 1 },
  titulo: { ...TOKENS.typography.callout, fontWeight: '600', color: TOKENS.colors.textPrimary },
  ayuda: { ...TOKENS.typography.caption, color: TOKENS.colors.textSecondary },
  sumado: {
    ...TOKENS.typography.caption,
    color: TOKENS.colors.textSecondary,
    paddingVertical: TOKENS.spacing.xs,
  },
});
