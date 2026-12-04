/**
 * Campo «Otra cantidad» de agua (Spec 114, RF-3). Va en línea, debajo de los botones de la tarjeta de agua
 * de Nutrición y de la hoja «Registrar». Acepta de 50 a 2000 ml con coma y redondea a ml enteros; con un
 * valor fuera de rango muestra el error en el campo y no suma nada.
 */
import React, { useId, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../base/Texto';
import Boton from '../base/Boton';
import TextoErrorCampo from '../base/TextoErrorCampo';
import { TOKENS } from '../../theme/tokens';
import { anunciarError } from '../../utils/accesibilidad';
import { cantidadAguaValida } from '../../utils/cantidadAgua';

const C = TOKENS.colors;
const T = TOKENS.typography;

/**
 * Spec 308 (CA-6): `onFocus` recibe la vista del campo para que la pantalla lo desplace sobre el teclado.
 * @param {{ onSumar: (ml: number) => Promise<boolean>, deshabilitado?: boolean, autoFocus?: boolean, onFocus?: (vista: any) => void }} props
 */
export default function CampoOtraCantidadAgua({ onSumar, deshabilitado = false, autoFocus = false, onFocus }) {
  const contenedorRef = useRef(null);
  const [texto, setTexto] = useState('');
  const [error, setError] = useState('');
  const [intento, setIntento] = useState(0);
  const idError = `error-agua-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const sumar = async () => {
    if (deshabilitado) return;
    const r = cantidadAguaValida(texto);
    setIntento((n) => n + 1);
    if (!r.ok) {
      setError(r.error);
      if (Platform.OS !== 'web') anunciarError(r.error);
      return;
    }
    setError('');
    const ok = await onSumar?.(r.ml);
    if (ok) setTexto('');
  };

  return (
    <View ref={contenedorRef} collapsable={false} style={styles.contenedor} testID="campo-otra-cantidad-agua">
      <Text style={styles.etiqueta}>Otra cantidad (ml)</Text>
      <View style={styles.fila}>
        <TextInput
          accessibilityLabel="Otra cantidad de agua, en mililitros, de 50 a 2000"
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? idError : undefined}
          style={[styles.input, error && styles.inputError]}
          keyboardType="decimal-pad"
          value={texto}
          onChangeText={(v) => {
            setTexto(v);
            if (error) setError('');
          }}
          onSubmitEditing={sumar}
          placeholder="Ej. 330"
          placeholderTextColor={C.textMuted}
          maxLength={10}
          autoFocus={autoFocus}
          onFocus={onFocus ? () => onFocus(contenedorRef.current) : undefined}
        />
        <Boton
          variante="secundario"
          texto="Sumar"
          etiqueta="Sumar esta cantidad de agua"
          onPress={sumar}
          deshabilitado={deshabilitado}
        />
      </View>
      {error ? (
        <TextoErrorCampo key={`agua-${intento}`} nativeID={idError} style={styles.error}>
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
