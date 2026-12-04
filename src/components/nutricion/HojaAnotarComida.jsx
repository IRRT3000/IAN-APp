/**
 * Hoja «Anotar comida» de Nutrición (Spec 293, CA-7), con el patrón de `inicio/HojaRegistro`: Foto de la comida y
 * Galería (IA) y Manual, con los mismos nombres y estados sin clave que tenían en la pantalla. Sin clave, el aviso
 * con «Ir a Configuración». En un día pasado, o mientras no se sabe si hay clave, solo Manual (`manual` trae su
 * texto y su nombre). Cada opción cierra la hoja antes de abrir la cámara, la galería o el registro a mano.
 */
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';
import ModalAccesible from '../ModalAccesible';
import Boton from '../base/Boton';
import BotonIA, { NotaPrivacidadIA } from '../base/BotonIA';
import FilaLista from '../base/FilaLista';
import { Text } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';

export default function HojaAnotarComida({
  visible,
  onCerrar,
  // true: Foto, Galería y Manual; false: solo Manual.
  conFoto,
  // Booleano: hay clave de IA o no (con `conFoto`).
  tieneClave,
  foto,
  galeria,
  manual,
  onIrAConfiguracion,
}) {
  const insets = useSafeInsets();
  const { height } = useWindowDimensions();
  const sinClave = conFoto && tieneClave === false;
  return (
    <ModalAccesible visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onCerrar}>
      <View style={styles.raiz}>
        <Pressable style={styles.fondo} accessibilityRole="button" accessibilityLabel="Cerrar hoja" onPress={onCerrar} />
        <View style={[styles.hoja, { paddingBottom: insets.bottom + TOKENS.spacing.md, maxHeight: Math.round(height * 0.85) }]}>
          <View style={styles.cabecera}>
            <Text style={styles.tituloHoja} accessibilityRole="header" aria-level={2}>
              Anotar comida
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Cerrar" onPress={onCerrar} style={styles.botonCerrar}>
              <Feather name="x" size={20} color={TOKENS.colors.textSecondary} />
            </Pressable>
          </View>
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Spec 306 (CA-1): sin clave, Manual va primero, con el alto y el icono de las filas de IA. */}
            {sinClave ? (
              <FilaLista
                icono={manual.icono}
                titulo={manual.texto}
                etiqueta={manual.etiqueta}
                onPress={manual.onPress}
                holgada
              />
            ) : null}
            {conFoto
              ? [
                  { ...foto, icono: 'camera' },
                  { ...galeria, icono: 'image' },
                ].map((b) => (
                  // Spec 115: sin clave, la marca del botón de IA apagado y su aviso con «Registrar a mano» (Spec 102).
                  // Spec 312 (CA-3): cada fila con su icono; el destello de IA va aparte.
                  <BotonIA
                    key={b.etiqueta}
                    forma="fila"
                    icono={b.icono}
                    texto={b.texto}
                    etiquetaAccesible={b.etiqueta}
                    disponible={tieneClave}
                    onPress={b.onPress}
                    onPressSinClave={b.onPress}
                    style={styles.linea}
                  />
                ))
              : null}
            {sinClave ? null : (
              <FilaLista
                icono={manual.icono}
                titulo={manual.texto}
                etiqueta={manual.etiqueta}
                onPress={manual.onPress}
              />
            )}
            {/* Spec 315 (CA-4): la nota de la IA va tras Manual, que no usa IA. */}
            <NotaPrivacidadIA apartado="nutricion" activa={visible && conFoto && tieneClave === true} />
            {sinClave ? (
              <View style={styles.bloqueAvisoClave}>
                <Text style={styles.avisoClave}>Para analizar fotos con IA, actívala gratis en Configuración.</Text>
                <Boton
                  variante="fantasma"
                  tamano="mediano"
                  texto="Ir a Configuración"
                  etiqueta="Ir a Configuración para activar el análisis con IA"
                  onPress={onIrAConfiguracion}
                  style={styles.botonAvisoClave}
                />
              </View>
            ) : null}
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
    borderWidth: TOKENS.borders.width,
    borderColor: TOKENS.colors.borderDefault,
    paddingHorizontal: TOKENS.spacing.md,
    paddingTop: TOKENS.spacing.sm,
  },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: TOKENS.spacing.sm },
  tituloHoja: { ...TOKENS.typography.tituloHoja, color: TOKENS.colors.textPrimary },
  botonCerrar: {
    width: TOKENS.touchTarget.minSize,
    height: TOKENS.touchTarget.minSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linea: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: TOKENS.colors.borderDefault },
  bloqueAvisoClave: { marginTop: TOKENS.spacing.sm },
  avisoClave: { ...TOKENS.typography.callout, color: TOKENS.colors.textSecondary },
  // Botón de texto alineado con el aviso: el padding horizontal del botón queda fuera del margen.
  botonAvisoClave: { alignSelf: 'flex-start', marginLeft: -TOKENS.spacing.md },
});
