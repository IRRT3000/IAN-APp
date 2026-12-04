/**
 * Spec 290 (CA-8): hoja con los 4 objetivos, abierta desde la fila «Objetivo» del perfil.
 * Mismo patrón de modal que ModalPesoObjetivo, sin teclado. Al elegir, quien la abre la cierra
 * y aplica el cambio después (así su aviso a menores no se apila sobre la hoja).
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import ModalAccesible from '../ModalAccesible';
import { Boton, Pulsable, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { OBJETIVOS_PERFIL_VALIDOS } from '../../services/storage';
import { etiquetaObjetivo } from '../../utils/textosObjetivo';

export default function HojaObjetivo({ visible, objetivoActivo, onElegir, onCerrar }) {
  const insets = useSafeInsets();
  return (
    <ModalAccesible visible={visible} transparent animationType="fade" onRequestClose={onCerrar}>
      <View style={[styles.fondo, { paddingTop: insets.top + TOKENS.spacing.md }]}>
        <View style={styles.tarjeta}>
          <Text style={styles.titulo} accessibilityRole="header" aria-level={2}>
            Objetivo
          </Text>
          <View accessibilityRole="radiogroup" accessibilityLabel="Objetivo" style={styles.lista}>
            {OBJETIVOS_PERFIL_VALIDOS.map((obj, i) => {
              const elegido = objetivoActivo === obj;
              return (
                <Pulsable
                  key={obj}
                  accessibilityRole="radio"
                  accessibilityLabel={etiquetaObjetivo(obj)}
                  aria-checked={elegido}
                  onPress={() => onElegir(obj)}
                  style={({ pressed }) => [
                    styles.fila,
                    i < OBJETIVOS_PERFIL_VALIDOS.length - 1 && styles.linea,
                    pressed && styles.pulsada,
                  ]}
                >
                  <Text style={[styles.texto, elegido && styles.textoElegido]}>{etiquetaObjetivo(obj)}</Text>
                  {elegido ? <Feather name="check" size={20} color={TOKENS.colors.accent} /> : null}
                </Pulsable>
              );
            })}
          </View>
          <Boton variante="secundario" tamano="mediano" texto="Cerrar" onPress={onCerrar} anchoCompleto style={styles.cerrar} />
        </View>
      </View>
    </ModalAccesible>
  );
}

const C = TOKENS.colors;
const T = TOKENS.typography;

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: C.scrim, justifyContent: 'flex-end' },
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
  lista: { marginTop: TOKENS.spacing.md },
  fila: {
    minHeight: TOKENS.touchTarget.minHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: TOKENS.spacing.ms,
  },
  linea: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.borderDefault },
  pulsada: { backgroundColor: C.surfaceInteractive },
  texto: { ...T.body, color: C.textSecondary, flexShrink: 1 },
  textoElegido: { color: C.textPrimary, fontWeight: '600' },
  cerrar: { marginTop: TOKENS.spacing.lg },
});
