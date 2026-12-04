/**
 * Fijar o quitar la meta de peso (Spec 081, RF-5). Mismo patrón de modal con teclado que ModalAnotarPeso.
 */
import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import ModalAccesible from '../ModalAccesible';
import { Boton, Text, TextInput } from '../base';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { mostrarAlerta } from '../../utils/alertUtils';
import { anunciar } from '../../utils/accesibilidad';
import { MENSAJE_PESO_FORMATO, parsearPeso } from './ModalAnotarPeso';
import { esPesoObjetivoValido, guardarPesoObjetivo } from '../../services/preferenciaPesoObjetivo';
import { PESO_MAX_KG, PESO_MIN_KG } from '../../utils/entradaNumerica';
import { useConfirmarDescarte } from '../../utils/useConfirmarDescarte';

const aTexto = (kg) => (Number(kg) > 0 ? String(Math.round(Number(kg) * 10) / 10).replace('.', ',') : '');

export default function ModalPesoObjetivo({ visible, metaActual, onCerrar, onGuardado }) {
  const insets = useSafeInsets();
  const [texto, setTexto] = useState(aTexto(metaActual));
  // Spec 096 (M2): se compara con la meta con la que se abrió.
  const [textoInicial] = useState(texto);
  const pedirCierre = useConfirmarDescarte({ hayCambios: texto.trim() !== textoInicial, onCerrar });
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const guardandoRef = useRef(false);
  const kg = parsearPeso(texto);
  const valido = kg !== null && esPesoObjetivoValido(kg);

  const escribir = async (valor) => {
    if (guardandoRef.current) return;
    guardandoRef.current = true;
    setGuardando(true);
    try {
      const guardado = await guardarPesoObjetivo(valor);
      onGuardado?.(guardado);
    } catch {
      anunciar('No se pudo guardar la meta de peso');
      mostrarAlerta('No se pudo guardar', 'Vuelve a intentarlo en un momento.');
    } finally {
      guardandoRef.current = false;
      setGuardando(false);
    }
  };

  const guardar = () => {
    // Spec 106 (M1): mismo parseo que «Anotar peso»; «-80» o «1e2» dan el error de formato.
    if (kg === null) {
      setError(MENSAJE_PESO_FORMATO);
      return;
    }
    if (!valido) {
      setError(`La meta debe estar entre ${PESO_MIN_KG} y ${PESO_MAX_KG} kg.`);
      return;
    }
    escribir(kg);
  };

  return (
    <ModalAccesible visible={visible} transparent animationType="fade" onRequestClose={pedirCierre}>
      {/* Spec 029: sin insets.bottom como padding (en edge-to-edge puede incluir el teclado). */}
      <View style={[styles.fondo, { paddingTop: insets.top + TOKENS.spacing.md }]}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.teclado}>
          <View style={styles.tarjeta}>
            <Text style={styles.titulo} accessibilityRole="header" aria-level={2}>
              Meta de peso
            </Text>
            <Text style={styles.ayuda}>Con tu tendencia calculamos cuándo llegarías a este peso.</Text>

            <View style={styles.filaPeso}>
              <TextInput
                accessibilityLabel="Meta de peso en kilogramos"
                style={[styles.campoPeso, error ? styles.campoError : null]}
                keyboardType="decimal-pad"
                value={texto}
                onChangeText={(t) => {
                  setTexto(t);
                  setError('');
                }}
                selectTextOnFocus
                maxLength={7}
                placeholder="Ej. 70"
                placeholderTextColor={TOKENS.colors.textMuted}
              />
              <Text style={styles.unidad}>kg</Text>
            </View>
            {error ? (
              <Text style={styles.textoError} accessibilityLiveRegion="polite" accessibilityRole="alert">
                {error}
              </Text>
            ) : null}

            <View style={styles.filaAcciones}>
              <Boton variante="secundario" tamano="mediano" texto="Cancelar" onPress={pedirCierre} style={styles.accion} />
              <Boton
                variante="primario"
                tamano="mediano"
                icono="check"
                texto="Guardar"
                etiqueta="Guardar meta de peso"
                deshabilitado={guardando || texto.trim() === ''}
                onPress={guardar}
                style={styles.accion}
              />
            </View>
            {metaActual !== null && metaActual !== undefined ? (
              <Boton
                variante="fantasma"
                tamano="mediano"
                icono="x"
                texto="Quitar meta"
                etiqueta="Quitar meta de peso"
                deshabilitado={guardando}
                onPress={() => escribir(null)}
                anchoCompleto
                style={styles.quitar}
              />
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </View>
    </ModalAccesible>
  );
}

const C = TOKENS.colors;
const T = TOKENS.typography;

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: C.scrim, justifyContent: 'flex-end' },
  teclado: { flex: 1, justifyContent: 'flex-end' },
  tarjeta: {
    flexShrink: 1,
    backgroundColor: C.surfaceElevated,
    borderTopLeftRadius: TOKENS.radii.bar,
    borderTopRightRadius: TOKENS.radii.bar,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderDefault,
    // Spec 312 (CA-8h): el mismo sangrado lateral que las hojas de Nutrición e Inicio.
    paddingHorizontal: TOKENS.spacing.md,
    paddingTop: TOKENS.spacing.lg,
    paddingBottom: TOKENS.spacing.xl,
  },
  titulo: { ...T.tituloHoja, color: C.textPrimary },
  ayuda: { ...T.callout, color: C.textSecondary, marginTop: TOKENS.spacing.xs },
  filaPeso: { flexDirection: 'row', alignItems: 'baseline', marginTop: TOKENS.spacing.lg },
  campoPeso: {
    ...T.metricL,
    color: C.textPrimary,
    minWidth: 140,
    minHeight: 64,
    paddingHorizontal: TOKENS.spacing.md,
    borderRadius: TOKENS.radii.md,
    backgroundColor: C.surface,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderControl,
    textAlign: 'center',
  },
  campoError: { borderColor: C.danger },
  unidad: { ...T.headline, color: C.textSecondary, marginLeft: TOKENS.spacing.sm },
  textoError: { ...T.callout, color: C.danger, marginTop: TOKENS.spacing.sm },
  filaAcciones: { flexDirection: 'row', gap: TOKENS.spacing.sm, marginTop: TOKENS.spacing.lg },
  accion: { flex: 1 },
  quitar: { marginTop: TOKENS.spacing.sm },
});
