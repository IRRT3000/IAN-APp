/**
 * Hoja «Meta diaria de estudio» (Spec 114, RF-1). Minutos rápidos (`MINUTOS_RAPIDOS`, radios en un
 * radiogroup con nombre) o un número escrito, de 5 a 720. Un valor inválido no se guarda y muestra el
 * error en el campo. Va sobre `ModalAccesible` (título, foco al título, Escape y Atrás la cierran).
 */
import React, { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import ModalAccesible from '../ModalAccesible';
import { Boton, Chip, Text, TextInput } from '../base';
import TextoErrorCampo from '../base/TextoErrorCampo';
import { TOKENS } from '../../theme/tokens';
import { MINUTOS_RAPIDOS } from '../../utils/validacionEstudio';
import { metaEstudioValida } from '../../utils/metaEstudio';
import { anunciar, anunciarError } from '../../utils/accesibilidad';
import { mostrarAlerta } from '../../utils/alertUtils';

const C = TOKENS.colors;
const T = TOKENS.typography;
const ID_ERROR = 'error-meta-estudio';

export default function HojaMetaEstudio({ visible, metaActual, onGuardar, onCerrar }) {
  const [texto, setTexto] = useState(() => String(metaActual ?? ''));
  const [error, setError] = useState('');
  const [intento, setIntento] = useState(0);
  const [guardando, setGuardando] = useState(false);

  // Al abrir se parte de la meta vigente (ajuste durante el render, sin efecto).
  const [visibleVisto, setVisibleVisto] = useState(visible);
  if (visibleVisto !== visible) {
    setVisibleVisto(visible);
    if (visible) {
      setTexto(String(metaActual ?? ''));
      setError('');
    }
  }

  const elegido = Number(texto);

  const guardar = async () => {
    if (guardando) return;
    const r = metaEstudioValida(texto);
    setIntento((n) => n + 1);
    if (!r.ok) {
      setError(r.error);
      if (Platform.OS !== 'web') anunciarError(r.error);
      return;
    }
    setGuardando(true);
    try {
      await onGuardar?.(r.valor);
      anunciar(`Meta diaria de estudio: ${r.valor} minutos`);
      onCerrar?.();
    } catch (err) {
      mostrarAlerta('No se pudo guardar la meta', err?.message || 'Inténtalo de nuevo en un momento.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <ModalAccesible visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onCerrar} cerrarConEscape>
      <View style={styles.fondo}>
        <View style={styles.tarjeta} testID="hoja-meta-estudio">
          <Text style={styles.titulo} accessibilityRole="header" aria-level={2}>
            Meta diaria de estudio
          </Text>
          <Text style={styles.ayuda}>Los minutos que quieres estudiar cada día. Llena el anillo de Estudio en Inicio.</Text>

          <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="Minutos rápidos">
            {MINUTOS_RAPIDOS.map((m) => (
              <Chip
                key={m}
                etiqueta={`${m} min`}
                etiquetaAccesible={`${m} minutos`}
                seleccionado={elegido === m}
                onPress={() => {
                  setTexto(String(m));
                  setError('');
                }}
              />
            ))}
          </View>

          <Text style={styles.etiqueta}>Minutos (de 5 a 720)</Text>
          <TextInput
            accessibilityLabel="Meta diaria de estudio en minutos, de 5 a 720"
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error ? ID_ERROR : undefined}
            style={[styles.input, error && styles.inputError]}
            keyboardType="number-pad"
            value={texto}
            onChangeText={(v) => {
              setTexto(v);
              if (error) setError('');
            }}
            onSubmitEditing={guardar}
            maxLength={6}
          />
          {error ? (
            <TextoErrorCampo key={`meta-${intento}`} nativeID={ID_ERROR} style={styles.error}>
              {error}
            </TextoErrorCampo>
          ) : null}

          <View style={styles.botones}>
            <Boton variante="fantasma" texto="Cancelar" onPress={onCerrar} />
            <Boton variante="primario" texto="Guardar" etiqueta="Guardar meta" onPress={guardar} deshabilitado={guardando} />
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
    alignSelf: 'center',
    padding: TOKENS.spacing.md,
    flexShrink: 1,
  },
  titulo: { ...T.tituloHoja, color: C.textPrimary },
  ayuda: { ...T.callout, color: C.textSecondary, marginTop: TOKENS.spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginTop: TOKENS.spacing.md },
  etiqueta: { ...T.caption, color: C.textSecondary, marginTop: TOKENS.spacing.md, marginBottom: TOKENS.spacing.xs },
  input: {
    backgroundColor: C.surfaceElevated,
    borderColor: C.borderControl,
    borderWidth: TOKENS.borders.width,
    borderRadius: TOKENS.radii.md,
    color: C.textPrimary,
    paddingHorizontal: TOKENS.spacing.ms,
    minHeight: TOKENS.touchTarget.minSize,
    ...T.body,
  },
  inputError: { borderColor: C.danger },
  error: { ...T.caption, color: C.danger, marginTop: TOKENS.spacing.xs },
  botones: { flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginTop: TOKENS.spacing.md },
});
