/**
 * Render de "renderPasoSexo" (Spec 050: una pregunta por pantalla). ctx se rellena en el componente antes de renderizar.
 * Contenido repartido sin cambios desde el antiguo paso de identidad (Spec 022).
 */
import Animated from 'react-native-reanimated';
import { BotonInteractivo } from './base';
import { Feather } from '@expo/vector-icons';
import { View } from 'react-native';
import { Text } from '../base/Texto';
import { SEXOS_PERFIL_VALIDOS } from '../../services/storage';
import { TOKENS } from '../../theme/tokens';
import { styles } from './estilos';

export const crearRenderPasoSexo = (ctx) => (...args) => {
  const { bioBannerAnimStyle, bloque1AnimStyle, bloque2AnimStyle, ponerTituloPaso, seleccionarSexo, sexo } = ctx;
  const renderPasoSexo = () => (
      <View style={styles.stepBlocksContainer}>
        <Animated.View style={[styles.stepBlock, bloque1AnimStyle]}>
          <Text style={styles.stepKicker}>Sexo</Text>
          <Text ref={ponerTituloPaso} accessibilityRole="header" aria-level={2} style={styles.stepTitle}>¿Cuál es tu sexo?</Text>
          <Text style={styles.stepSubtitle}>
            Lo necesitamos para estimar cuántas calorías gastas.
          </Text>
  
          <View style={styles.sexCardsRow} accessibilityRole="radiogroup" accessibilityLabel="Sexo">
            {SEXOS_PERFIL_VALIDOS.map((opcionSexo) => {
              const activo = sexo === opcionSexo;
              return (
                <View key={opcionSexo} style={styles.sexCardFlex}>
                  <BotonInteractivo
                    seleccionado={activo}
                    accessibilityRole="radio"
                    accessibilityLabel={`Seleccionar ${opcionSexo}`}
                    onPress={() => seleccionarSexo(opcionSexo)}
                    style={[styles.sexCard, activo && styles.sexCardActive]}
                  >
                    <View style={styles.sexCardTopRow}>
                      <View
                        style={[
                          styles.sexCardIconCircle,
                          activo && styles.sexCardIconCircleActive,
                        ]}
                      >
                        <Feather
                          name={opcionSexo === 'Hombre' ? 'shield' : 'award'}
                          size={16}
                          color={
                            activo
                              ? TOKENS.colors.textPrimary
                              : TOKENS.colors.textSecondary
                          }
                        />
                      </View>
                      {activo && (
                        <Feather
                          name="check-circle"
                          size={16}
                          color={TOKENS.colors.textInverse}
                        />
                      )}
                    </View>
                    <Text style={[styles.sexCardTitle, activo && styles.sexCardTitleActive]}>
                      {opcionSexo}
                    </Text>
                    <Text style={[styles.sexCardMeta, activo && styles.sexCardMetaActive]}>
                      Para estimar tus calorías
                    </Text>
                  </BotonInteractivo>
                </View>
              );
            })}
          </View>
  
        </Animated.View>
  
        <Animated.View style={[styles.stepBlock, bloque2AnimStyle]}>
          <Animated.View style={[styles.bioCalibrationBanner, bioBannerAnimStyle]}>
            <Feather name="sliders" size={14} color={TOKENS.colors.textPrimary} />
            <View style={styles.bioCalibrationTextCol}>
              <Text style={styles.bioCalibrationTag}>
                PARA TU META DE CALORÍAS
              </Text>
              <Text style={styles.bioCalibrationDesc}>
                Se usa solo para estimar tu gasto de calorías.
              </Text>
            </View>
          </Animated.View>
        </Animated.View>
      </View>
    );
  return renderPasoSexo(...args);
};
