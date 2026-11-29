/**
 * Render de "renderPasoNombre" (Spec 050: una pregunta por pantalla). ctx se rellena en el componente antes de renderizar.
 * Contenido repartido sin cambios desde el antiguo paso de identidad (Spec 022).
 */
import Animated from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { Keyboard, Pressable, View } from 'react-native';
import { Text, TextInput } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import { styles } from './estilos';
import { vibrarSeleccionBascula } from '../../services/haptics';

export const crearRenderPasoNombre = (ctx) => (...args) => {
  const { bloque1AnimStyle, errorValidacion, focoNombre, nombre, ponerTituloPaso, setErrorValidacion, setFocoNombre, setNombre } = ctx;
  const renderPasoNombre = () => (
      <View style={styles.stepBlocksContainer}>
        <Animated.View style={[styles.stepBlock, bloque1AnimStyle]}>
          <Text style={styles.stepKicker}>NOMBRE</Text>
          <Text ref={ponerTituloPaso} accessibilityRole="header" aria-level={2} style={styles.stepTitle}>¿Cómo te llamas?</Text>
          <Text style={styles.stepSubtitle}>
            Así te saludará la app. Puedes dejarlo en blanco.
          </Text>
  
          <View style={styles.inputSectionCard}>
            <View style={styles.inputHeaderRow}>
              <Text style={styles.fieldLabel}>NOMBRE O ALIAS (OPCIONAL)</Text>
              <Text style={styles.charCountText}>
                {`${String(nombre || '').replace(/[\r\n]+/g, ' ').trim().length}/40`}
              </Text>
            </View>
  
            <View
              style={[
                styles.textInputWrapper,
                focoNombre && styles.textInputWrapperFocused,
              ]}
            >
              <Feather
                name="user"
                size={16}
                color={
                  focoNombre ? TOKENS.colors.textPrimary : TOKENS.colors.textSecondary
                }
              />
              <TextInput
                accessibilityLabel="Nombre o alias, opcional"
                value={nombre}
                onChangeText={(txt) => {
                  setNombre(String(txt || '').replace(/[\r\n]+/g, ' ').slice(0, 40));
                  if (errorValidacion) setErrorValidacion('');
                }}
                onFocus={() => setFocoNombre(true)}
                onBlur={() => setFocoNombre(false)}
                placeholder="Ej. Alex, Ian, Atleta..."
                placeholderTextColor={TOKENS.colors.textMuted}
                maxLength={40}
                returnKeyType="done"
                onSubmitEditing={() => Keyboard.dismiss()}
                style={styles.textInputField}
              />
              {nombre.length > 0 && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Limpiar nombre"
                  onPress={() => {
                    vibrarSeleccionBascula();
                    setNombre('');
                  }}
                  hitSlop={10}
                  style={styles.clearInputBtn}
                >
                  <Feather name="x-circle" size={16} color={TOKENS.colors.textSecondary} />
                </Pressable>
              )}
            </View>
          </View>
        </Animated.View>
      </View>
    );
  return renderPasoNombre(...args);
};
