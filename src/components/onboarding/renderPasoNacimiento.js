/**
 * Render de "renderPasoNacimiento" (Spec 050: una pregunta por pantalla). ctx se rellena en el componente antes de renderizar.
 * Contenido repartido desde el antiguo paso de identidad (Spec 022).
 * Spec 095: día, mes y año se teclean (CampoNumeroAlta); los +/− quedan como apoyo.
 */
import Animated from 'react-native-reanimated';
import { BotonInteractivo, MESES_CORTOS } from './base';
import { Feather } from '@expo/vector-icons';
import { View } from 'react-native';
import { Text } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import { styles } from './estilos';
import CampoNumeroAlta, { PLACEHOLDER_FECHA } from './CampoNumeroAlta';

export const crearRenderPasoNacimiento = (ctx) => (...args) => {
  const { ajustarAnioNacimiento, ajustarDiaNacimiento, ajustarMesNacimiento, anioNac, bloque1AnimStyle, bloque2AnimStyle, cambiarCampo, diaNac, edadBadgeAnimStyle, edadCalculada, erroresCampos, fechaNacimientoLegible, mesNac, ponerTituloPaso, refsCampos, registrarCampo } = ctx;

  // Spec 144: al completar día o mes, el foco salta al campo siguiente.
  const enfocar = (clave) => refsCampos?.current?.[clave]?.focus?.();
  // Spec 144: «15031963» en el día reparte día, mes y año y deja el foco en el año.
  const pegarFecha = (dia, mes, anio) => {
    cambiarCampo('diaNac', dia);
    cambiarCampo('mesNac', mes);
    cambiarCampo('anioNac', anio);
    enfocar('anioNac');
  };

  const columna = ({ clave, etiqueta, nombreCampo, valor, maxLength, ajustar, sub, placeholder, extraCampo }) => (
    <View style={styles.dateSpinnerColumn}>
      <Text style={styles.spinnerColLabel}>{etiqueta}</Text>
      <BotonInteractivo
        accessibilityLabel={`Aumentar ${nombreCampo}`}
        onPress={() => ajustar(1)}
        scaleDown={0.93}
        style={styles.spinnerTouchBtn}
      >
        <Feather name="plus" size={18} color={TOKENS.colors.textPrimary} />
      </BotonInteractivo>
      <View style={styles.spinnerValueBox}>
        <CampoNumeroAlta
          accessibilityLabel={`${nombreCampo.charAt(0).toUpperCase()}${nombreCampo.slice(1)} de nacimiento`}
          placeholder={placeholder}
          valor={valor}
          onCambiar={(v) => cambiarCampo(clave, v)}
          maxLength={maxLength}
          {...extraCampo}
          invalido={Boolean(erroresCampos?.[clave])}
          refEntrada={(nodo) => {
            registrarCampo?.(clave, nodo);
          }}
        />
        {/* Spec 306 (CA-5): la línea va en las tres columnas (vacía sin mes) para que − y + queden alineados. */}
        <Text style={styles.spinnerSubNumber}>{sub || ''}</Text>
      </View>
      <BotonInteractivo
        accessibilityLabel={`Disminuir ${nombreCampo}`}
        onPress={() => ajustar(-1)}
        scaleDown={0.93}
        style={styles.spinnerTouchBtn}
      >
        <Feather name="minus" size={18} color={TOKENS.colors.textPrimary} />
      </BotonInteractivo>
    </View>
  );

  const renderPasoNacimiento = () => (
      <View style={styles.stepBlocksContainer}>
        <Animated.View style={[styles.stepBlock, bloque1AnimStyle]}>
          <Text style={styles.stepKicker}>Fecha de nacimiento</Text>
          <Text ref={ponerTituloPaso} accessibilityRole="header" aria-level={2} style={styles.stepTitle}>¿Cuándo naciste?</Text>
          <Text style={styles.stepSubtitle}>
            Con tu edad se ajusta tu meta de calorías.
          </Text>

          <View style={styles.sectionHeaderSpread}>
            <Text style={styles.fieldLabel}>Fecha elegida</Text>
            <Text style={styles.fieldSubtleHint}>
              {fechaNacimientoLegible || '--/--/----'}
            </Text>
          </View>

          <View style={styles.dateSpinnersGrid}>
            {columna({ clave: 'diaNac', etiqueta: 'Día', nombreCampo: 'día', valor: diaNac, maxLength: 2, placeholder: PLACEHOLDER_FECHA.dia, ajustar: ajustarDiaNacimiento, extraCampo: { aceptaFechaCompleta: true, alPegarFecha: pegarFecha, alCompletar: () => enfocar('mesNac') } })}
            {columna({
              clave: 'mesNac',
              etiqueta: 'Mes',
              nombreCampo: 'mes',
              placeholder: PLACEHOLDER_FECHA.mes,
              valor: mesNac,
              maxLength: 2,
              ajustar: ajustarMesNacimiento,
              extraCampo: { alCompletar: () => enfocar('anioNac') },
              // Spec 262 (CA-8): sin mes elegido no queda una raya suelta bajo «mm».
              sub: MESES_CORTOS[mesNac - 1] || null,
            })}
            {columna({ clave: 'anioNac', etiqueta: 'Año', nombreCampo: 'año', valor: anioNac, maxLength: 4, placeholder: PLACEHOLDER_FECHA.anio, ajustar: ajustarAnioNacimiento })}
          </View>

        </Animated.View>

        <Animated.View style={[styles.stepBlock, bloque2AnimStyle]}>
          <Animated.View style={[styles.liveAgePanel, edadBadgeAnimStyle]}>
            <View style={styles.liveAgeLeft}>
              <Text style={styles.liveAgeLabel}>Tu edad</Text>
              <Text style={styles.liveAgeSub}>
                Se actualiza automáticamente cada cumpleaños
              </Text>
            </View>
            <View style={styles.liveAgeBadge}>
              <Text style={styles.liveAgeValueText}>
                {/* Spec 307 (CA-6a): minúsculas normales y raya larga sin fecha. */}
                {`${edadCalculada !== null ? edadCalculada : '—'} años`}
              </Text>
            </View>
          </Animated.View>
        </Animated.View>
      </View>
    );
  return renderPasoNacimiento(...args);
};
