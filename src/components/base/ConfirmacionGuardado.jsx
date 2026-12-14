/**
 * Cápsula «Comida guardada» (Spec 075, RF-3). Spec 314 (CA-1): se pinta sobre la barra de pestañas, centrada
 * en su alto visible; arriba tapaba el título y, encima de la barra, lo que se acababa de guardar.
 * No bloquea los toques ni se lee (el anuncio ya lo hace quien guarda). Se va sola a los 1,6 s.
 * Entra con resorte; con «reducir movimiento», con un fundido de 150 ms.
 */
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { Text } from './Texto';
import { TOKENS } from '../../theme/tokens';
import { suscribirConfirmacion } from '../../utils/confirmacionGuardado';
import { altoBarraPestanas, rellenoInferiorPestanas, useVentanaBaja } from '../../utils/barraPestanas';
import { usePreferenciaMovimiento } from '../../utils/movimiento';

export const DURACION_CONFIRMACION_MS = 1600;

export default function ConfirmacionGuardado({ insetsBottom = 0 }) {
  const { reducir } = usePreferenciaMovimiento();
  const baja = useVentanaBaja();
  const rellenoInferior = rellenoInferiorPestanas(insetsBottom, baja);
  const [aviso, setAviso] = useState(null);
  const temporizadorRef = useRef(null);

  useEffect(() => {
    const quitar = suscribirConfirmacion((texto) => {
      clearTimeout(temporizadorRef.current);
      setAviso({ texto, id: Date.now() });
      temporizadorRef.current = setTimeout(() => setAviso(null), DURACION_CONFIRMACION_MS);
    });
    return () => {
      quitar();
      clearTimeout(temporizadorRef.current);
    };
  }, []);

  if (!aviso) return null;
  const entrada = reducir ? FadeIn.duration(150) : ZoomIn.springify().damping(28).stiffness(400); // Spec 157 (CA-1): ~290 ms (antes ~440)
  return (
    <Animated.View
      key={aviso.id}
      entering={entrada}
      exiting={FadeOut.duration(150)}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.capa,
        {
          bottom: rellenoInferior,
          height: altoBarraPestanas(insetsBottom, baja) - rellenoInferior,
        },
      ]}
    >
      <View style={styles.capsula}>
        <Feather name="check" size={16} color={TOKENS.colors.accent} />
        <Text style={styles.texto}>{aviso.texto}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  capa: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center', zIndex: 1000 },
  capsula: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.sm,
    paddingHorizontal: TOKENS.spacing.md,
    paddingVertical: TOKENS.spacing.sm,
    borderRadius: TOKENS.radii.pill,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: TOKENS.borders.width,
    borderColor: TOKENS.colors.borderStrong,
  },
  texto: { ...TOKENS.typography.callout, fontWeight: '600', color: TOKENS.colors.textPrimary },
});
