/**
 * Hoja «Cómo se hace» (Spec 125, RF-4): la imagen del ejercicio (si existe, con «Imagen: <nombre>» como texto
 * alternativo) o su icono, de 3 a 4 pasos escritos en una lista numerada y una nota de seguridad.
 * Va sobre `ModalAccesible` SIN `cerrarConEscape`: siempre se abre encima de otro modal (la sesión en vivo o
 * «Rutinas») y el Escape de RNW ya cierra solo el de arriba (INC-039/043). El foco va al título y Atrás la cierra.
 */
import React from 'react';
import { Image, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import ModalAccesible from '../ModalAccesible';
import { Text } from '../base/Texto';
import Boton from '../base/Boton';
import MiniaturaEjercicio from '../MiniaturaEjercicio';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { obtenerImagenEjercicio } from '../../constants/imagenesEjercicios';
import { AVISO_COMO_SE_HACE, pasosDeEjercicio } from '../../constants/pasosEjercicio';

const C = TOKENS.colors;
const T = TOKENS.typography;
const ES_WEB = Platform.OS === 'web';
const TAMANO_IMAGEN = 160;

export default function HojaComoSeHace({ visible, ejercicio, onCerrar }) {
  const insets = useSafeInsets();
  const nombre = String(ejercicio?.nombre ?? '').trim();
  const datos = pasosDeEjercicio({ id: ejercicio?.id, nombre });
  const imagen = obtenerImagenEjercicio({ id: ejercicio?.id, nombre });

  return (
    <ModalAccesible visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onCerrar}>
      <View
        style={[
          styles.fondo,
          { paddingTop: insets.top + TOKENS.spacing.md, paddingBottom: insets.bottom + TOKENS.spacing.md },
        ]}
      >
        <View style={styles.tarjeta} testID="hoja-como-se-hace">
          <Text style={styles.titulo} accessibilityRole="header" aria-level={2}>
            {`Cómo se hace: ${nombre}`}
          </Text>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.contenido} showsVerticalScrollIndicator={false}>
            <View style={styles.marcoImagen}>
              {imagen != null ? (
                <Image
                  source={imagen}
                  resizeMode="cover"
                  fadeDuration={0}
                  accessible
                  accessibilityLabel={`Imagen: ${nombre}`}
                  role="img"
                  style={styles.imagen}
                  testID="imagen-como-se-hace"
                />
              ) : (
                <MiniaturaEjercicio
                  nombre={nombre}
                  grupoMuscular={ejercicio?.grupoMuscular}
                  implemento={ejercicio?.implemento}
                  tamano={TAMANO_IMAGEN / 2}
                />
              )}
            </View>
            {datos ? (
              <>
                <View role={ES_WEB ? 'list' : undefined} style={styles.lista}>
                  {datos.pasos.map((paso, i) => (
                    <View key={`paso-${i}`} role={ES_WEB ? 'listitem' : undefined} style={styles.paso}>
                      <Text style={styles.numero}>{`${i + 1}.`}</Text>
                      <Text style={styles.textoPaso}>{paso}</Text>
                    </View>
                  ))}
                </View>
                <View style={styles.seguridad}>
                  <Feather name="alert-circle" size={16} color={C.textSecondary} style={styles.iconoSeguridad} />
                  <Text style={styles.textoSeguridad}>{datos.seguridad}</Text>
                </View>
              </>
            ) : null}
            <Text style={styles.aviso}>{AVISO_COMO_SE_HACE}</Text>
          </ScrollView>
          <Boton variante="secundario" texto="Listo" anchoCompleto onPress={onCerrar} style={styles.botonListo} />
        </View>
      </View>
    </ModalAccesible>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: C.scrim, justifyContent: 'flex-end', paddingHorizontal: TOKENS.spacing.md },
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
  titulo: { ...T.tituloHoja, color: C.textPrimary, marginBottom: TOKENS.spacing.sm },
  scroll: { flexShrink: 1 },
  contenido: { paddingBottom: TOKENS.spacing.xs },
  marcoImagen: { alignItems: 'center', marginBottom: TOKENS.spacing.md },
  imagen: { width: TAMANO_IMAGEN, height: TAMANO_IMAGEN, borderRadius: TOKENS.radii.md },
  lista: { gap: TOKENS.spacing.sm },
  paso: { flexDirection: 'row', gap: TOKENS.spacing.sm },
  numero: { ...T.callout, fontWeight: '600', color: C.textPrimary, minWidth: 20 },
  textoPaso: { ...T.callout, color: C.textPrimary, flex: 1, minWidth: 0 },
  seguridad: {
    flexDirection: 'row',
    gap: TOKENS.spacing.sm,
    marginTop: TOKENS.spacing.md,
    // Spec 299: raya izquierda en lugar de caja.
    borderLeftWidth: TOKENS.borders.widthFocus,
    borderLeftColor: C.borderStrong,
    paddingLeft: TOKENS.spacing.ms,
  },
  iconoSeguridad: { marginTop: 2 },
  textoSeguridad: { ...T.callout, color: C.textSecondary, flex: 1, minWidth: 0 },
  aviso: { ...T.caption, color: C.textMuted, marginTop: TOKENS.spacing.md },
  botonListo: { marginTop: TOKENS.spacing.sm },
});
