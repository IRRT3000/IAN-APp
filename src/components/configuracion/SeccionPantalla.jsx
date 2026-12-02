/**
 * Sección «Pantalla» de Configuración (Spec 103, RF-1 a RF-3): tamaño de texto y «Quitar animaciones».
 * Los dos valores viven en `utils/estadoPantalla` y se aplican en vivo a toda la app.
 */
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Chip, InterruptorFila, Text } from '../base';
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

      {/* Spec 105c: toda la fila es el interruptor (una sola parada de Tab en la web). */}
      <InterruptorFila
        icono="wind"
        titulo="Quitar animaciones"
        descripcion={DESCRIPCION_QUITAR_ANIMACIONES}
        valor={quitarAnimaciones}
        onCambiar={(valor) => guardarQuitarAnimaciones(valor)}
        style={styles.filaAnimaciones}
      />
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
  filaAnimaciones: {
    marginTop: TOKENS.spacing.md,
    paddingTop: TOKENS.spacing.md,
    borderTopWidth: TOKENS.borders.width,
    borderTopColor: C.borderSubtle,
  },
  titulo: { color: C.textPrimary, fontSize: TOKENS.fontSize.md, fontWeight: '600' },
  nota: { color: C.textMuted, fontSize: TOKENS.fontSize.xs, marginTop: TOKENS.spacing.sm },
});
