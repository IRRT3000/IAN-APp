/**
 * Spec 143: campo «Otra cantidad» de la fila «Caminé» de la hoja «Registrar». Mismo patrón que
 * `CampoOtraCantidadAgua`, pero en minutos enteros de 1 a `MINUTOS_CARDIO_MAX` (720). Fuera de rango muestra el
 * error en el campo y no guarda nada.
 */
import React, { useId, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../base/Texto';
import Boton from '../base/Boton';
import TextoErrorCampo from '../base/TextoErrorCampo';
import { TOKENS } from '../../theme/tokens';
import { anunciarError } from '../../utils/accesibilidad';
import { MENSAJES_CARDIO, MINUTOS_CARDIO_MAX } from '../../utils/cardio';

const C = TOKENS.colors;
const T = TOKENS.typography;

/** Minutos enteros de 1 a 720 desde el texto crudo (nada se corrige en silencio). */
export function minutosCaminataValidos(texto) {
  const crudo = String(texto ?? '').trim();
  const n = /^\d+$/.test(crudo) ? Number(crudo) : NaN;
  if (!Number.isInteger(n) || n < 1 || n > MINUTOS_CARDIO_MAX) return { ok: false, error: MENSAJES_CARDIO.minutos };
  return { ok: true, minutos: n };
}

/**
 * @param {{ onGuardar: (minutos: number) => Promise<boolean>, deshabilitado?: boolean, autoFocus?: boolean }} props
 */
export default function CampoOtrosMinutos({ onGuardar, deshabilitado = false, autoFocus = false }) {
  const [texto, setTexto] = useState('');
  const [error, setError] = useState('');
  const [intento, setIntento] = useState(0);
  const idError = `error-minutos-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const guardar = async () => {
    if (deshabilitado) return;
    const r = minutosCaminataValidos(texto);
    setIntento((n) => n + 1);
    if (!r.ok) {
      setError(r.error);
      if (Platform.OS !== 'web') anunciarError(r.error);
      return;
    }
    setError('');
    const ok = await onGuardar?.(r.minutos);
    if (ok) setTexto('');
  };

  return (
    <View style={styles.contenedor} testID="campo-otros-minutos">
      <Text style={styles.etiqueta}>Otra cantidad (min)</Text>
      <View style={styles.fila}>
        <TextInput
          accessibilityLabel={`Minutos que caminaste, de 1 a ${MINUTOS_CARDIO_MAX}`}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? idError : undefined}
          style={[styles.input, error && styles.inputError]}
          keyboardType="number-pad"
          value={texto}
          onChangeText={(v) => {
            setTexto(v);
            if (error) setError('');
          }}
          onSubmitEditing={guardar}
          placeholder="Ej. 45"
          placeholderTextColor={C.textMuted}
          maxLength={4}
          autoFocus={autoFocus}
        />
        <Boton
          variante="secundario"
          texto="Anotar"
          etiqueta="Anotar estos minutos de caminata"
          onPress={guardar}
          deshabilitado={deshabilitado}
        />
      </View>
      {error ? (
        <TextoErrorCampo key={`minutos-${intento}`} nativeID={idError} style={styles.error}>
          {error}
        </TextoErrorCampo>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { marginTop: TOKENS.spacing.sm },
  etiqueta: { ...T.caption, color: C.textSecondary, marginBottom: TOKENS.spacing.xs },
  fila: { flexDirection: 'row', alignItems: 'center', gap: TOKENS.spacing.sm },
  // INC-036: en RNW un TextInput con flex necesita `minWidth: 0` para no empujar la fila.
  input: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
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
});
