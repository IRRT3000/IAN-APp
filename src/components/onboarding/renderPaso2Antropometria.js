/**
 * Render de "renderPaso2Antropometria". ctx se rellena en el componente antes de renderizar.
 * Extraído de OnboardingBienvenidaModal.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 * Spec 095: estatura y peso se teclean (los +/− quedan como apoyo) y, en el alta completa,
 * hay un peso objetivo opcional. Sin dato se muestra «—».
 */
import Animated from 'react-native-reanimated';
import { BotonInteractivo } from './base';
import { View } from 'react-native';
import { Text } from '../base/Texto';
import { styles } from './estilos';
import CampoNumeroAlta from './CampoNumeroAlta';
import { formatearDecimal } from '../../utils/formatoNumero';
import { PESO_MAX_KG, PESO_MIN_KG } from '../../utils/entradaNumerica';
import { ESTATURA_MAX_CM, ESTATURA_MIN_CM } from '../../utils/validacionAlta';

// Spec 106 (RF-6): coma decimal y sin ceros sobrantes («92 kg», «92,5 kg»).
const conUnDecimal = (kg) => (typeof kg === 'number' && Number.isFinite(kg) ? formatearDecimal(kg) : '—');
const TEXTO_RANGO_PESO = `Rango: ${PESO_MIN_KG} – ${PESO_MAX_KG} kg`;
const conDato = (n) => (typeof n === 'number' && Number.isFinite(n) ? String(n) : '—');
// Spec 305 (CA-3): fuera de rango, «—» en vez de una cifra redondeada («80,5» no se ve «81 cm»).
const estaturaResumen = (cm) => {
  const redondeada = typeof cm === 'number' && Number.isFinite(cm) ? Math.round(cm) : null;
  return redondeada !== null && redondeada >= ESTATURA_MIN_CM && redondeada <= ESTATURA_MAX_CM ? redondeada : null;
};

export const crearRenderPaso2Antropometria = (ctx) => (...args) => {
  const { ajustarEstatura, ajustarPesoInicial, bloque1AnimStyle, bloque2AnimStyle, bloque3AnimStyle, cambiarCampo, clasificacionImc, erroresCampos, estaturaCm, imcCalculado, imcFillAnimStyle, metricaCardAnimStyle, mostrarPesoObjetivo, pesoInicialKg, pesoObjetivoKg, ponerTituloPaso, registrarCampo, validarCampoMedidas } = ctx;
  const guardarRef = (clave) => (nodo) => {
    registrarCampo?.(clave, nodo);
  };
  const renderPaso2Antropometria = () => (
      <View style={styles.stepBlocksContainer}>
        {/* Bloque 1: Estatura */}
        <Animated.View style={[styles.stepBlock, bloque1AnimStyle]}>
          <Text style={styles.stepKicker}>Estatura y peso</Text>
          <Text ref={ponerTituloPaso} accessibilityRole="header" aria-level={2} style={styles.stepTitle}>Tu estatura y peso</Text>
          <Text style={styles.stepSubtitle}>
            Anota tu estatura y tu peso de hoy. Así veremos tu progreso.
          </Text>

          <View style={styles.instrumentCard}>
            <View style={styles.instrumentTopRow}>
              <View style={styles.instrumentTopRowIzquierda}>
                <Text style={styles.fieldLabel}>Estatura total</Text>
                <Text style={styles.instrumentRangeHint}>Rango: 120 – 230 cm</Text>
              </View>
              <View style={styles.instrumentReadoutRow}>
                <CampoNumeroAlta
                  grande
                  unidad
                  accessibilityLabel="Estatura en centímetros"
                  valor={estaturaCm}
                  onCambiar={(v) => cambiarCampo('estaturaCm', v)}
                  maxLength={5}
                  decimales={1}
                  invalido={Boolean(erroresCampos?.estaturaCm)}
                  refEntrada={guardarRef('estaturaCm')}
                  onBlur={() => validarCampoMedidas?.('estaturaCm')}
                />
                <Text style={styles.instrumentUnitText}>cm</Text>
              </View>
            </View>

            <View style={styles.steppersRow}>
              {[
                { label: '-5', delta: -5 },
                { label: '-1', delta: -1 },
                { label: '+1', delta: 1 },
                { label: '+5', delta: 5 },
              ].map((btn) => (
                <View key={btn.label} style={styles.stepperBtnFlex}>
                  <BotonInteractivo
                    accessibilityLabel={`Ajustar estatura ${btn.label} cm`}
                    onPress={() => ajustarEstatura(btn.delta)}
                    scaleDown={0.94}
                    style={styles.stepperPillBtn}
                  >
                    <Text style={styles.stepperPillBtnText}>{btn.label}</Text>
                  </BotonInteractivo>
                </View>
              ))}
            </View>
          </View>
        </Animated.View>

        {/* Bloque 2: Peso Inicial */}
        <Animated.View style={[styles.stepBlock, bloque2AnimStyle]}>
          <View style={styles.instrumentCard}>
            <View style={styles.instrumentTopRow}>
              <View style={styles.instrumentTopRowIzquierda}>
                <Text style={styles.fieldLabel}>Peso de hoy</Text>
                <Text style={styles.instrumentRangeHint}>{TEXTO_RANGO_PESO}</Text>
              </View>
              <View style={styles.instrumentReadoutRow}>
                <CampoNumeroAlta
                  grande
                  decimales={1}
                  unidad
                  accessibilityLabel="Peso en kilos"
                  valor={pesoInicialKg}
                  onCambiar={(v) => cambiarCampo('pesoInicialKg', v)}
                  maxLength={5}
                  invalido={Boolean(erroresCampos?.pesoInicialKg)}
                  refEntrada={guardarRef('pesoInicialKg')}
                  onBlur={() => validarCampoMedidas?.('pesoInicialKg')}
                />
                <Text style={styles.instrumentUnitText}>kg</Text>
              </View>
            </View>

            <View style={styles.steppersRow}>
              {[
                { label: '-1,0', delta: -1.0 },
                { label: '-0,5', delta: -0.5 },
                { label: '-0,1', delta: -0.1 },
                { label: '+0,1', delta: 0.1 },
                { label: '+0,5', delta: 0.5 },
                { label: '+1,0', delta: 1.0 },
              ].map((btn) => (
                <View key={btn.label} style={styles.stepperBtnFlex}>
                  <BotonInteractivo
                    accessibilityLabel={`Ajustar peso ${btn.label} kg`}
                    onPress={() => ajustarPesoInicial(btn.delta)}
                    scaleDown={0.94}
                    style={styles.stepperPillBtnCompact}
                  >
                    <Text style={styles.stepperPillBtnTextCompact}>{btn.label}</Text>
                  </BotonInteractivo>
                </View>
              ))}
            </View>
          </View>

          {/* Spec 095 (RF-6): peso objetivo opcional, solo en el alta completa */}
          {mostrarPesoObjetivo ? (
            <View style={styles.instrumentCard}>
              <View style={styles.instrumentTopRow}>
                <View style={styles.instrumentTopRowIzquierda}>
                  <Text style={styles.fieldLabel}>Peso objetivo (opcional)</Text>
                  <Text style={styles.instrumentRangeHint}>{TEXTO_RANGO_PESO}</Text>
                </View>
                <View style={styles.instrumentReadoutRow}>
                  <CampoNumeroAlta
                    grande
                    decimales={1}
                    unidad
                    accessibilityLabel="Peso objetivo en kilos, opcional"
                    valor={pesoObjetivoKg}
                    onCambiar={(v) => cambiarCampo('pesoObjetivoKg', v)}
                    maxLength={5}
                    invalido={Boolean(erroresCampos?.pesoObjetivoKg)}
                    refEntrada={guardarRef('pesoObjetivoKg')}
                    onBlur={() => validarCampoMedidas?.('pesoObjetivoKg')}
                  />
                  <Text style={styles.instrumentUnitText}>kg</Text>
                </View>
              </View>
              <Text style={styles.campoPesoObjetivoNota}>
                Puedes dejarlo vacío y ponerlo después en Físico.
              </Text>
            </View>
          ) : null}
        </Animated.View>

        {/* Bloque 3: Panel Antropométrico Vivo */}
        <Animated.View
          style={[styles.stepBlock, bloque3AnimStyle, metricaCardAnimStyle]}
        >
          <View style={styles.anthropometryLiveCard}>
            <View style={styles.anthroMetricsRow}>
              <View style={styles.anthroMetricCol}>
                <Text style={styles.anthroMetricLabel}>Estatura</Text>
                {/* Spec 283 (CA-4): la estatura que se guarda (cm enteros). */}
                <Text style={styles.anthroMetricVal}>{`${conDato(estaturaResumen(estaturaCm))} cm`}</Text>
              </View>
              <View style={styles.anthroDivider} />
              <View style={styles.anthroMetricCol}>
                <Text style={styles.anthroMetricLabel}>Peso de hoy</Text>
                <Text style={styles.anthroMetricVal}>
                  {`${conUnDecimal(pesoInicialKg)} kg`}
                </Text>
              </View>
              <View style={styles.anthroDivider} />
              <View style={styles.anthroMetricCol}>
                <Text style={styles.anthroMetricLabel}>IMC</Text>
                <Text style={styles.anthroMetricVal}>{conUnDecimal(imcCalculado)}</Text>
              </View>
            </View>

            <View style={styles.imcBarTrack}>
              <Animated.View style={[styles.imcBarFill, imcFillAnimStyle]} />
            </View>

            <View style={styles.imcFooterRow}>
              {clasificacionImc ? <Text style={styles.imcClassificationText}>{clasificacionImc}</Text> : null}
            </View>
          </View>
        </Animated.View>
      </View>
    );
  return renderPaso2Antropometria(...args);
};
