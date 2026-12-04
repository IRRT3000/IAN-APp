/**
 * Render de "renderEscenaCelebracion". ctx se rellena en el componente antes de renderizar.
 * Extraído sin cambios de OnboardingBienvenidaModal.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 */
import Animated from 'react-native-reanimated';
import { BotonInteractivo, formatearFechaLegible, PASO_EXPERIENCIA } from './base';
import { Feather } from '@expo/vector-icons';
import { ScrollView, View } from 'react-native';
import { Text } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import { ICONOS } from '../../theme/iconos';
import { calcularEdadExacta, calcularTiempoEntrenando } from '../../services/storage';
import { styles } from './estilos';
import { formatearDecimal } from '../../utils/formatoNumero';
import { etiquetaObjetivo } from '../../utils/textosObjetivo';

export const crearRenderEscenaCelebracion = (ctx) => (...args) => {
  const { sinEntreno = false, flujo = [], celebCheckAnimStyle, celebCtaAnimStyle, celebHeaderAnimStyle, celebRingAnimStyle, estaturaCm, ponerTituloPaso, fechaInicioEntrenoEfectiva, fechaNacimientoYYYYMMDD, handleFinalizarCelebracion, insets, modoEdicion, nombre, objetivo, pItem1Style, pItem2Style, pItem3Style, pItem4Style, pItem5Style, pItem6Style, pasaporteCardBorderStyle, perfilConsolidado, pesoInicialKg, sexo } = ctx;
  const renderEscenaCelebracion = () => {
      const nombreSanitizado = String(nombre || '')
        .replace(/[\r\n]+/g, ' ')
        .trim()
        .slice(0, 40);
      // Spec 095 (M2): sin dato, `null` (se muestra «—»).
      const alturaRedondeada = typeof estaturaCm === 'number' ? Math.round(estaturaCm) : null;
      const pesoRedondeado = typeof pesoInicialKg === 'number' ? Number(pesoInicialKg.toFixed(1)) : null;
  
      const perfilFinal = perfilConsolidado || {
        nombre: nombreSanitizado,
        sexo,
        fechaNacimiento: fechaNacimientoYYYYMMDD,
        alturaCm: alturaRedondeada,
        estaturaCm: alturaRedondeada,
        pesoKgBase: pesoRedondeado,
        pesoInicialKg: pesoRedondeado,
        fechaInicioEntreno: fechaInicioEntrenoEfectiva,
        objetivo,
      };
  
      const edadFinal =
        calcularEdadExacta(new Date(), perfilFinal.fechaNacimiento)?.anios ?? null;
      const tiempoFinal = calcularTiempoEntrenando(
        new Date(),
        perfilFinal.fechaInicioEntreno
      );
      const estaturaMostrada =
        perfilFinal.alturaCm ?? perfilFinal.estaturaCm ?? estaturaCm ?? '—';
      const pesoBaseNumero = Number(
        perfilFinal.pesoKgBase ?? perfilFinal.pesoInicialKg ?? pesoInicialKg
      );
      // Spec 106 (RF-6): coma decimal y sin ceros sobrantes.
      const pesoBaseMostrado = pesoBaseNumero > 0 ? formatearDecimal(pesoBaseNumero) : '—';
      // Spec 262 (CA-8): el alta corta no pregunta la experiencia; sin ese dato la fila no aparece.
      const experienciaPreguntada = sinEntreno || flujo.includes(PASO_EXPERIENCIA);
  
      return (
        <View style={styles.fullSceneContainer}>
          <ScrollView
            contentContainerStyle={[
              styles.celebrationScrollContent,
              { paddingTop: insets.headerPaddingTop + 16, paddingBottom: 28 },
            ]}
            showsVerticalScrollIndicator={false}
          >
            {/* Doble Anillo Geométrico Concéntrico + Check Central */}
            <View style={styles.celebEmblemContainer}>
              <Animated.View style={[styles.celebOuterRing, celebRingAnimStyle]} />
              <Animated.View style={[styles.celebInnerCircle, celebCheckAnimStyle]}>
                <Feather name="check" size={28} color={TOKENS.colors.textInverse} />
              </Animated.View>
            </View>
  
            <Animated.View style={[styles.celebHeaderBlock, celebHeaderAnimStyle]}>
              <View style={styles.whitePillBadge}>
                <Text style={styles.whitePillBadgeText}>
                  Tu perfil
                </Text>
              </View>
              <Text ref={ponerTituloPaso} accessibilityRole="header" aria-level={2} style={styles.celebMainTitle}>Perfil listo</Text>
              <Text style={styles.celebSubtitle}>
                Ya puedes registrar entrenos, comidas y tu peso. Tu meta de calorías está
                calculada.
              </Text>
            </Animated.View>
  
            {/* Tarjeta Pasaporte Biométrico con Destello de Borde y 6 Indicadores en Cascada */}
            <Animated.View
              style={[styles.passportCard, pasaporteCardBorderStyle]}
            >
              <View style={styles.passportTopHeader}>
                {/* Spec 312 (CA-8e): el nombre largo salta de línea en vez de cortarse en el borde. */}
                <View style={styles.passportOwnerBlock}>
                  <Text style={styles.passportSerialLabel}>
                    IXN · PERFIL
                  </Text>
                  <Text style={styles.passportOwnerName}>
                    {perfilFinal.nombre || 'Atleta'}
                  </Text>
                </View>
                <View style={styles.passportStatusBadge}>
                  <Feather name="shield" size={12} color={TOKENS.colors.textPrimary} />
                  <Text style={styles.passportStatusText}>Activo</Text>
                </View>
              </View>
  
              <View style={styles.passportGrid}>
                <Animated.View style={[styles.passportCell, pItem1Style]}>
                  <Text style={styles.passportCellLabel}>Identidad</Text>
                  <Text style={styles.passportCellValue}>
                    {`${perfilFinal.nombre || 'Atleta'} · ${perfilFinal.sexo}`}
                  </Text>
                </Animated.View>
  
                <Animated.View style={[styles.passportCell, pItem2Style]}>
                  <Text style={styles.passportCellLabel}>Edad exacta</Text>
                  <Text style={styles.passportCellValue}>
                    {`${edadFinal !== null ? edadFinal : '--'} años`}
                  </Text>
                  <Text style={styles.passportCellSub}>
                    {formatearFechaLegible(perfilFinal.fechaNacimiento)}
                  </Text>
                </Animated.View>
  
                <Animated.View style={[styles.passportCell, pItem3Style]}>
                  <Text style={styles.passportCellLabel}>Estatura</Text>
                  <Text style={styles.passportCellValue}>
                    {`${estaturaMostrada} cm`}
                  </Text>
                </Animated.View>
  
                <Animated.View style={[styles.passportCell, pItem4Style]}>
                  <Text style={styles.passportCellLabel}>Peso al empezar</Text>
                  <Text style={styles.passportCellValue}>
                    {`${pesoBaseMostrado} kg`}
                  </Text>
                </Animated.View>
  
                {experienciaPreguntada ? (
                  <Animated.View style={[styles.passportCell, pItem5Style]}>
                    <Text style={styles.passportCellLabel}>Experiencia</Text>
                    <Text style={styles.passportCellValue}>
                      {/* Spec 172 (CA-3): con «No entreno», «Empiezas ahora» como en Ajustes. */}
                      {sinEntreno ? 'Empiezas ahora' : tiempoFinal?.texto || 'Recién iniciado'}
                    </Text>
                    {/* Spec 123: con «No entreno» la fecha es la de hoy y no se muestra «Desde …». */}
                    {sinEntreno ? null : (
                      <Text style={styles.passportCellSub}>
                        {`Desde ${formatearFechaLegible(perfilFinal.fechaInicioEntreno)}`}
                      </Text>
                    )}
                  </Animated.View>
                ) : null}
  
                <Animated.View style={[styles.passportCell, pItem6Style]}>
                  <Text style={styles.passportCellLabel}>Objetivo</Text>
                  <Text style={styles.passportCellValue}>{etiquetaObjetivo(perfilFinal.objetivo)}</Text>
                </Animated.View>
              </View>
  
              <View style={styles.passportFooter}>
                <Feather name={ICONOS.guardar} size={13} color={TOKENS.colors.textSecondary} />
                <Text style={styles.passportFooterText}>
                  Perfil guardado en este teléfono
                </Text>
              </View>
            </Animated.View>
          </ScrollView>
  
          <Animated.View
            style={[
              styles.bottomCtaBar,
              { paddingBottom: Math.max(insets.bottom, 16) },
              celebCtaAnimStyle,
            ]}
          >
            <BotonInteractivo
              accessibilityLabel={
                modoEdicion
                  ? 'Guardar y volver'
                  : 'Entrar a IXN'
              }
              onPress={handleFinalizarCelebracion}
              style={styles.primaryCtaButton}
            >
              <Text style={styles.primaryCtaText}>
                {modoEdicion
                  ? 'Guardar y volver'
                  : 'Entrar a IXN'}
              </Text>
              <Feather name="check" size={18} color={TOKENS.colors.textInverse} />
            </BotonInteractivo>
          </Animated.View>
        </View>
      );
    };
  return renderEscenaCelebracion(...args);
};
