/**
 * Hoja «Resumen del día» de Inicio (Spec 117, RF-1 a RF-3).
 * - El texto local (`textoResumenDia`), armado en el teléfono con los datos de los anillos.
 * - «Leer en voz alta»/«Detener» (`utils/voz`); sin voz en la plataforma (web sin `speechSynthesis`) no sale.
 *   Al cerrar (X, «Cerrar», Escape, Atrás) o desmontar, la lectura se corta.
 * - M2: al abrir, el foco va al título (`ModalAccesible`) y no se anuncia el texto: el lector ya lo lee.
 * - «Resumen con IA» (`BotonIA`, apartado `inicio`): sin clave, apagado y con «Ir a Configuración», que cierra
 *   la hoja y luego abre Configuración (I4); sin datos de hoy, apagado con su motivo (M4). La respuesta se
 *   guarda por día y también se puede leer en voz alta.
 * - Spec 312 (CA-8f): un solo «Leer en voz alta», que lee lo visible (el resumen con IA si existe, si no el
 *   local), y «Cerrar» fuera del desplazable para que se vea con letra grande.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import ModalAccesible from '../ModalAccesible';
import { Boton, BotonIA, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { detener, hablar, vozDisponible } from '../../utils/voz';
import { leerResumenDiaIA, resumirDia } from '../../services/resumenDia';
import { firmaResumenDia } from '../../utils/resumenDiaIA';
import { mostrarAlerta } from '../../utils/alertUtils';
import { anunciar } from '../../utils/accesibilidad';
import { vibrarError, vibrarExito } from '../../services/haptics';
import { reproducirSonido } from '../../services/sonidos';

const C = TOKENS.colors;
const T = TOKENS.typography;
export const MOTIVO_SIN_DATOS_RESUMEN = 'Registra algo hoy para que la IA lo resuma';
/** Espera para abrir Configuración cuando la hoja ya terminó de cerrarse (I4). */
const ESPERA_TRAS_CERRAR_MS = Platform.OS === 'web' ? 400 : 350;

export default function HojaResumenDia({ visible, fecha, datos, texto, onCerrar, onIrAConfiguracion }) {
  const [entradaIA, setEntradaIA] = useState({ fecha: null, entrada: null });
  // Qué se está leyendo: 'local', 'ia' o null.
  const [leyendo, setLeyendo] = useState(null);
  const montadoRef = useRef(true);
  const temporizadorRef = useRef(null);
  const visibleRef = useRef(visible);
  useEffect(() => {
    visibleRef.current = visible;
  }, [visible]);
  const hayVoz = vozDisponible();

  useEffect(
    () => () => {
      montadoRef.current = false;
      detener();
      if (temporizadorRef.current) clearTimeout(temporizadorRef.current);
    },
    []
  );

  useEffect(() => {
    if (!visible) return undefined;
    let vigente = true;
    leerResumenDiaIA(fecha).then((entrada) => {
      if (vigente) setEntradaIA({ fecha, entrada });
    });
    return () => {
      vigente = false;
    };
  }, [visible, fecha]);

  const cerrar = () => {
    detener();
    setLeyendo(null);
    onCerrar?.();
  };

  const alternarLectura = async (id, contenido) => {
    if (leyendo === id) {
      detener();
      setLeyendo(null);
      return;
    }
    setLeyendo(id);
    const empezo = await hablar(contenido, {
      alTerminar: () => {
        if (montadoRef.current) setLeyendo((actual) => (actual === id ? null : actual));
      },
    });
    if (!empezo && montadoRef.current) setLeyendo((actual) => (actual === id ? null : actual));
  };

  // I4: «Ir a Configuración» del aviso sin clave cierra primero la hoja.
  const irAConfiguracion =
    typeof onIrAConfiguracion === 'function'
      ? () => {
          cerrar();
          if (temporizadorRef.current) clearTimeout(temporizadorRef.current);
          temporizadorRef.current = setTimeout(() => onIrAConfiguracion(), ESPERA_TRAS_CERRAR_MS);
        }
      : undefined;

  const resumir = async () => {
    const dia = fecha;
    try {
      const nueva = await resumirDia({ fecha: dia, datos, textoLocal: texto });
      if (!montadoRef.current || !nueva) return;
      setEntradaIA({ fecha: dia, entrada: nueva });
      vibrarExito();
      reproducirSonido('exito');
      anunciar('Resumen con IA listo');
    } catch (error) {
      const mensaje = error?.message || 'Gemini no respondió. Inténtalo de nuevo.';
      // Con la hoja ya cerrada, un diálogo saldría de la nada: solo se anuncia.
      if (!montadoRef.current || !visibleRef.current) {
        anunciar(`No se pudo hacer el resumen. ${mensaje}`);
        return;
      }
      vibrarError();
      reproducirSonido('error');
      mostrarAlerta('No se pudo hacer el resumen', mensaje, [{ text: 'Entendido', style: 'cancel' }]);
    }
  };

  const entrada = entradaIA.fecha === fecha ? entradaIA.entrada : null;
  const textoIA = entrada ? `${entrada.resumen.resumen} ${entrada.resumen.animo}` : '';
  const desactualizado = Boolean(entrada && typeof entrada.firma === 'string' && entrada.firma !== firmaResumenDia(texto));
  const sinDatos = !datos?.hayDatos;
  const idLectura = entrada ? 'ia' : 'local';

  return (
    <ModalAccesible
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={cerrar}
      cerrarConEscape
    >
      <View style={styles.fondo}>
        <View style={styles.tarjeta} testID="hoja-resumen-dia">
          <ScrollView style={styles.desplazable} contentContainerStyle={styles.contenido} showsVerticalScrollIndicator={false}>
            <Text style={styles.titulo} accessibilityRole="header" aria-level={2}>
              Resumen del día
            </Text>
            <Text style={styles.texto} testID="texto-resumen-dia">
              {texto}
            </Text>

            {entrada ? (
              <View style={styles.bloqueIA} testID="resumen-dia-ia">
                <Text style={styles.etiquetaIA}>Resumen con IA</Text>
                <Text style={styles.texto}>{entrada.resumen.resumen}</Text>
                <Text style={styles.animo}>{entrada.resumen.animo}</Text>
                {desactualizado ? (
                  <Text style={styles.nota}>Registraste algo después de este resumen.</Text>
                ) : null}
              </View>
            ) : null}

            {hayVoz ? (
              <Boton
                variante="secundario"
                icono={leyendo === idLectura ? 'square' : 'volume-2'}
                texto={leyendo === idLectura ? 'Detener' : 'Leer en voz alta'}
                etiqueta={
                  leyendo === idLectura
                    ? 'Detener la lectura'
                    : entrada
                    ? 'Leer en voz alta el resumen con IA'
                    : 'Leer en voz alta el resumen del día'
                }
                onPress={() => alternarLectura(idLectura, entrada ? textoIA : texto)}
                anchoCompleto
                style={styles.accion}
              />
            ) : null}

            <BotonIA
              texto={entrada ? 'Volver a resumir' : 'Resumen con IA'}
              etiquetaAccesible={entrada ? 'Volver a resumir con IA' : 'Resumen con IA'}
              variante="secundario"
              apartado="inicio"
              motivoNoDisponible={sinDatos ? MOTIVO_SIN_DATOS_RESUMEN : undefined}
              onPress={resumir}
              onIrAConfiguracion={irAConfiguracion}
              textoOcupado="Resumiendo…"
              style={styles.accion}
              testID="boton-resumen-ia"
            />
          </ScrollView>
          <View style={styles.pie}>
            <Boton variante="fantasma" texto="Cerrar" etiqueta="Cerrar el resumen del día" onPress={cerrar} anchoCompleto />
          </View>
        </View>
      </View>
    </ModalAccesible>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: C.scrim, justifyContent: 'center', paddingHorizontal: TOKENS.spacing.md },
  tarjeta: {
    backgroundColor: C.surface,
    borderColor: C.borderDefault,
    borderWidth: TOKENS.borders.width,
    borderRadius: TOKENS.radii.lg,
    maxWidth: 480,
    width: '100%',
    maxHeight: '90%',
    alignSelf: 'center',
    flexShrink: 1,
  },
  desplazable: { flexShrink: 1 },
  contenido: { padding: TOKENS.spacing.md },
  pie: { paddingHorizontal: TOKENS.spacing.md, paddingBottom: TOKENS.spacing.md },
  titulo: { ...T.tituloHoja, color: C.textPrimary },
  texto: { ...T.body, color: C.textPrimary, marginTop: TOKENS.spacing.sm },
  animo: { ...T.callout, color: C.textSecondary, marginTop: TOKENS.spacing.xs },
  nota: { ...T.caption, color: C.textMuted, marginTop: TOKENS.spacing.sm },
  bloqueIA: {
    marginTop: TOKENS.spacing.md,
    paddingTop: TOKENS.spacing.md,
    borderTopWidth: TOKENS.borders.width,
    borderTopColor: C.borderDefault,
  },
  etiquetaIA: { ...T.caption, color: C.textSecondary },
  accion: { marginTop: TOKENS.spacing.md },
});
