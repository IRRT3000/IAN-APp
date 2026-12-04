/**
 * Render de "renderPaso3Antiguedad". ctx se rellena en el componente antes de renderizar.
 * Extraído de OnboardingBienvenidaModal.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 * Spec 095: día, mes y año de inicio se teclean (los +/− quedan como apoyo); sin fecha, «—».
 */
import Animated from 'react-native-reanimated';
import { BotonInteractivo, MESES_CORTOS, formatearFechaLegible } from './base';
import { Feather } from '@expo/vector-icons';
import { TOKENS } from '../../theme/tokens';
import { StyleSheet, View } from 'react-native';
import { Text } from '../base/Texto';
import Pulsable from '../base/Pulsable';
import { styles } from './estilos';
import CampoNumeroAlta, { PLACEHOLDER_FECHA } from './CampoNumeroAlta';

export const crearRenderPaso3Antiguedad = (ctx) => (...args) => {
  const { modoEdicion, seleccionarNoEntreno, ajustarAnioInicio, ajustarDiaInicio, ajustarMesInicio, anioInicio, bloque1AnimStyle, bloque2AnimStyle, bloque3AnimStyle, cambiarCampo, diaInicio, erroresCampos, esFechaInicioHoy, fechaInicioEntrenoEfectiva, mesInicio, nivelExperienciaIA, ponerTituloPaso, registrarCampo, resumenTiempoEntreno, seleccionarEmpeceHoy, timelineAnimStyle } = ctx;
  const campo = (clave, etiqueta, valor, maxLength, placeholder) => (
    <CampoNumeroAlta
      accessibilityLabel={etiqueta}
      placeholder={placeholder}
      valor={valor}
      onCambiar={(v) => cambiarCampo(clave, v)}
      maxLength={maxLength}
      invalido={Boolean(erroresCampos?.[clave])}
      refEntrada={(nodo) => {
        registrarCampo?.(clave, nodo);
      }}
    />
  );
  const renderPaso3Antiguedad = () => (
      <View style={styles.stepBlocksContainer}>
        {/* Bloque 1: Encabezado + Botón Rápido "Empecé hoy (Usar fecha actual)" */}
        <Animated.View style={[styles.stepBlock, bloque1AnimStyle]}>
          <Text style={styles.stepKicker}>Experiencia</Text>
          <Text ref={ponerTituloPaso} accessibilityRole="header" aria-level={2} style={styles.stepTitle}>¿Desde cuándo entrenas?</Text>
          <Text style={styles.stepSubtitle}>
            Selecciona el día, mes y año en que comenzaste a entrenar para que tu
            antigüedad avance día a día con exactitud.
          </Text>
  
          <BotonInteractivo
            accessibilityLabel="Empecé hoy (Usar fecha actual)"
            onPress={seleccionarEmpeceHoy}
            style={[
              styles.startedTodayButton,
              esFechaInicioHoy && styles.startedTodayButtonActive,
            ]}
          >
            <Feather
              name={esFechaInicioHoy ? 'check-circle' : 'calendar'}
              size={18}
              color={
                esFechaInicioHoy
                  ? TOKENS.colors.textInverse
                  : TOKENS.colors.textPrimary
              }
            />
            <Text
              style={[
                styles.startedTodayButtonText,
                esFechaInicioHoy && styles.startedTodayButtonTextActive,
              ]}
            >
              Empecé hoy (Usar fecha actual)
            </Text>
          </BotonInteractivo>

          {/* Spec 123 (RF-5): solo en el alta nueva. Pone la fecha de hoy, aplica «Solo cuidar mi salud» y avanza. */}
          {!modoEdicion && typeof seleccionarNoEntreno === 'function' ? (
            <Pulsable
              accessibilityRole="button"
              accessibilityLabel="No entreno: solo quiero cuidar mi salud"
              onPress={seleccionarNoEntreno}
              style={estilosNoEntreno.enlace}
              testID="enlace-no-entreno"
            >
              <Text style={estilosNoEntreno.texto}>No entreno: solo quiero cuidar mi salud</Text>
            </Pulsable>
          ) : null}
        </Animated.View>
  
        {/* Bloque 2: Selector Táctil de 3 Columnas (DÍA, MES, AÑO) */}
        <Animated.View style={[styles.stepBlock, bloque2AnimStyle]}>
          <View style={styles.sectionHeaderSpread}>
            <Text style={styles.fieldLabel}>Fecha de inicio</Text>
            <Text style={styles.fieldSubtleHint}>
              {formatearFechaLegible(fechaInicioEntrenoEfectiva)}
            </Text>
          </View>
  
          <View style={styles.dateSpinnersGrid}>
            {/* Columna Día */}
            <View style={styles.dateSpinnerColumn}>
              <Text style={styles.spinnerColLabel}>Día</Text>
              <BotonInteractivo
                accessibilityLabel="Aumentar día de inicio"
                onPress={() => ajustarDiaInicio(1)}
                scaleDown={0.93}
                style={styles.spinnerTouchBtn}
              >
                <Feather name="plus" size={18} color={TOKENS.colors.textPrimary} />
              </BotonInteractivo>
              <View style={styles.spinnerValueBox}>
                {campo('diaInicio', 'Día de inicio', diaInicio, 2, PLACEHOLDER_FECHA.dia)}
                {/* Spec 306 (CA-5): línea vacía como la del mes, para alinear − y + en las tres columnas. */}
                <Text style={styles.spinnerSubNumber}>{''}</Text>
              </View>
              <BotonInteractivo
                accessibilityLabel="Disminuir día de inicio"
                onPress={() => ajustarDiaInicio(-1)}
                scaleDown={0.93}
                style={styles.spinnerTouchBtn}
              >
                <Feather name="minus" size={18} color={TOKENS.colors.textPrimary} />
              </BotonInteractivo>
            </View>
  
            {/* Columna Mes */}
            <View style={styles.dateSpinnerColumn}>
              <Text style={styles.spinnerColLabel}>Mes</Text>
              <BotonInteractivo
                accessibilityLabel="Aumentar mes de inicio"
                onPress={() => ajustarMesInicio(1)}
                scaleDown={0.93}
                style={styles.spinnerTouchBtn}
              >
                <Feather name="plus" size={18} color={TOKENS.colors.textPrimary} />
              </BotonInteractivo>
              <View style={styles.spinnerValueBox}>
                {campo('mesInicio', 'Mes de inicio', mesInicio, 2, PLACEHOLDER_FECHA.mes)}
                <Text style={styles.spinnerSubNumber}>
                  {MESES_CORTOS[mesInicio - 1] || ''}
                </Text>
              </View>
              <BotonInteractivo
                accessibilityLabel="Disminuir mes de inicio"
                onPress={() => ajustarMesInicio(-1)}
                scaleDown={0.93}
                style={styles.spinnerTouchBtn}
              >
                <Feather name="minus" size={18} color={TOKENS.colors.textPrimary} />
              </BotonInteractivo>
            </View>
  
            {/* Columna Año */}
            <View style={styles.dateSpinnerColumn}>
              <Text style={styles.spinnerColLabel}>Año</Text>
              <BotonInteractivo
                accessibilityLabel="Aumentar año de inicio"
                onPress={() => ajustarAnioInicio(1)}
                scaleDown={0.93}
                style={styles.spinnerTouchBtn}
              >
                <Feather name="plus" size={18} color={TOKENS.colors.textPrimary} />
              </BotonInteractivo>
              <View style={styles.spinnerValueBox}>
                {campo('anioInicio', 'Año de inicio', anioInicio, 4, PLACEHOLDER_FECHA.anio)}
                <Text style={styles.spinnerSubNumber}>{''}</Text>
              </View>
              <BotonInteractivo
                accessibilityLabel="Disminuir año de inicio"
                onPress={() => ajustarAnioInicio(-1)}
                scaleDown={0.93}
                style={styles.spinnerTouchBtn}
              >
                <Feather name="minus" size={18} color={TOKENS.colors.textPrimary} />
              </BotonInteractivo>
            </View>
          </View>
        </Animated.View>
  
        {/* Bloque 3: Tarjeta de Línea de Tiempo en Vivo Protagonista */}
        {/* Spec 267 (CA-9): sin fecha elegida no hay tarjeta (ni «Recién iniciado»). */}
        {fechaInicioEntrenoEfectiva ? (
          <Animated.View
            style={[styles.stepBlock, bloque3AnimStyle, timelineAnimStyle]}
          >
            <View style={styles.timelineLiveCard}>
              <View style={styles.timelineHeaderRow}>
                <Text style={styles.timelineKickerLabel}>Tiempo entrenando</Text>
                <View style={styles.timelineBadgePill}>
                  <Feather name="clock" size={12} color={TOKENS.colors.textInverse} />
                  <Text style={styles.timelineBadgePillText}>
                    {`INICIO: ${formatearFechaLegible(fechaInicioEntrenoEfectiva)}`}
                  </Text>
                </View>
              </View>
  
              <Text style={styles.timelineHeroDuration}>
                {resumenTiempoEntreno.texto}
              </Text>
  
              <View style={styles.timelineCalibrationDivider} />
  
              <Text style={styles.timelineLevelTitle}>{nivelExperienciaIA.nivel}</Text>
              {nivelExperienciaIA.detalle ? <Text style={styles.timelineLevelDesc}>{nivelExperienciaIA.detalle}</Text> : null}
            </View>
          </Animated.View>
        ) : null}
      </View>
    );
  return renderPaso3Antiguedad(...args);
};

const estilosNoEntreno = StyleSheet.create({
  enlace: {
    minHeight: TOKENS.touchTarget.minSize,
    justifyContent: 'center',
    alignSelf: 'stretch',
    marginTop: TOKENS.spacing.sm,
  },
  texto: {
    ...TOKENS.typography.callout,
    fontWeight: '600',
    color: TOKENS.colors.textPrimary,
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
});
