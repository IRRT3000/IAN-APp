/**
 * Render de "renderPasoNacimiento" (Spec 050: una pregunta por pantalla). ctx se rellena en el componente antes de renderizar.
 * Contenido repartido sin cambios desde el antiguo paso de identidad (Spec 022).
 */
import Animated from 'react-native-reanimated';
import { BotonInteractivo, MESES_CORTOS, formatearFechaLegible } from './base';
import { Feather } from '@expo/vector-icons';
import { View } from 'react-native';
import { Text } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import { styles } from './estilos';

export const crearRenderPasoNacimiento = (ctx) => (...args) => {
  const { ajustarAnioNacimiento, ajustarDiaNacimiento, ajustarMesNacimiento, anioNac, bloque1AnimStyle, bloque2AnimStyle, diaSeguro, edadBadgeAnimStyle, edadCalculada, fechaNacimientoYYYYMMDD, mesNac } = ctx;
  const renderPasoNacimiento = () => (
      <View style={styles.stepBlocksContainer}>
        <Animated.View style={[styles.stepBlock, bloque1AnimStyle]}>
          <Text style={styles.stepKicker}>FECHA DE NACIMIENTO</Text>
          <Text style={styles.stepTitle}>¿Cuándo naciste?</Text>
          <Text style={styles.stepSubtitle}>
            Con tu edad se ajusta tu meta de calorías.
          </Text>
  
          <View style={styles.sectionHeaderSpread}>
            <Text style={styles.fieldLabel}>FECHA ELEGIDA</Text>
            <Text style={styles.fieldSubtleHint}>
              {formatearFechaLegible(fechaNacimientoYYYYMMDD)}
            </Text>
          </View>
  
          <View style={styles.dateSpinnersGrid}>
            {/* Columna Día */}
            <View style={styles.dateSpinnerColumn}>
              <Text style={styles.spinnerColLabel}>DÍA</Text>
              <BotonInteractivo
                accessibilityLabel="Aumentar día"
                onPress={() => ajustarDiaNacimiento(1)}
                scaleDown={0.93}
                style={styles.spinnerTouchBtn}
              >
                <Feather name="plus" size={18} color={TOKENS.colors.textPrimary} />
              </BotonInteractivo>
              <View style={styles.spinnerValueBox}>
                <Text style={styles.spinnerValueText}>
                  {String(diaSeguro).padStart(2, '0')}
                </Text>
              </View>
              <BotonInteractivo
                accessibilityLabel="Disminuir día"
                onPress={() => ajustarDiaNacimiento(-1)}
                scaleDown={0.93}
                style={styles.spinnerTouchBtn}
              >
                <Feather name="minus" size={18} color={TOKENS.colors.textPrimary} />
              </BotonInteractivo>
            </View>
  
            {/* Columna Mes */}
            <View style={styles.dateSpinnerColumn}>
              <Text style={styles.spinnerColLabel}>MES</Text>
              <BotonInteractivo
                accessibilityLabel="Aumentar mes"
                onPress={() => ajustarMesNacimiento(1)}
                scaleDown={0.93}
                style={styles.spinnerTouchBtn}
              >
                <Feather name="plus" size={18} color={TOKENS.colors.textPrimary} />
              </BotonInteractivo>
              <View style={styles.spinnerValueBox}>
                <Text style={styles.spinnerValueText}>
                  {MESES_CORTOS[mesNac - 1] || 'ENE'}
                </Text>
                <Text style={styles.spinnerSubNumber}>
                  {String(mesNac).padStart(2, '0')}
                </Text>
              </View>
              <BotonInteractivo
                accessibilityLabel="Disminuir mes"
                onPress={() => ajustarMesNacimiento(-1)}
                scaleDown={0.93}
                style={styles.spinnerTouchBtn}
              >
                <Feather name="minus" size={18} color={TOKENS.colors.textPrimary} />
              </BotonInteractivo>
            </View>
  
            {/* Columna Año */}
            <View style={styles.dateSpinnerColumn}>
              <Text style={styles.spinnerColLabel}>AÑO</Text>
              <BotonInteractivo
                accessibilityLabel="Aumentar año"
                onPress={() => ajustarAnioNacimiento(1)}
                scaleDown={0.93}
                style={styles.spinnerTouchBtn}
              >
                <Feather name="plus" size={18} color={TOKENS.colors.textPrimary} />
              </BotonInteractivo>
              <View style={styles.spinnerValueBox}>
                <Text style={styles.spinnerValueText}>{String(anioNac)}</Text>
              </View>
              <BotonInteractivo
                accessibilityLabel="Disminuir año"
                onPress={() => ajustarAnioNacimiento(-1)}
                scaleDown={0.93}
                style={styles.spinnerTouchBtn}
              >
                <Feather name="minus" size={18} color={TOKENS.colors.textPrimary} />
              </BotonInteractivo>
            </View>
          </View>
  
        </Animated.View>
  
        <Animated.View style={[styles.stepBlock, bloque2AnimStyle]}>
          <Animated.View style={[styles.liveAgePanel, edadBadgeAnimStyle]}>
            <View style={styles.liveAgeLeft}>
              <Text style={styles.liveAgeLabel}>TU EDAD</Text>
              <Text style={styles.liveAgeSub}>
                Se actualiza automáticamente cada cumpleaños
              </Text>
            </View>
            <View style={styles.liveAgeBadge}>
              <Text style={styles.liveAgeValueText}>
                {`${edadCalculada !== null ? edadCalculada : '--'} AÑOS`}
              </Text>
            </View>
          </Animated.View>
        </Animated.View>
      </View>
    );
  return renderPasoNacimiento(...args);
};
