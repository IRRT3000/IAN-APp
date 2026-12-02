import React from 'react';
import { StyleSheet, View } from 'react-native';
import Tocable from './base/Tocable';
import { Text } from './base/Texto';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { TOKENS } from '../theme/tokens';
import { vibrarSeleccionBascula } from '../services/haptics';

// Spec 157 (CA-1): mismo resorte que `Pulsable`, sin rebote (antes damping 15 / stiffness 250, ~540 ms).
const CONFIG_RESORTE = {
  damping: 20,
  stiffness: 300,
  overshootClamping: true,
};

// Spec 043: la escala vive en los tokens.
const ESTILOS_COMPRENSION = TOKENS.colors.escalaComprension;

const TarjetaSesionEstudio = React.memo(function TarjetaSesionEstudio({
  sesion,
  nombreMateria = 'Sin materia',
  categoriaMateria = 'Personal',
  mostrarFecha = false,
  fechaFormateada = '',
  onPress,
}) {
  const scale = useSharedValue(1);

  const handlePressIn = () => {
    scale.value = withSpring(0.97, CONFIG_RESORTE);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1.0, CONFIG_RESORTE);
  };

  const estiloAnimado = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    vibrarSeleccionBascula();
    if (typeof onPress === 'function') {
      onPress(sesion);
    }
  };

  // Spec 100: sin comprensión indicada no se pinta la insignia (nunca cae en «Bien»).
  const estiloComprension = ESTILOS_COMPRENSION[sesion.comprension] || null;

  const esEscuela = categoriaMateria === 'Escuela';

  return (
    <Animated.View style={[styles.contenedorAnimado, estiloAnimado]}>
      <Tocable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
        style={styles.tarjeta}
        accessibilityRole="button"
        accessibilityLabel={`Sesión de ${nombreMateria}, tema: ${sesion.tema}, duración: ${sesion.minutos} minutos`}
      >
        {/* Cabecera: Materia, Categoría y Fecha opcional */}
        <View style={styles.filaCabecera}>
          <View style={styles.bloqueMateria}>
            <Text style={styles.nombreMateria} numberOfLines={1}>
              {nombreMateria}
            </Text>
            <View
              style={[
                styles.badgeCategoria,
                esEscuela ? styles.badgeEscuela : styles.badgePersonal,
              ]}
            >
              <Feather
                name={esEscuela ? 'book' : 'compass'}
                size={9}
                color={esEscuela ? TOKENS.colors.textPrimary : TOKENS.colors.textSecondary}
                style={styles.iconoCategoria}
              />
              <Text
                style={[
                  styles.textoBadgeCategoria,
                  { color: esEscuela ? TOKENS.colors.textPrimary : TOKENS.colors.textSecondary },
                ]}
              >
                {categoriaMateria}
              </Text>
            </View>
          </View>

          {mostrarFecha && (fechaFormateada || sesion.fecha) ? (
            <View style={styles.badgeFecha}>
              <Feather
                name="calendar"
                size={10}
                color={TOKENS.colors.textSecondary}
                style={styles.iconoFecha}
              />
              <Text style={styles.textoBadgeFecha}>
                {fechaFormateada || sesion.fecha}
              </Text>
            </View>
          ) : (
            <Feather
              name="chevron-right"
              size={16}
              color={TOKENS.colors.textMuted}
            />
          )}
        </View>

        {/* Tema */}
        <Text style={styles.tema} numberOfLines={2}>
          {sesion.tema}
        </Text>

        {/* Metadatos: Comprensión y Minutos */}
        <View style={styles.filaMetadatos}>
          {estiloComprension ? (
            <View
              style={[
                styles.badgeComprension,
                {
                  backgroundColor: estiloComprension.bg,
                  borderColor: estiloComprension.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.textoBadgeComprension,
                  { color: estiloComprension.text },
                ]}
              >
                {sesion.comprension}
              </Text>
            </View>
          ) : null}

          <View style={styles.chipDato}>
            <Feather
              name="clock"
              size={12}
              color={TOKENS.colors.textSecondary}
              style={styles.iconoDato}
            />
            <Text style={styles.textoDato}>{sesion.minutos} min</Text>
          </View>
        </View>
      </Tocable>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  contenedorAnimado: {
    marginBottom: TOKENS.spacing.sm,
  },
  tarjeta: {
    backgroundColor: TOKENS.colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    padding: TOKENS.spacing.md,
    minHeight: TOKENS.touchTarget.minHeight,
  },
  // Spec 179 (R3): con letra grande la fecha baja a otra línea en vez de cortar la categoría.
  filaCabecera: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: TOKENS.spacing.xs,
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: TOKENS.spacing.xs,
  },
  bloqueMateria: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: TOKENS.spacing.sm,
  },
  nombreMateria: {
    fontSize: TOKENS.fontSize.md,
    fontWeight: '700',
    letterSpacing: -0.2,
    color: TOKENS.colors.textPrimary,
    marginRight: 8,
    flexShrink: 1,
  },
  badgeCategoria: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: TOKENS.radii.xs,
    borderWidth: 1,
  },
  badgeEscuela: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderColor: TOKENS.colors.borderStrong,
  },
  badgePersonal: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderColor: TOKENS.colors.borderDefault,
  },
  iconoCategoria: {
    marginRight: 4,
  },
  textoBadgeCategoria: {
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
  },
  badgeFecha: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.xs,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderSubtle,
  },
  iconoFecha: {
    marginRight: 4,
  },
  textoBadgeFecha: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
  },
  tema: {
    fontSize: TOKENS.fontSize.md,
    fontWeight: '600',
    color: TOKENS.colors.textPrimary,
    lineHeight: 19,
    marginBottom: TOKENS.spacing.sm,
  },
  filaMetadatos: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.sm,
  },
  badgeComprension: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: TOKENS.radii.xs,
    borderWidth: 1,
  },
  textoBadgeComprension: {
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  chipDato: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.surfaceElevated,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: TOKENS.radii.xs,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderSubtle,
  },
  iconoDato: {
    marginRight: 5,
  },
  textoDato: {
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    color: TOKENS.colors.textPrimary,
  },
});

export default TarjetaSesionEstudio;
