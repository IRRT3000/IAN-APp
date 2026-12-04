/**
 * Hoja «¿Qué vas a estudiar?» (Spec 269, CA-1). Antes de arrancar el cronómetro se elige la materia
 * (radios en un radiogroup «Materia»). Va sobre `ModalAccesible` (título, Escape y Atrás la cierran).
 */
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import ModalAccesible from '../ModalAccesible';
import { Boton, Chip, Text } from '../base';
import { TOKENS } from '../../theme/tokens';

const C = TOKENS.colors;
const T = TOKENS.typography;

export default function HojaMateriaCronometro({ visible, materias, materiaInicial, onEmpezar, onCerrar, onCerrada }) {
  const [elegida, setElegida] = useState(materiaInicial ?? null);

  // Al abrir se parte de la materia sugerida (ajuste durante el render, sin efecto).
  const [visibleVisto, setVisibleVisto] = useState(visible);
  if (visibleVisto !== visible) {
    setVisibleVisto(visible);
    if (visible) setElegida(materiaInicial ?? null);
  }

  return (
    <ModalAccesible visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onCerrar} onDismiss={onCerrada} cerrarConEscape>
      <View style={styles.fondo}>
        <View style={styles.tarjeta} testID="hoja-materia-cronometro">
          <Text style={styles.titulo} accessibilityRole="header" aria-level={2}>
            ¿Qué vas a estudiar?
          </Text>

          <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="Materia">
            {(materias || []).map((m) => (
              <Chip key={m.id} etiqueta={m.nombre} seleccionado={elegida === m.id} onPress={() => setElegida(m.id)} />
            ))}
          </View>

          <View style={styles.botones}>
            <Boton variante="fantasma" texto="Cancelar" onPress={onCerrar} />
            <Boton
              variante="primario"
              texto="Empezar"
              etiqueta="Empezar el cronómetro"
              onPress={() => onEmpezar?.(elegida)}
              deshabilitado={!elegida}
            />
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
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginTop: TOKENS.spacing.md },
  botones: { flexDirection: 'row', justifyContent: 'flex-end', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginTop: TOKENS.spacing.md },
});
