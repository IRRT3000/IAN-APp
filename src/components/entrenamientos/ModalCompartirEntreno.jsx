/**
 * Vista previa y envío de la imagen del entreno del día (Spec 085, RF-3).
 * Se captura la tarjeta visible (nunca una vista oculta: en Android falla) y se comparte con el menú del sistema.
 */
import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import ModalAccesible from '../ModalAccesible';
import { Text } from '../base/Texto';
import { Boton } from '../base';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { anunciar, anunciarError } from '../../utils/accesibilidad';
import { vibrarError } from '../../services/haptics';
import TarjetaCompartirEntreno, { ALTO_TARJETA, ANCHO_TARJETA } from './TarjetaCompartirEntreno';

export const AVISO_ERROR_COMPARTIR = 'No se pudo crear o compartir la imagen. Vuelve a intentarlo.';
// 4:5 a 1080 px de ancho, igual en todos los teléfonos.
const OPCIONES_CAPTURA = { format: 'png', quality: 1, result: 'tmpfile', width: 1080, height: 1350 };

/**
 * Borra una captura anterior. Nunca la recién compartida: en Android la otra app lee el archivo después de que
 * `shareAsync` resuelva. La última se queda en la caché, que limpia el sistema.
 */
const borrarTemporal = (uri) => {
  try {
    const { File } = require('expo-file-system');
    const archivo = new File(uri);
    if (archivo.exists) archivo.delete();
  } catch {
    // sin acción
  }
};

export default function ModalCompartirEntreno({ visible, fecha, resumen, onCerrar }) {
  const insets = useSafeInsets();
  const tarjetaRef = useRef(null);
  const ocupadoRef = useRef(false);
  const ultimaUriRef = useRef(null);
  const { width } = useWindowDimensions();
  // En pantallas estrechas se escala el contenedor de la vista previa (no la vista capturada).
  const disponible = width - (TOKENS.spacing.sm * 2 + 2) * 2;
  const escala = disponible > 0 && disponible < ANCHO_TARJETA ? disponible / ANCHO_TARJETA : 1;
  const montadoRef = useRef(true);
  const [preparando, setPreparando] = useState(false);
  const [error, setError] = useState('');

  useEffect(
    () => () => {
      montadoRef.current = false;
    },
    []
  );

  const compartir = async () => {
    if (ocupadoRef.current) return;
    ocupadoRef.current = true;
    setPreparando(true);
    setError('');
    anunciar('Preparando imagen');
    if (ultimaUriRef.current) {
      borrarTemporal(ultimaUriRef.current);
      ultimaUriRef.current = null;
    }
    try {
      const uri = await captureRef(tarjetaRef, OPCIONES_CAPTURA);
      ultimaUriRef.current = uri;
      // Cancelar el menú del sistema resuelve sin error: no se avisa de nada.
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Compartir entreno', UTI: 'public.png' });
    } catch {
      if (montadoRef.current) {
        vibrarError();
        setError(AVISO_ERROR_COMPARTIR);
        anunciarError(AVISO_ERROR_COMPARTIR);
      }
    } finally {
      ocupadoRef.current = false;
      if (montadoRef.current) setPreparando(false);
    }
  };

  if (!resumen) return null;

  return (
    <ModalAccesible visible={visible} transparent animationType="fade" onRequestClose={onCerrar}>
      <View style={[styles.backdrop, { paddingTop: insets.top + TOKENS.spacing.md, paddingBottom: insets.bottom + TOKENS.spacing.md }]}>
        <View style={styles.contenedor}>
          <Text style={styles.titulo} accessibilityRole="header" aria-level={2}>
            Compartir entreno
          </Text>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContenido} showsVerticalScrollIndicator={false}>
            <View style={{ width: ANCHO_TARJETA * escala, height: ALTO_TARJETA * escala }}>
              <View
                style={
                  escala < 1
                    ? {
                        width: ANCHO_TARJETA,
                        height: ALTO_TARJETA,
                        transform: [
                          { translateX: (ANCHO_TARJETA * (escala - 1)) / 2 },
                          { translateY: (ALTO_TARJETA * (escala - 1)) / 2 },
                          { scale: escala },
                        ],
                      }
                    : null
                }
              >
                <TarjetaCompartirEntreno ref={tarjetaRef} fecha={fecha} resumen={resumen} />
              </View>
            </View>
          </ScrollView>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Boton
            variante="primario"
            tamano="grande"
            anchoCompleto
            icono="share"
            texto={preparando ? 'Preparando…' : 'Compartir imagen'}
            etiqueta={preparando ? 'Preparando imagen' : 'Compartir imagen del entreno'}
            deshabilitado={preparando}
            onPress={compartir}
            style={styles.boton}
          />
          <Boton variante="fantasma" anchoCompleto texto="Cerrar" etiqueta="Cerrar compartir entreno" onPress={onCerrar} />
        </View>
      </View>
    </ModalAccesible>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: TOKENS.colors.scrim,
    justifyContent: 'center',
    paddingHorizontal: TOKENS.spacing.sm,
  },
  contenedor: {
    backgroundColor: TOKENS.colors.surface,
    borderColor: TOKENS.colors.borderDefault,
    borderWidth: 1,
    borderRadius: TOKENS.radii.lg,
    paddingVertical: TOKENS.spacing.md,
    // 8 + 8 a cada lado: la tarjeta de 320 cabe en pantallas de 360 dp.
    paddingHorizontal: TOKENS.spacing.sm,
    flexShrink: 1,
    width: '100%',
    maxWidth: ANCHO_TARJETA + TOKENS.spacing.sm * 2 + 2,
    alignSelf: 'center',
  },
  titulo: { ...TOKENS.typography.headline, color: TOKENS.colors.textPrimary, marginBottom: TOKENS.spacing.md },
  scroll: { flexShrink: 1, maxHeight: ALTO_TARJETA },
  scrollContenido: { alignItems: 'center' },
  error: { ...TOKENS.typography.callout, color: TOKENS.colors.danger, marginTop: TOKENS.spacing.sm },
  boton: { marginTop: TOKENS.spacing.md, marginBottom: TOKENS.spacing.sm },
});
