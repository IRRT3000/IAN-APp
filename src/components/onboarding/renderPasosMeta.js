/**
 * Preguntas de metas y resumen editable del asistente (Spec 069). ctx se rellena en el componente antes de renderizar.
 * Siguen el patrón de los pasos de la Spec 050: una pregunta por pantalla, tarjetas tipo radio y botones +/-.
 */
import Animated from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { View } from 'react-native';
import { BotonInteractivo, CATALOGO_ACTIVIDAD, CATALOGO_PROTEINA } from './base';
import { Text } from '../base/Texto';
import { TOKENS } from '../../theme/tokens';
import { styles } from './estilos';
import { TEXTO_CONSULTAR_MEDICO } from '../../utils/metaNutricional';

const formatoKg = (n) => String(n).replace('.', ',');
const formatoMl = (ml) => `${(ml / 1000).toFixed(1).replace('.', ',')} L`;

/** Tarjeta de opción tipo radio (misma estética que los objetivos). */
function TarjetaOpcion({ activo, titulo, subtitulo, etiqueta, onPress }) {
  return (
    <BotonInteractivo
      seleccionado={activo}
      accessibilityRole="radio"
      accessibilityLabel={etiqueta}
      onPress={onPress}
      style={[styles.objectiveCard, activo && styles.objectiveCardActive]}
    >
      <View style={styles.objectiveTopRow}>
        <Text style={[styles.objectiveTitleText, activo && styles.objectiveTitleTextActive]}>{titulo}</Text>
        <View style={[styles.objectiveRadioOuter, activo && styles.objectiveRadioOuterActive]}>
          {activo ? <Feather name="check" size={13} color={TOKENS.colors.textPrimary} /> : null}
        </View>
      </View>
      {subtitulo ? (
        <Text style={[styles.objectiveSubText, activo && styles.objectiveSubTextActive]}>{subtitulo}</Text>
      ) : null}
    </BotonInteractivo>
  );
}

/** Enlace «Saltar esta pregunta» para los modos con «×» en la cabecera. */
function EnlaceSaltar({ visible, onPress }) {
  if (!visible) return null;
  return (
    <BotonInteractivo accessibilityLabel="Saltar esta pregunta" onPress={onPress} style={styles.metaSaltarEnlace}>
      <Text style={styles.headerSkipText}>Saltar esta pregunta</Text>
    </BotonInteractivo>
  );
}

const Encabezado = ({ estilo, kicker, titulo, subtitulo, refTitulo }) => (
  <Animated.View style={[styles.stepBlock, estilo]}>
    <Text style={styles.stepKicker}>{kicker}</Text>
    <Text ref={refTitulo} accessibilityRole="header" aria-level={2} style={styles.stepTitle}>{titulo}</Text>
    {subtitulo ? <Text style={styles.stepSubtitle}>{subtitulo}</Text> : null}
  </Animated.View>
);

export const crearRenderPasoActividad = (ctx) =>
  function renderPasoActividad() {
  const { bloque1AnimStyle, bloque2AnimStyle, enlaceSaltarVisible, nivelActividad, saltarPregunta, seleccionarActividad, ponerTituloPaso } = ctx;
  return (
    <View style={styles.stepBlocksContainer}>
      <Encabezado
        refTitulo={ponerTituloPaso}
        estilo={bloque1AnimStyle}
        kicker="Actividad diaria"
        titulo="¿Cuánto te mueves fuera del gimnasio?"
        subtitulo="Piensa en un día normal, sin contar tus entrenos."
      />
      <Animated.View style={[styles.stepBlock, bloque2AnimStyle]}>
        <View style={styles.objectivesStack} accessibilityRole="radiogroup" accessibilityLabel="Actividad diaria">
          {CATALOGO_ACTIVIDAD.map((op) => (
            <TarjetaOpcion
              key={op.id}
              activo={nivelActividad === op.id}
              titulo={op.titulo}
              subtitulo={op.subtitulo}
              etiqueta={`Actividad ${op.titulo}`}
              onPress={() => seleccionarActividad(op.id)}
            />
          ))}
        </View>
        <EnlaceSaltar visible={enlaceSaltarVisible} onPress={saltarPregunta} />
      </Animated.View>
    </View>
  );
};

export const crearRenderPasoDias = (ctx) =>
  function renderPasoDias() {
  const { bloque1AnimStyle, bloque2AnimStyle, diasEntrenoSemana, enlaceSaltarVisible, saltarPregunta, seleccionarDias, ponerTituloPaso } = ctx;
  return (
    <View style={styles.stepBlocksContainer}>
      <Encabezado
        refTitulo={ponerTituloPaso}
        estilo={bloque1AnimStyle}
        kicker="Entrenos"
        titulo="¿Cuántos días entrenas a la semana?"
        subtitulo="Cuenta los días que entrenas: en casa, en el gimnasio o haciendo deporte."
      />
      <Animated.View style={[styles.stepBlock, bloque2AnimStyle]}>
        <View style={styles.metaFilaDias} accessibilityRole="radiogroup" accessibilityLabel="Días de entreno por semana">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((dias) => {
            const activo = diasEntrenoSemana === dias;
            return (
              <View key={dias} style={styles.metaCeldaDia}>
                <BotonInteractivo
                  seleccionado={activo}
                  accessibilityRole="radio"
                  accessibilityLabel={dias === 1 ? '1 día' : `${dias} días`}
                  onPress={() => seleccionarDias(dias)}
                  scaleDown={0.94}
                  style={[styles.stepperPillBtn, activo && styles.objectiveCardActive]}
                >
                  <Text style={[styles.stepperPillBtnText, activo && styles.objectiveTitleTextActive]}>{dias}</Text>
                </BotonInteractivo>
              </View>
            );
          })}
        </View>
        <EnlaceSaltar visible={enlaceSaltarVisible} onPress={saltarPregunta} />
      </Animated.View>
    </View>
  );
};

export const crearRenderPasoRitmo = (ctx) =>
  function renderPasoRitmo() {
  const { bloque1AnimStyle, bloque2AnimStyle, enlaceSaltarVisible, menor, objetivo, ritmoKgSemana, ritmosOfrecidos, saltarPregunta, seleccionarRitmo, ponerTituloPaso } = ctx;
  const verbo = objetivo === 'Volumen' ? 'Ganar' : 'Perder';
  return (
    <View style={styles.stepBlocksContainer}>
      <Encabezado
        refTitulo={ponerTituloPaso}
        estilo={bloque1AnimStyle}
        kicker="Ritmo"
        titulo={objetivo === 'Volumen' ? '¿A qué ritmo quieres subir?' : '¿A qué ritmo quieres bajar?'}
        subtitulo="Un ritmo suave es más fácil de mantener y protege tu músculo."
      />
      <Animated.View style={[styles.stepBlock, bloque2AnimStyle]}>
        <View style={styles.objectivesStack} accessibilityRole="radiogroup" accessibilityLabel="Ritmo">
          {ritmosOfrecidos.map((ritmo) => (
            <TarjetaOpcion
              key={ritmo}
              activo={ritmoKgSemana === ritmo}
              titulo={`${verbo} ${formatoKg(ritmo)} kg por semana`}
              etiqueta={`${verbo} ${formatoKg(ritmo)} kilos por semana`}
              onPress={() => seleccionarRitmo(ritmo)}
            />
          ))}
        </View>
        {menor ? (
          <Text style={styles.metaNota}>Como tienes menos de 18 años, solo ofrecemos el ritmo más suave.</Text>
        ) : null}
        <EnlaceSaltar visible={enlaceSaltarVisible} onPress={saltarPregunta} />
      </Animated.View>
    </View>
  );
};

export const crearRenderPasoProteina = (ctx) =>
  function renderPasoProteina() {
  const { bloque1AnimStyle, bloque2AnimStyle, enlaceSaltarVisible, preferenciaProteina, saltarPregunta, seleccionarProteina, ponerTituloPaso } = ctx;
  return (
    <View style={styles.stepBlocksContainer}>
      <Encabezado
        refTitulo={ponerTituloPaso}
        estilo={bloque1AnimStyle}
        kicker="Proteína"
        titulo="¿Cuánta proteína quieres comer?"
        subtitulo="Todas las opciones están dentro de lo recomendado para quien entrena fuerza."
      />
      <Animated.View style={[styles.stepBlock, bloque2AnimStyle]}>
        <View style={styles.objectivesStack} accessibilityRole="radiogroup" accessibilityLabel="Proteína">
          {CATALOGO_PROTEINA.map((op) => (
            <TarjetaOpcion
              key={op.id}
              activo={preferenciaProteina === op.id}
              titulo={op.titulo}
              subtitulo={op.subtitulo}
              etiqueta={`Proteína ${op.titulo}`}
              onPress={() => seleccionarProteina(op.id)}
            />
          ))}
        </View>
        <EnlaceSaltar visible={enlaceSaltarVisible} onPress={saltarPregunta} />
      </Animated.View>
    </View>
  );
};

export const crearRenderPasoGrasa = (ctx) =>
  function renderPasoGrasa() {
  const { ajustarGrasa, bloque1AnimStyle, bloque2AnimStyle, elegirGrasaConocida, enlaceSaltarVisible, porcentajeGrasa, saltarPregunta, ponerTituloPaso } = ctx;
  const conocida = porcentajeGrasa !== null;
  return (
    <View style={styles.stepBlocksContainer}>
      <Encabezado
        refTitulo={ponerTituloPaso}
        estilo={bloque1AnimStyle}
        kicker="Grasa corporal · opcional"
        titulo="¿Sabes tu porcentaje de grasa?"
        subtitulo="Si lo mediste hace poco (báscula de bioimpedancia, plicómetro), afina el cálculo. Si no, no pasa nada."
      />
      <Animated.View style={[styles.stepBlock, bloque2AnimStyle]}>
        <View style={styles.objectivesStack} accessibilityRole="radiogroup" accessibilityLabel="Porcentaje de grasa">
          <TarjetaOpcion
            activo={!conocida}
            titulo="No lo sé"
            etiqueta="No sé mi porcentaje de grasa"
            onPress={() => elegirGrasaConocida(false)}
          />
          <TarjetaOpcion
            activo={conocida}
            titulo="Sí, lo sé"
            etiqueta="Sé mi porcentaje de grasa"
            onPress={() => elegirGrasaConocida(true)}
          />
        </View>
        {conocida ? (
          <View style={styles.instrumentCard}>
            <View style={styles.instrumentTopRow}>
              <Text style={styles.fieldLabel}>Grasa corporal</Text>
              <View style={styles.instrumentReadoutRow}>
                <Text style={styles.instrumentBigValue}>{porcentajeGrasa}</Text>
                <Text style={styles.instrumentUnitText}>%</Text>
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
                    accessibilityLabel={`Ajustar grasa ${btn.label} %`}
                    onPress={() => ajustarGrasa(btn.delta)}
                    scaleDown={0.94}
                    style={styles.stepperPillBtn}
                  >
                    <Text style={styles.stepperPillBtnText}>{btn.label}</Text>
                  </BotonInteractivo>
                </View>
              ))}
            </View>
          </View>
        ) : null}
        <EnlaceSaltar visible={enlaceSaltarVisible} onPress={saltarPregunta} />
      </Animated.View>
    </View>
  );
};

/** Fila valor + botones -/+ del resumen. */
function FilaAjuste({ etiqueta, leido, valor, unidad, onMenos, onMas, etiquetaMenos, etiquetaMas }) {
  return (
    <View style={styles.metaFilaAjuste}>
      <View style={styles.metaColumnaValor} accessible accessibilityLabel={leido}>
        <Text style={styles.fieldLabel}>{etiqueta}</Text>
        <View style={styles.instrumentReadoutRow}>
          <Text style={styles.instrumentBigValue}>{valor}</Text>
          <Text style={styles.instrumentUnitText}>{unidad}</Text>
        </View>
      </View>
      <View style={styles.metaBotonesAjuste}>
        <BotonInteractivo accessibilityLabel={etiquetaMenos} onPress={onMenos} scaleDown={0.94} style={[styles.stepperPillBtn, styles.metaBotonAjuste]}>
          <Feather name="minus" size={18} color={TOKENS.colors.textPrimary} />
        </BotonInteractivo>
        <BotonInteractivo accessibilityLabel={etiquetaMas} onPress={onMas} scaleDown={0.94} style={[styles.stepperPillBtn, styles.metaBotonAjuste]}>
          <Feather name="plus" size={18} color={TOKENS.colors.textPrimary} />
        </BotonInteractivo>
      </View>
    </View>
  );
}

export const crearRenderPasoResumen = (ctx) =>
  function renderPasoResumen() {
  const { ajustarAguaResumen, ajustarKcalResumen, bloque1AnimStyle, bloque2AnimStyle, menor, metaPropiaPrevia, resumen, ponerTituloPaso } = ctx;
  const textoObjetivo =
    resumen.ajusteObjetivo === 0
      ? 'para mantener tu peso'
      : `objetivo ${resumen.ajusteObjetivo > 0 ? '+' : '−'}${Math.abs(resumen.ajusteObjetivo)} kcal`;
  return (
    <View style={styles.stepBlocksContainer}>
      <Encabezado
        refTitulo={ponerTituloPaso}
        estilo={bloque1AnimStyle}
        kicker="Tu meta diaria"
        titulo="Esto es lo que te recomendamos"
        subtitulo={`Gasto estimado ${resumen.gasto} kcal · ${textoObjetivo}. Puedes ajustarlo aquí o más tarde en Nutrición.`}
      />
      <Animated.View style={[styles.stepBlock, bloque2AnimStyle]}>
        <View style={styles.instrumentCard}>
          <FilaAjuste
            etiqueta="Calorías"
            leido={`Calorías: ${resumen.calorias} kilocalorías`}
            valor={resumen.calorias}
            unidad="kcal"
            etiquetaMenos="Bajar 50 kilocalorías"
            etiquetaMas="Subir 50 kilocalorías"
            onMenos={() => ajustarKcalResumen(-1)}
            onMas={() => ajustarKcalResumen(1)}
          />
          <View style={styles.metaFilaMacros}>
            {[
              { clave: 'P', nombre: 'Proteína', valor: resumen.proteinas },
              { clave: 'C', nombre: 'Carbohidratos', valor: resumen.carbohidratos },
              { clave: 'G', nombre: 'Grasa', valor: resumen.grasas },
            ].map((m) => (
              <View key={m.clave} style={styles.metaCeldaMacro} accessible accessibilityLabel={`${m.nombre}: ${m.valor} gramos`}>
                <Text style={[styles.fieldLabel, styles.metaNombreMacro]}>{m.nombre}</Text>
                <Text style={styles.metaValorMacro}>{`${m.valor} g`}</Text>
              </View>
            ))}
          </View>
          {/* Spec 228 */}
          <Text style={styles.metaNota}>No hace falta contar gramos: anota lo que comes y IXN los suma por ti.</Text>
          {/* Spec 144: desde 60 años, nota junto a la cifra de proteína. */}
          {resumen.consultarMedico ? <Text style={styles.metaNota}>{TEXTO_CONSULTAR_MEDICO}</Text> : null}
        </View>
        <View style={styles.instrumentCard}>
          <FilaAjuste
            etiqueta="Agua"
            leido={`Agua: ${formatoMl(resumen.agua).replace(' L', ' litros')}`}
            valor={formatoMl(resumen.agua)}
            unidad=""
            etiquetaMenos="Bajar medio litro de agua"
            etiquetaMas="Subir medio litro de agua"
            onMenos={() => ajustarAguaResumen(-1)}
            onMas={() => ajustarAguaResumen(1)}
          />
        </View>
        {menor ? (
          <View style={styles.geminiCalibrationBox} accessible accessibilityRole="alert">
            <Text style={styles.geminiCalibrationBody}>
              Tienes menos de 18 años: usamos un ajuste suave. Antes de hacer dieta, consúltalo con un profesional de la salud.
            </Text>
          </View>
        ) : null}
        {metaPropiaPrevia ? (
          <Text style={styles.metaNota}>{`Reemplaza tu meta propia de ${metaPropiaPrevia.calorias} kcal.`}</Text>
        ) : null}
        <Text style={styles.metaNota}>Es una estimación orientativa, no un consejo médico.</Text>
      </Animated.View>
    </View>
  );
};
