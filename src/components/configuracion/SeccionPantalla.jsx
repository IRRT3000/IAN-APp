/**
 * Sección «Pantalla» de Configuración (Spec 103, RF-1 a RF-3): tamaño de texto y «Quitar animaciones».
 * Los dos valores viven en `utils/estadoPantalla` y se aplican en vivo a toda la app.
 */
import React from 'react';
import { Platform, StyleSheet, Switch, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Chip, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { useQuitarAnimaciones, useTamanoTexto } from '../../utils/estadoPantalla';
import { usePreferenciaMovimiento } from '../../utils/movimiento';
import { guardarQuitarAnimaciones, guardarTamanoTexto } from '../../services/preferenciasPantalla';

const C = TOKENS.colors;

export const OPCIONES_TAMANO_TEXTO = [
  { valor: 'normal', etiqueta: 'Normal' },
  { valor: 'grande', etiqueta: 'Grande' },
  { valor: 'muy_grande', etiqueta: 'Más grande' },
];

export const TEXTO_EJEMPLO = 'Así se verá el texto.';
export const DESCRIPCION_QUITAR_ANIMACIONES = 'Sin deslizamientos ni efectos al abrir, guardar o cambiar de pantalla.';
export const textoSistemaReduce = (esWeb = Platform.OS === 'web') =>
  `${esWeb ? 'Tu navegador' : 'Tu teléfono'} ya pide menos movimiento, así que las animaciones están quitadas.`;

export default function SeccionPantalla() {
  const tamano = useTamanoTexto();
  const quitarAnimaciones = useQuitarAnimaciones();
  const { reducirSistema } = usePreferenciaMovimiento();

  return (
    <View style={styles.tarjeta}>
      <Text style={styles.titulo}>Tamaño de texto</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Tamaño de texto" style={styles.chips}>
        {OPCIONES_TAMANO_TEXTO.map((o) => (
          <Chip
            key={o.valor}
            etiqueta={o.etiqueta}
            seleccionado={tamano === o.valor}
            onPress={() => guardarTamanoTexto(o.valor)}
          />
        ))}
      </View>
      <Text style={styles.ejemplo}>{TEXTO_EJEMPLO}</Text>

      <View style={[styles.fila, styles.filaAnimaciones]}>
        <Feather name="wind" size={16} color={C.textSecondary} />
        <View style={styles.textos}>
          <Text style={styles.titulo}>Quitar animaciones</Text>
          <Text style={styles.descripcion}>{DESCRIPCION_QUITAR_ANIMACIONES}</Text>
        </View>
        <Switch
          accessibilityRole="switch"
          accessibilityLabel="Quitar animaciones"
          aria-checked={quitarAnimaciones}
          value={quitarAnimaciones}
          onValueChange={(valor) => guardarQuitarAnimaciones(valor)}
          trackColor={{ false: C.borderStrong, true: C.textPrimary }}
          thumbColor={quitarAnimaciones ? C.canvas : C.textSecondary}
          ios_backgroundColor={C.borderStrong}
        />
      </View>
      {reducirSistema ? <Text style={styles.nota}>{textoSistemaReduce()}</Text> : null}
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
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginTop: TOKENS.spacing.sm },
  ejemplo: { ...TOKENS.typography.body, color: C.textSecondary, marginTop: TOKENS.spacing.ms },
  fila: { flexDirection: 'row', alignItems: 'center', gap: TOKENS.spacing.ms, minHeight: 44 },
  filaAnimaciones: {
    marginTop: TOKENS.spacing.md,
    paddingTop: TOKENS.spacing.md,
    borderTopWidth: TOKENS.borders.width,
    borderTopColor: C.borderSubtle,
  },
  textos: { flex: 1 },
  titulo: { color: C.textPrimary, fontSize: 14, fontWeight: '600' },
  descripcion: { color: C.textMuted, fontSize: 12, marginTop: 2 },
  nota: { color: C.textMuted, fontSize: 12, marginTop: TOKENS.spacing.sm },
});
