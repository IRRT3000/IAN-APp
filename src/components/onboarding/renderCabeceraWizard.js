/**
 * Render de "renderCabeceraWizard". ctx se rellena en el componente antes de renderizar.
 * Extraído sin cambios de OnboardingBienvenidaModal.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 */
import { BotonInteractivo, esPreguntaDeMeta } from './base';
import BarraPasos from './BarraPasos';
import { Feather } from '@expo/vector-icons';
import { Keyboard, View } from 'react-native';
import { Text } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import { styles } from './estilos';
import { vibrarInicioPresionBorrado } from '../../services/haptics';

export const crearRenderCabeceraWizard = (ctx) => (...args) => {
  const { escena, flujo, handleRetrocederPaso, insets, modo, modoEdicion, onCerrar, pedirCierre, saltarOnboarding, saltarPregunta } = ctx;
  const renderCabeceraWizard = () => {
      // Spec 069: posición y total según el flujo (11 o 12 pasos, o los del modo metas).
      const posicion = flujo.indexOf(escena) + 1;
      const total = flujo.length;
      const modoMetas = modo === 'metas';
      const conCerrar = (modoEdicion || modoMetas) && onCerrar;
      const mostrarBotonAtras = !(modoEdicion || modoMetas) || posicion > 1;
      const saltaPregunta = esPreguntaDeMeta(escena);
      return (
        <View style={[styles.wizardHeader, { paddingTop: insets.headerPaddingTop }]}>
          <View style={styles.wizardTopRow}>
            {mostrarBotonAtras ? (
              <BotonInteractivo
                accessibilityLabel="Atrás"
                onPress={handleRetrocederPaso}
                scaleDown={0.92}
                style={styles.headerIconBtn}
              >
                <Feather name="chevron-left" size={20} color={TOKENS.colors.textPrimary} />
              </BotonInteractivo>
            ) : (
              <View style={styles.headerIconSpacer} />
            )}
  
            <View
              style={styles.wizardStepCounterBox}
              accessible
              // Spec 312 (CA-8d): vuelve el total («Paso N de M»), el del flujo actual (Spec 172 lo había quitado
              // porque cambia según las respuestas; los testers pidieron saber cuánto falta).
              accessibilityLabel={`Paso ${posicion} de ${total}`}
            >
              <Text style={styles.wizardStepCategory}>
                {modoMetas ? 'Tus metas' : modoEdicion ? 'Editar perfil' : 'Primeros pasos'}
              </Text>
              <Text style={styles.wizardStepCounterText}>
                {`Paso ${posicion} de ${total}`}
              </Text>
            </View>
  
            {conCerrar ? (
              <BotonInteractivo
                accessibilityLabel="Cerrar"
                onPress={() => {
                  vibrarInicioPresionBorrado();
                  Keyboard.dismiss();
                  // Spec 107 (RF-1): con cambios sin guardar, pregunta antes de cerrar.
                  (pedirCierre || onCerrar)();
                }}
                scaleDown={0.92}
                style={styles.headerIconBtn}
              >
                <Feather name="x" size={18} color={TOKENS.colors.textPrimary} />
              </BotonInteractivo>
            ) : !modoEdicion ? (
              <BotonInteractivo
                // Spec 244: fuera de las metas no se salta la pregunta sino el alta entera, y se puede seguir después.
                accessibilityLabel={saltaPregunta ? 'Saltar esta pregunta' : 'Terminar el alta más tarde'}
                onPress={saltaPregunta ? saltarPregunta : saltarOnboarding}
                scaleDown={0.95}
                style={styles.headerSkipBtn}
              >
                <Text style={styles.headerSkipText}>{saltaPregunta ? 'Saltar' : 'Más tarde'}</Text>
              </BotonInteractivo>
            ) : (
              <View style={styles.headerIconSpacer} />
            )}
          </View>
  
          <BarraPasos total={total} actual={posicion} />
        </View>
      );
    };
  return renderCabeceraWizard(...args);
};
