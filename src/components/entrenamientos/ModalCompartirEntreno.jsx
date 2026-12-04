/**
 * Vista previa y envío de la imagen del entreno del día (Spec 085, RF-3).
 * Se captura la tarjeta visible (nunca una vista oculta: en Android falla) y se comparte con el menú del sistema.
 * Spec 148: `variante` ('entreno' por defecto, 'analisis' o 'progreso' de la Spec 151) elige la tarjeta, su tamaño y los textos; la captura y el
 * envío son los mismos.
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
import TarjetaCompartirEntreno, { VARIANTES_TARJETA, varianteTarjeta } from './TarjetaCompartirEntreno';

export const AVISO_ERROR_COMPARTIR = 'No se pudo crear o compartir la imagen. Vuelve a intentarlo.';
// A 1080 px de ancho, igual en todos los teléfonos (4:5 el entreno, 9:16 el análisis).
const OPCIONES_CAPTURA = { format: 'png', quality: 1, result: 'tmpfile' };

const TEXTOS = Object.freeze({
  entreno: {
    titulo: 'Compartir entreno',
    etiquetaBoton: 'Compartir imagen del entreno',
    etiquetaCerrar: 'Cerrar compartir entreno',
  },
  analisis: {
    titulo: 'Compartir análisis',
    etiquetaBoton: 'Compartir imagen del análisis',
    etiquetaCerrar: 'Cerrar compartir análisis',
  },
  // Spec 151 (CA-3): «Inicio → Ahora» de un ejercicio.
  progreso: {
    titulo: 'Compartir progreso',
    etiquetaBoton: 'Compartir imagen del progreso',
    etiquetaCerrar: 'Cerrar compartir progreso',
  },
});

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

export default function ModalCompartirEntreno({ visible, fecha, resumen, variante, analisis, datosSesion, progreso, onCerrar }) {
  const tipo = varianteTarjeta(variante);
  const { ancho: anchoTarjeta, alto: altoTarjeta, captura } = VARIANTES_TARJETA[tipo];
  const textos = TEXTOS[tipo];
  const insets = useSafeInsets();
  const tarjetaRef = useRef(null);
  const ocupadoRef = useRef(false);
  const ultimaUriRef = useRef(null);
  const { width } = useWindowDimensions();
  // En pantallas estrechas se escala el contenedor de la vista previa (no la vista capturada).
  const disponible = width - (TOKENS.spacing.sm * 2 + 2) * 2;
  const escala = disponible > 0 && disponible < anchoTarjeta ? disponible / anchoTarjeta : 1;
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
      const uri = await captureRef(tarjetaRef, { ...OPCIONES_CAPTURA, ...captura });
      ultimaUriRef.current = uri;
      // Cancelar el menú del sistema resuelve sin error: no se avisa de nada.
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: textos.titulo, UTI: 'public.png' });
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

  const faltanDatos = tipo === 'analisis' ? !analisis : tipo === 'progreso' ? !progreso?.datos : !resumen;
  if (faltanDatos) return null;

  return (
    <ModalAccesible visible={visible} transparent animationType="fade" onRequestClose={onCerrar}>
      <View style={[styles.backdrop, { paddingTop: insets.top + TOKENS.spacing.md, paddingBottom: insets.bottom + TOKENS.spacing.md }]}>
        <View style={[styles.contenedor, { maxWidth: anchoTarjeta + TOKENS.spacing.sm * 2 + 2 }]}>
          <Text style={styles.titulo} accessibilityRole="header" aria-level={2}>
            {textos.titulo}
          </Text>
          <ScrollView style={[styles.scroll, { maxHeight: altoTarjeta }]} contentContainerStyle={styles.scrollContenido} showsVerticalScrollIndicator={false}>
            <View style={{ width: anchoTarjeta * escala, height: altoTarjeta * escala }}>
              <View
                style={
                  escala < 1
                    ? {
                        width: anchoTarjeta,
                        height: altoTarjeta,
                        transform: [
                          { translateX: (anchoTarjeta * (escala - 1)) / 2 },
                          { translateY: (altoTarjeta * (escala - 1)) / 2 },
                          { scale: escala },
                        ],
                      }
                    : null
                }
              >
                <TarjetaCompartirEntreno
                  ref={tarjetaRef}
                  fecha={fecha}
                  resumen={resumen}
                  variante={tipo}
                  analisis={analisis}
                  datosSesion={datosSesion}
                  progreso={progreso}
                />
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
            etiqueta={preparando ? 'Preparando imagen' : textos.etiquetaBoton}
            deshabilitado={preparando}
            onPress={compartir}
            style={styles.boton}
          />
          <Boton variante="fantasma" anchoCompleto texto="Cerrar" etiqueta={textos.etiquetaCerrar} onPress={onCerrar} />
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
    alignSelf: 'center',
  },
  titulo: { ...TOKENS.typography.tituloHoja, color: TOKENS.colors.textPrimary, marginBottom: TOKENS.spacing.md },
  scroll: { flexShrink: 1 },
  scrollContenido: { alignItems: 'center' },
  error: { ...TOKENS.typography.callout, color: TOKENS.colors.danger, marginTop: TOKENS.spacing.sm },
  boton: { marginTop: TOKENS.spacing.md, marginBottom: TOKENS.spacing.sm },
});
