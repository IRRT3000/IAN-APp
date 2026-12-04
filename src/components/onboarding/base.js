/**
 * Constantes, utilidades y subcomponentes de módulo.
 * Extraído sin cambios de OnboardingBienvenidaModal.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 */
import Animated, { Easing, interpolate, interpolateColor, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Pressable } from 'react-native';
import { TOKENS } from '../../theme/tokens';
import { ICONOS } from '../../theme/iconos';
import { partesFechaISO, validarFechaAlta } from '../../utils/validacionAlta';

// ============================================================================
// CONSTANTES DE RESORTE Y TIMING (UI THREAD - REACT NATIVE REANIMATED)
// ============================================================================
export const SPRING_SCENE = { damping: 24, stiffness: 260, mass: 0.9 };

export const SPRING_SNAPPY = { damping: 18, stiffness: 320, mass: 0.7 };

export const SPRING_ELASTIC = { damping: 12, stiffness: 220, mass: 0.8 };

export const SPRING_PRESS = { damping: 16, stiffness: 380, mass: 0.6 };

export const EASE_OUT_STRONG = Easing.bezier(0.22, 1, 0.36, 1);

// ============================================================================
// ESCENAS DEL ASISTENTE (Spec 050): bienvenida, preguntas del perfil y celebración
// ============================================================================
export const ESCENA_BIENVENIDA = 0;
export const PRIMER_PASO = 1;
export const PASO_NOMBRE = 1;
export const PASO_SEXO = 2;
export const PASO_NACIMIENTO = 3;
export const PASO_MEDIDAS = 4;
export const PASO_EXPERIENCIA = 5;
export const PASO_OBJETIVO = 6;
// Spec 069: preguntas para las metas y resumen editable.
export const PASO_ACTIVIDAD = 7;
export const PASO_DIAS = 8;
export const PASO_RITMO = 9;
export const PASO_PROTEINA = 10;
export const PASO_GRASA = 11;
export const PASO_RESUMEN = 12;
export const PRIMER_PASO_METAS = PASO_ACTIVIDAD;
export const ULTIMO_PASO = 12;
export const ESCENA_CELEBRACION = 13;

const PASOS_PERFIL = [PASO_NOMBRE, PASO_SEXO, PASO_NACIMIENTO, PASO_MEDIDAS, PASO_EXPERIENCIA, PASO_OBJETIVO];
// Spec 249: el alta nueva solo pide lo justo para calcular las metas; lo demás va en «Terminar mis metas».
const PASOS_ALTA = [PASO_NOMBRE, PASO_SEXO, PASO_NACIMIENTO, PASO_MEDIDAS, PASO_OBJETIVO];
const OBJETIVOS_CON_RITMO = ['Definición', 'Volumen'];

/**
 * Escenas del asistente, en orden (Spec 069).
 * - Edición del perfil: los 6 pasos de siempre.
 * - Modo metas («Recalcular»): solo las preguntas de metas y el resumen.
 * - Primer onboarding: los 6 pasos, las preguntas de metas y el resumen.
 * El ritmo solo aparece si el objetivo es Definición o Volumen.
 * Spec 123 (RF-5): con `sinEntreno` («No entreno» o Entreno desmarcado) no se pregunta la proteína para fuerza
 * (queda automática). Spec 126 (RF-6): ni los días de entreno (con «No entreno» se guardan 0). La fecha de inicio (`PASO_EXPERIENCIA`) se mantiene en todos los modos.
 */
export function pasosDelFlujo({ modo = 'completo', modoEdicion = false, objetivo, sinEntreno = false, conExperiencia = false } = {}) {
  if (modoEdicion && modo !== 'metas') return PASOS_PERFIL;
  // Spec 126 (RF-6): sin entreno tampoco se pregunta cuántos días se entrena.
  const metas = sinEntreno ? [PASO_ACTIVIDAD] : [PASO_ACTIVIDAD, PASO_DIAS];
  if (OBJETIVOS_CON_RITMO.includes(objetivo)) metas.push(PASO_RITMO);
  if (!sinEntreno) metas.push(PASO_PROTEINA);
  metas.push(PASO_GRASA, PASO_RESUMEN);
  // Spec 249: el alta nueva tiene 5 pasos; «Terminar mis metas» (`conExperiencia`) empieza por la experiencia.
  if (modo === 'metas') return conExperiencia ? [PASO_EXPERIENCIA, ...metas] : metas;
  return PASOS_ALTA;
}

/**
 * Duración del alta para la bienvenida (Spec 095, RF-1). Spec 152 (CA-2): sin el número de preguntas,
 * que asustaba; acepta `{ sinEntreno }` por compatibilidad, pero el texto es el mismo en todos los flujos.
 */
export function textoDuracionAlta() {
  return 'Menos de 1 minuto para empezar.'; // Spec 249
}

/** Preguntas de metas que se pueden saltar (el resumen no). */
export const esPreguntaDeMeta = (escena) => escena >= PASO_ACTIVIDAD && escena <= PASO_GRASA;

export const CATALOGO_ACTIVIDAD = [
  { id: 'sedentaria', titulo: 'Sedentaria', subtitulo: 'Pasas casi todo el día sin moverte: oficina, estudio, coche.' },
  { id: 'ligera', titulo: 'Ligera', subtitulo: 'Caminas un rato cada día o pasas parte del día de pie.' },
  { id: 'activa', titulo: 'Activa', subtitulo: 'Mucho tiempo de pie o caminando: tienda, aula, reparto.' },
  { id: 'muy_activa', titulo: 'Muy activa', subtitulo: 'Trabajo físico la mayor parte del día: obra, campo, almacén.' },
];

export const CATALOGO_PROTEINA = [
  { id: 'auto', titulo: 'Según mi objetivo', subtitulo: 'Elegimos la cantidad recomendada para tu objetivo.' },
  { id: 'sin_pesas', titulo: 'No hago pesas', subtitulo: 'Entre 1,2 y 1,6 g por kilo, según tu objetivo.' },
  { id: 'normal', titulo: 'Normal', subtitulo: '1,6 g por kilo de peso.' },
  { id: 'alta', titulo: 'Alta', subtitulo: '2 g por kilo de peso.' },
  { id: 'muy_alta', titulo: 'Muy alta', subtitulo: '2,2 g por kilo de peso.' },
];

export const PORCENTAJE_GRASA_INICIAL = 20;

export const MESES_CORTOS = [
  'ENE',
  'FEB',
  'MAR',
  'ABR',
  'MAY',
  'JUN',
  'JUL',
  'AGO',
  'SEP',
  'OCT',
  'NOV',
  'DIC',
];

// Spec 248: lenguaje llano para quien empieza.
export const PILARES_HERO = [
  {
    id: 'fuerza',
    icono: 'activity',
    titulo: 'Entrena a tu ritmo',
    subtitulo: 'En casa o en el gym: anota tus series y mira cómo mejoras.',
  },
  {
    id: 'nutricion',
    icono: ICONOS.comida,
    titulo: 'Come con un plan',
    subtitulo: 'Tu meta de calorías y proteína, y la IA te ayuda a anotar.',
  },
  {
    id: 'analisis',
    icono: 'eye',
    titulo: 'Mira tu cambio',
    subtitulo: 'Peso y fotos para ver tu progreso.',
  },
  // Spec 095 (RF-2): cuarto pilar.
  {
    id: 'habitos',
    icono: 'moon',
    titulo: 'Cuida tus hábitos',
    subtitulo: 'Agua, sueño, ánimo y estudio en un mismo mapa.',
  },
];

// Spec 112 (D1): el título visible es `etiquetaObjetivo(id)`; el `tag` se quitó porque repetía el título.
export const CATALOGO_OBJETIVOS = [
  {
    id: 'Volumen',
    icono: ICONOS.pesoSube,
    subtitulo: 'Más fuerza y tamaño, comiendo algo por encima de lo que gastas.',
    calibracionIA:
      'Meta de calorías con superávit y más proteína; los análisis se fijan en la ganancia muscular.',
  },
  {
    id: 'Definición',
    icono: ICONOS.pesoBaja,
    subtitulo: 'Comer algo menos de lo que gastas, sin perder músculo ni fuerza.',
    calibracionIA:
      'Meta de calorías con déficit; los análisis se fijan en conservar músculo y perder grasa.',
  },
  {
    id: 'Mantenimiento',
    icono: ICONOS.mantener,
    subtitulo: 'Comer lo que gastas, con energía estable.',
    calibracionIA:
      'Meta de calorías para mantener tu peso; los análisis siguen tu estabilidad.',
  },
  {
    id: 'Recomposición',
    icono: ICONOS.recomponer,
    subtitulo: 'Las dos cosas a la vez, a un ritmo más lento.',
    calibracionIA:
      'Meta de calorías ajustada y proteína alta; los análisis siguen cintura, hombros y tono.',
  },
];

/**
 * Calcula el número máximo de días de un mes específico (1-12),
 * contemplando años bisiestos (ej. febrero 2004, 2008, 2024).
 */
export function obtenerMaxDiasMes(anio, mes1a12) {
  return new Date(anio, mes1a12, 0).getDate();
}

/**
 * Formatea una cadena YYYY-MM-DD a DD/MM/AAAA para lectura editorial.
 * Spec 105 (RF-e4): con `{ anioMin, anioMax, hoyISO }`, una fecha fuera del rango del paso (1800, 2030)
 * también da «--/--/----». Se arma desde `partesFechaISO`, sin `parsearFechaLocalYYYYMMDD`, que con un año
 * fuera de su rango cae en 26/11/2010.
 */
export function formatearFechaLegible(fechaYYYYMMDD, rango) {
  // Spec 095: sin fecha válida, «--/--/----» (antes caía en la fecha por defecto 26/11/2010).
  const partes = partesFechaISO(fechaYYYYMMDD);
  if (!partes) return '--/--/----';
  if (rango && !fechaEnRangoAlta(partes, rango)) return '--/--/----';
  const dd = String(partes.dia).padStart(2, '0');
  const mm = String(partes.mes).padStart(2, '0');
  return `${dd}/${mm}/${partes.anio}`;
}

/** Spec 105 (RF-e4): ¿la fecha pasa la validación del paso (año en rango y no futura)? */
export function fechaEnRangoAlta(partes, { anioMin, anioMax, hoyISO } = {}) {
  if (!partes) return false;
  return !validarFechaAlta(partes, { anioMin, anioMax, hoyISO, nombre: 'nacimiento' }).mensaje;
}

/**
 * Hook animado de entrada con fade + desplazamiento vertical en UI Thread.
 */
export function useFadeSlideStyle(sv, distanciaY = 18) {
  return useAnimatedStyle(() => ({
    opacity: sv.value,
    transform: [{ translateY: interpolate(sv.value, [0, 1], [distanciaY, 0]) }],
  }));
}

/**
 * Hook animado para cada barra de progreso segmentada (Pasos 1 a 6).
 */
export function useSegmentProgressStyle(sv) {
  return useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      sv.value,
      [0, 1],
      [TOKENS.colors.borderDefault, TOKENS.colors.accentWhite]
    ),
    transform: [{ scaleY: interpolate(sv.value, [0, 1], [1, 1.25]) }],
  }));
}

/**
 * Botón táctil con micro-interacción elástica en UI Thread.
 */
export function BotonInteractivo({
  onPress,
  disabled = false,
  style,
  children,
  scaleDown = 0.97,
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole = 'button',
  seleccionado,
}) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (disabled) return;
    // eslint-disable-next-line react-hooks/immutability -- spec futura
    scale.value = withSpring(scaleDown, SPRING_PRESS);
  };

  const handlePressOut = () => {
    // eslint-disable-next-line react-hooks/immutability -- spec futura
    scale.value = withSpring(1, SPRING_PRESS);
  };

  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      aria-selected={accessibilityRole === 'radio' ? undefined : seleccionado}
      aria-checked={accessibilityRole === 'radio' ? seleccionado : undefined}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={onPress}
    >
      <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>
    </Pressable>
  );
}
