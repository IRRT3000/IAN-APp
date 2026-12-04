import React, { useMemo, useState } from 'react';
import {
  Keyboard,
  StyleSheet,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import Tocable from './base/Tocable';
import ModalAccesible from './ModalAccesible';
import { Text, TextInput } from './base/Texto';
import { Feather } from '@expo/vector-icons';
import {
  MODOS_CONVERSION,
  convertirPeso,
  normalizarInputPeso,
} from '../utils/conversionPeso';
import { vibrarSeleccionBascula } from '../services/haptics';
import { TOKENS } from '../theme/tokens';
import { useSafeInsets } from '../utils/useSafeInsets';

/**
 * Modal Flotante Superior de Conversión de Peso (Spec 013).
 * Interfaz Matte Luxury OLED posicionada en la zona superior de la pantalla
 * para garantizar que el teclado numérico jamás oculte el resultado en tiempo real.
 * 
 * Reglas de diseño del proyecto:
 * - Cero emojis: iconografía exclusiva con Feather (`repeat`, `check`, `x`).
 * - Tokens de la paleta v3 (src/theme/tokens.js).
 * - Touch targets >= 44x44pt.
 * - Despliegue superior seguro sobre insets para evitar solapamiento con teclado.
 */
export default function CalculadoraPesoModal({
  visible = false,
  onCerrar,
  onAplicar,
  modoInicial = MODOS_CONVERSION.LBS_A_KG,
  valorInicial = '',
}) {
  const insets = useSafeInsets();
  const [modo, setModo] = useState(modoInicial);
  const [inputPeso, setInputPeso] = useState(valorInicial ? String(valorInicial) : '');

  const resultado = useMemo(() => {
    return convertirPeso({ valor: inputPeso, modo });
  }, [inputPeso, modo]);

  if (!visible) {
    return null;
  }

  const alternarModo = (nuevoModo) => {
    if (modo !== nuevoModo) {
      vibrarSeleccionBascula();
      setModo(nuevoModo);
    }
  };

  const manejarCambioTexto = (texto) => {
    const normalizado = normalizarInputPeso(texto);
    setInputPeso(normalizado);
  };

  const manejarAccionPrincipal = () => {
    vibrarSeleccionBascula();
    if (typeof onAplicar === 'function' && resultado.esValido) {
      onAplicar(resultado.valorConvertido, resultado.unidadDestino);
    }
    if (typeof onCerrar === 'function') {
      onCerrar();
    }
  };

  const esLbsAKg = modo === MODOS_CONVERSION.LBS_A_KG;

  return (
    <ModalAccesible
      visible={visible}
      transparent={true}
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onCerrar}
    >
      <TouchableWithoutFeedback
        accessible={false}
        accessibilityRole="button" accessibilityLabel="Cerrar la calculadora de peso"
        onPress={onCerrar}>
        <View
          style={[
            styles.backdropOverlay,
            { paddingTop: Math.max(insets.top, 24) + 12 },
          ]}
        >
          {/* Tarjeta flotante superior para evitar el teclado */}
          <TouchableWithoutFeedback
            accessible={false} accessibilityRole="none" accessibilityLabel="Ocultar teclado"
            onPress={Keyboard.dismiss}>
            <View style={styles.tarjetaFlotante}>
              {/* Cabecera del Panel */}
              <View style={styles.cabecera}>
                <View style={styles.bloqueTitulo}>
                  <Text accessibilityRole="header" aria-level={2} style={styles.tituloModal}>Conversión de peso</Text>
                  <Text style={styles.subtituloModal}>Báscula en tiempo real</Text>
                </View>

                <Tocable
                  accessibilityRole="button"
                  style={styles.botonCerrar}
                  onPress={onCerrar}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  accessibilityLabel="Cerrar calculadora de peso"
                >
                  <Feather name="x" size={20} color={TOKENS.colors.textSecondary} />
                </Tocable>
              </View>

              {/* Selector Pastilla Unificada [ Lbs ➔ Kg | Kg ➔ Lbs ] */}
              <View style={styles.contenedorPastilla} accessibilityRole="radiogroup" accessibilityLabel="Sentido de la conversión">
                <Tocable
                  accessibilityRole="radio" accessibilityLabel="Convertir de libras a kilogramos" aria-checked={esLbsAKg}
                  style={[
                    styles.opcionPastilla,
                    esLbsAKg && styles.opcionPastillaActiva,
                  ]}
                  onPress={() => alternarModo(MODOS_CONVERSION.LBS_A_KG)}
                >
                  <Text
                    style={[
                      styles.textoPastilla,
                      esLbsAKg && styles.textoPastillaActivo,
                    ]}
                  >
                    Lbs ➔ Kg
                  </Text>
                </Tocable>

                <Tocable
                  accessibilityRole="radio" accessibilityLabel="Convertir de kilogramos a libras" aria-checked={!esLbsAKg}
                  style={[
                    styles.opcionPastilla,
                    !esLbsAKg && styles.opcionPastillaActiva,
                  ]}
                  onPress={() => alternarModo(MODOS_CONVERSION.KG_A_LBS)}
                >
                  <Text
                    style={[
                      styles.textoPastilla,
                      !esLbsAKg && styles.textoPastillaActivo,
                    ]}
                  >
                    Kg ➔ Lbs
                  </Text>
                </Tocable>
              </View>

              {/* Hero Input Numérico */}
              <View style={styles.tarjetaInput}>
                <Text style={styles.etiquetaCampo}>
                  {esLbsAKg ? 'Peso en libras (lbs)' : 'Peso en kilogramos (kg)'}
                </Text>
                <View style={styles.filaHeroInput}>
                  <TextInput
                    accessibilityLabel={esLbsAKg ? 'Peso en libras' : 'Peso en kilogramos'}
                    style={styles.heroInput}
                    // Spec 305 (CA-5): se guarda con punto para calcular y se muestra con coma.
                    value={inputPeso.replace('.', ',')}
                    onChangeText={manejarCambioTexto}
                    keyboardType="decimal-pad"
                    placeholder="0,0"
                    placeholderTextColor={TOKENS.colors.textMuted}
                    autoFocus={true}
                    maxLength={7}
                    selectTextOnFocus
                  />
                  <Text style={styles.unidadHeroInput}>
                    {esLbsAKg ? 'lbs' : 'kg'}
                  </Text>
                </View>
              </View>

              {/* Visor de Resultado Reactivo Inmediato */}
              <View style={styles.tarjetaResultado}>
                <View style={styles.filaResultadoCabecera}>
                  <Text style={styles.etiquetaResultado}>Resultado convertido</Text>
                  <Feather
                    name="repeat"
                    size={13}
                    color={TOKENS.colors.textSecondary}
                  />
                </View>

                <View style={styles.filaValorResultado}>
                  <Text
                    style={[
                      styles.valorResultado,
                      !resultado.esValido && styles.valorResultadoInvalido,
                    ]}
                  >
                    {resultado.esValido ? String(resultado.valorConvertido).replace('.', ',') : '0,0'}
                  </Text>
                  <Text style={styles.unidadResultado}>
                    {esLbsAKg ? 'kg' : 'lbs'}
                  </Text>
                </View>

                <Text style={styles.textoFormula}>
                  {esLbsAKg
                    ? '1 lb = 0,4536 kg · Redondeo a 1 decimal'
                    : '1 kg = 2,2046 lbs · Redondeo a 1 decimal'}
                </Text>
              </View>

              {/* Botón CTA Listo / Aplicar */}
              <Tocable
                accessibilityRole="button" accessibilityLabel={typeof onAplicar === 'function' ? 'Aplicar valor convertido' : 'Listo, cerrar calculadora'}
                style={styles.botonAccionPrincipal}
                onPress={manejarAccionPrincipal}
              >
                <Feather
                  name="check"
                  size={18}
                  color={TOKENS.colors.textInverse}
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.textoBotonAccionPrincipal}>
                  {typeof onAplicar === 'function' ? 'Aplicar valor' : 'Listo'}
                </Text>
              </Tocable>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </ModalAccesible>
  );
}

const styles = StyleSheet.create({
  backdropOverlay: {
    flex: 1,
    backgroundColor: TOKENS.colors.scrim,
    justifyContent: 'flex-start',
    paddingHorizontal: 16,
  },
  tarjetaFlotante: {
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.lg,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 18,
    elevation: 24,
    shadowColor: TOKENS.colors.canvas,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
  },
  cabecera: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  bloqueTitulo: {
    flex: 1,
  },
  tituloModal: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.lg,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  subtituloModal: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '400',
    marginTop: 2,
  },
  botonCerrar: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Spec 299: las dos opciones sin caja alrededor; la activa se distingue por su fondo.
  contenedorPastilla: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  opcionPastilla: {
    flex: 1,
    minHeight: 44,
    borderRadius: TOKENS.radii.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  opcionPastillaActiva: {
    backgroundColor: TOKENS.colors.accentWhite,
  },
  textoPastilla: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.sm,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  textoPastillaActivo: {
    color: TOKENS.colors.textInverse,
    fontWeight: '700',
  },
  // Spec 299: el campo con raya inferior, como en el modo en vivo.
  tarjetaInput: {
    borderBottomWidth: TOKENS.borders.widthFocus,
    borderBottomColor: TOKENS.colors.borderControl,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 10,
  },
  etiquetaCampo: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  filaHeroInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroInput: {
    flex: 1,
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xxl,
    fontWeight: '700',
    letterSpacing: -0.5,
    padding: 0,
    margin: 0,
  },
  unidadHeroInput: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.base,
    fontWeight: '700',
    marginLeft: 8,
  },
  tarjetaResultado: {
    backgroundColor: TOKENS.colors.canvas,
    borderRadius: TOKENS.radii.md,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 16,
  },
  filaResultadoCabecera: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  etiquetaResultado: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  filaValorResultado: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 2,
  },
  valorResultado: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.display,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  valorResultadoInvalido: {
    color: TOKENS.colors.textMuted,
  },
  unidadResultado: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.lg,
    fontWeight: '700',
    marginLeft: 8,
  },
  textoFormula: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '400',
  },
  botonAccionPrincipal: {
    backgroundColor: TOKENS.colors.accentWhite,
    borderRadius: TOKENS.radii.md,
    height: 48,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  textoBotonAccionPrincipal: {
    color: TOKENS.colors.textInverse,
    fontSize: TOKENS.fontSize.md,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
});
