/**
 * Sección «Datos» de Configuración (Spec 103, RF-6): «Borrar todos los datos» con doble confirmación.
 * Un candado evita que un doble toque en «Borrar todo» lance dos borrados.
 */
import React, { useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Pulsable, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { mostrarAlerta } from '../../utils/alertUtils';
import { anunciar } from '../../utils/accesibilidad';
import { borrarTodosLosDatos } from '../../services/borrarTodo';

const C = TOKENS.colors;

export const TITULO_CONFIRMAR_BORRADO = '¿Borrar todos los datos?';
export const mensajeConfirmarBorrado = (esWeb = Platform.OS === 'web') =>
  `Se borrarán de ${esWeb ? 'este navegador' : 'este teléfono'} tus entrenos, comidas, pesos y fotos, el estudio, el ánimo y el sueño, tu perfil, tus metas, tus preferencias y la clave de Gemini. Si quieres conservarlos, exporta antes un respaldo.`;
export const TITULO_SEGURO = '¿Seguro?';
export const MENSAJE_SEGURO = 'Esto no se puede deshacer.';
export const TEXTO_DATOS_BORRADOS = 'Todos los datos se borraron';
export const TITULO_ERROR_BORRADO = 'No se pudo borrar todo';
export const MENSAJE_ERROR_BORRADO = 'Algunos datos pueden seguir guardados. Vuelve a intentarlo.';

/**
 * El anuncio de éxito y la alerta de error salen cuando Configuración ya se cerró (onBorrado la cierra):
 * si salieran desde el Modal que se desmonta en el mismo tick, en la web se perderían o quedarían debajo.
 */
export const RETARDO_AVISO_BORRADO_MS = 300;

export default function SeccionBorrarDatos({ onBorrado }) {
  const ocupadoRef = useRef(false);

  const borrar = async () => {
    if (ocupadoRef.current) return;
    ocupadoRef.current = true;
    let ok = false;
    let resultado = null;
    try {
      resultado = await borrarTodosLosDatos();
      ok = true;
    } catch {
      ok = false;
    } finally {
      ocupadoRef.current = false;
    }
    onBorrado?.({ ok, resultado });
    setTimeout(() => {
      // En el error, la alerta es lo que se lee: no se anuncia nada más (TalkBack lo leería dos veces).
      if (ok) anunciar(TEXTO_DATOS_BORRADOS);
      else mostrarAlerta(TITULO_ERROR_BORRADO, MENSAJE_ERROR_BORRADO);
    }, RETARDO_AVISO_BORRADO_MS);
  };

  const pedirSegunda = () => {
    mostrarAlerta(TITULO_SEGURO, MENSAJE_SEGURO, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Borrar todo', style: 'destructive', onPress: borrar },
    ]);
  };

  const pedirPrimera = () => {
    mostrarAlerta(TITULO_CONFIRMAR_BORRADO, mensajeConfirmarBorrado(), [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Continuar', style: 'destructive', onPress: pedirSegunda },
    ]);
  };

  return (
    <View style={styles.tarjeta}>
      <Text style={styles.descripcion}>
        Deja la app como recién instalada. Antes, si quieres conservar tus datos, exporta un respaldo.
      </Text>
      <Pulsable
        accessibilityRole="button"
        accessibilityLabel="Borrar todos los datos"
        onPress={pedirPrimera}
        style={styles.boton}
      >
        <Feather name="trash-2" size={16} color={C.danger} />
        <Text style={styles.textoBoton}>Borrar todos los datos</Text>
      </Pulsable>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: C.surfaceElevated,
    borderWidth: 1,
    borderColor: C.borderDefault,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.md,
    marginBottom: 20,
  },
  descripcion: { color: C.textMuted, fontSize: TOKENS.fontSize.xs },
  boton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: TOKENS.spacing.sm,
    minHeight: 48,
    marginTop: TOKENS.spacing.ms,
    paddingHorizontal: TOKENS.spacing.md,
    borderRadius: TOKENS.radii.md,
    borderWidth: TOKENS.borders.width,
    borderColor: C.danger,
    backgroundColor: C.dangerBg,
  },
  // Spec 054: en danger sobre dangerBg no llega a AA; el texto va en textPrimary.
  textoBoton: { ...TOKENS.typography.callout, fontWeight: '700', color: C.textPrimary },
});
