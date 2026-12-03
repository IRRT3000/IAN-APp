/**
 * «Siguiente acción» de Inicio (Spec 076, RF-2): una sola sugerencia por reglas simples, sin IA.
 * Función pura: recibe la hora (0–23) en lugar de leer el reloj.
 */
import { conNumero, plural, textoCantidadDias, verboFaltar } from './plural';
import { normalizarNombre } from './progresoEjercicio';
import { posicionOriginalRutina } from './rutinas';
import { diasEntre } from './inicioAhora';
import { esFechaValida } from './dateUtilsLocal';

export const DIAS_REGRESO = 3;
// Spec 204: quien empezó a entrenar hace 90 días o más ya entrena (no es su primer entreno).
export const DIAS_ENTRENA_DESDE_ANTES = 90;

/** Spec 204 (CA-1): alta completa y `fechaInicioEntreno` de hace 90 días o más (fechas locales). */
export function entrenaDesdeAntes(perfil, hoy) {
  const inicio = perfil?.fechaInicioEntreno;
  if (perfil?.onboardingCompletado !== true || !esFechaValida(inicio) || !esFechaValida(hoy)) return false;
  return diasEntre(inicio, hoy) >= DIAS_ENTRENA_DESDE_ANTES;
}

const formatearLitros = (ml) => `${String(Math.round(ml / 100) / 10).replace('.', ',')} L`;

// Spec 123: acción del regreso cuando Agua está desmarcada (la de la primera área activa).
const ACCION_POR_AREA = {
  entreno: { id: 'entreno', texto: 'Empezar ejercicio', icono: 'activity' },
  comida: { id: 'comida', texto: 'Registrar comida', icono: 'plus' },
  estudio: { id: 'estudio', texto: 'Ir a Estudio', icono: 'book-open' },
  animo: { id: 'checkin', texto: 'Registrar ánimo y sueño', icono: 'smile' },
  sueno: { id: 'checkin', texto: 'Registrar ánimo y sueño', icono: 'smile' },
};
const ORDEN_AREAS = ['entreno', 'comida', 'agua', 'estudio', 'animo', 'sueno'];

/**
 * Spec 152 (CA-1): avance del perfil para la barra de «Completa tu perfil». Solo cuenta lo que dio
 * el usuario (el perfil por defecto trae altura y peso inventados): nombre, objetivo elegido, un peso
 * registrado y el alta completa (medidas y fecha de nacimiento). Sin alta completa, como mucho 3 de 4.
 * @param {{ perfil?: Object|null, hayPeso?: boolean }} d
 * @returns {{ hechos: number, total: number }}
 */
export function progresoPerfil({ perfil = null, hayPeso = false } = {}) {
  const pasos = [
    String(perfil?.nombre ?? '').trim() !== '',
    perfil?.objetivoElegido === true || perfil?.onboardingCompletado === true,
    hayPeso === true,
    perfil?.onboardingCompletado === true,
  ];
  return { hechos: pasos.filter(Boolean).length, total: pasos.length };
}

/**
 * @param {Object} d
 * @param {boolean} d.perfilCompleto
 * @param {boolean} d.hayMeta - hay meta nutricional (automática o propia)
 * @param {number} d.ejerciciosHoy
 * @param {number} d.diasEntrenadosSemana
 * @param {number|null} d.metaSemanal
 * @param {number} d.proteinas
 * @param {number} d.metaProteinas
 * @param {number} d.aguaMl
 * @param {number|null} d.metaAgua
 * @param {boolean} [d.hoyHayActividad] - Spec 082: algo registrado hoy (entreno, comida, agua o estudio)
 * @param {{ nombre: string }|null} [d.estancado] - Spec 083: ejercicio reciente sin mejorar en 3 sesiones
 * @param {number|null} [d.diasSinActividad] - Spec 082: días desde la última actividad antes de hoy
 * @param {number} [d.comidasHoy] - Spec 111: comidas registradas hoy (si falta o no es número, no cuenta)
 * @param {number} [d.kcal] - Spec 111: kcal de hoy
 * @param {number} [d.metaKcal] - Spec 111: meta de kcal de hoy (0 o ausente = sin meta)
 * @param {string[]} [d.areas] - Spec 123: áreas marcadas; ninguna regla sugiere un área desmarcada (ausente = las seis)
 * @param {{ hechos: number, total: number }} [d.progresoPerfil] - Spec 152: barra de la sugerencia «perfil»
 * @param {number} [d.totalEntrenos] - Spec 176: registros de entreno en todo el historial (si falta, no cuenta)
 * @param {string|null} [d.metaCuenta] - Spec 263: lo que cuenta la meta semanal; con 'estudio' no hay «primer entreno»
 * @param {boolean} [d.sinEntreno] - Spec 143: el perfil dice que no entrena (0 días a la semana)
 * @param {boolean} [d.caminoHoy] - Spec 143: hoy ya hay una caminata anotada
 * @param {boolean} [d.metasPendientes] - Spec 187: el alta se cerró antes de las preguntas de metas
 * @param {{ ejercicio: string, rutina?: Object }|null} [d.entrenoEnCurso] - Spec 202: borrador de Live Mode
 * @param {boolean} [d.entrenaDesdeAntes] - Spec 204: ya entrenaba antes de usar la app (ver `entrenaDesdeAntes`)
 * @param {boolean} [d.descansoPlanHoy] - Spec 282: el plan en curso dice que hoy toca descansar
 * @param {number} [d.diasQuedanSemana] - Spec 282: días que quedan en la semana, hoy incluido
 * @param {number} hora - 0 a 23, hora local
 * @returns {{ id: string, texto: string, accion: { id: string, texto: string, icono: string }, progreso?: { hechos: number, total: number } }}
 */
export function siguienteAccion(d, hora) {
  const activa = (clave) => !Array.isArray(d.areas) || d.areas.includes(clave);
  if (!d.perfilCompleto && !d.hayMeta) {
    return {
      id: 'perfil',
      texto: 'Completa tu perfil para calcular tus metas.',
      accion: { id: 'perfil', texto: 'Completar perfil', icono: 'user' },
      // Spec 152 (CA-1): este es el único «Completa tu perfil» de la app, con su barra.
      ...(Number(d.progresoPerfil?.total) > 0 ? { progreso: { hechos: Number(d.progresoPerfil.hechos) || 0, total: Number(d.progresoPerfil.total) } } : {}),
    };
  }
  // Spec 187 (CA-3): un alta cerrada tras el paso 6 invita a terminar las preguntas de metas.
  if (d.perfilCompleto && d.metasPendientes) {
    return {
      id: 'metas',
      texto: 'Te faltan unas preguntas para afinar tu meta.',
      accion: { id: 'metas', texto: 'Terminar mis metas', icono: 'sliders' },
    };
  }
  // Spec 202 (CA-1, CA-2): un entreno a medias (borrador de Live Mode) va antes que todo lo demás.
  const ejercicioEnCurso = String(d.entrenoEnCurso?.ejercicio ?? '').trim();
  if (ejercicioEnCurso) {
    const rc = d.entrenoEnCurso.rutina;
    const lista = Array.isArray(rc?.ejercicios) ? rc.ejercicios : [];
    const item = Number.isInteger(rc?.indice) ? lista[rc.indice] : undefined;
    // La misma regla con la que Entrenos reanuda la rutina: su ejercicio actual es el del borrador.
    const conRutina =
      item && String(rc?.nombre ?? '').trim() && normalizarNombre(item.ejercicio) === normalizarNombre(ejercicioEnCurso);
    // Spec 212: la misma cuenta que el Live Mode (cada ejercicio de una superserie cuenta una vez).
    const posicion = conRutina ? posicionOriginalRutina(rc) : null;
    return {
      id: 'entreno-en-curso',
      texto: conRutina
        ? `Sigue tu entreno: ${String(rc.nombre).trim()}, ejercicio ${posicion.numero} de ${posicion.total}.`
        : `Sigue tu entreno: ${ejercicioEnCurso}.`,
      accion: { id: 'entreno', texto: 'Seguir', icono: 'play' },
    };
  }
  // Spec 082, RF-4: recibir bien al que vuelve tras 3 días o más, sin reproches.
  if (!d.hoyHayActividad && Number.isFinite(d.diasSinActividad) && d.diasSinActividad >= DIAS_REGRESO) {
    const primera = ORDEN_AREAS.find((clave) => clave !== 'agua' && activa(clave));
    if (!activa('agua') && primera) {
      return {
        id: 'regreso',
        texto: 'Qué bueno verte de nuevo. Empieza con algo pequeño.',
        accion: ACCION_POR_AREA[primera],
      };
    }
    return {
      id: 'regreso',
      texto: 'Qué bueno verte de nuevo. Empieza con algo pequeño: un vaso de agua ya cuenta.',
      accion: { id: 'agua', texto: '+ 250 ml', icono: 'droplet' },
    };
  }
  // Spec 143: quien no entrena recibe una invitación a caminar hasta su primera caminata del día. No mira las
  // áreas (el alta «No entreno» deja Entreno desmarcado) y va por delante de comida, agua y proteína a propósito.
  if (d.sinEntreno && !d.caminoHoy) {
    return {
      id: 'caminar',
      texto: '¿Empezamos a caminar 10 minutos? Cuando vuelvas, anótalo aquí.',
      accion: { id: 'caminar', texto: 'Caminé 10 min', icono: 'navigation' },
    };
  }
  // Spec 176 (CA-1): quien nunca ha entrenado empieza por un plan en casa, sin material (planes de la Spec 125).
  // Spec 263 (CA-11): con meta semanal de estudio no se invita a un primer entreno.
  if (activa('entreno') && d.totalEntrenos === 0 && (Number(d.ejerciciosHoy) || 0) === 0 && d.metaCuenta !== 'estudio') {
    // Spec 204 (CA-1): quien ya entrenaba no empieza por el plan en casa: anota su próximo entreno.
    if (d.entrenaDesdeAntes) {
      return {
        id: 'primer-registro',
        texto: 'Anota tu próximo entreno y verás tu progreso aquí.',
        accion: { id: 'entreno', texto: 'Registrar entreno', icono: 'activity' },
      };
    }
    return {
      id: 'primer-entreno',
      texto: '¿Tu primer entreno? Empieza con un plan en casa, sin material.',
      accion: { id: 'planes', texto: 'Empezar en casa', icono: 'home' },
    };
  }
  const meta = Number(d.metaSemanal) || 0;
  const entrenados = Number(d.diasEntrenadosSemana) || 0;
  // Spec 282 (CA-1): el día de descanso del plan se salta esta regla, como un día ya entrenado.
  if (activa('entreno') && (Number(d.ejerciciosHoy) || 0) === 0 && meta > 0 && entrenados < meta && d.descansoPlanHoy !== true) {
    const faltan = meta - entrenados;
    // Spec 282 (CA-2): nunca pide más días de los que quedan en la semana.
    const quedan = Number.isInteger(d.diasQuedanSemana) && d.diasQuedanSemana >= 1 && d.diasQuedanSemana <= 7 ? d.diasQuedanSemana : null;
    const texto =
      quedan !== null && faltan > quedan
        ? `Aún no entrenas hoy. ${plural(quedan, 'Queda', 'Quedan')} ${conNumero(quedan, 'día', 'días')} en la semana.`
        : `Aún no entrenas hoy. Te ${verboFaltar(faltan)} ${textoCantidadDias(faltan)} esta semana.`;
    return {
      id: 'entreno',
      texto,
      accion: { id: 'entreno', texto: 'Empezar ejercicio', icono: 'activity' },
    };
  }
  // Spec 111 (RF-2, D1): sin ninguna comida hoy, lo siguiente es anotarla (a cualquier hora).
  if (activa('comida') && Number.isFinite(d.comidasHoy) && d.comidasHoy === 0) {
    return {
      id: 'comida-pendiente',
      texto: 'Aún no anotas comida hoy.',
      accion: { id: 'comida', texto: 'Registrar comida', icono: 'plus' },
    };
  }
  // Spec 111 (RF-2): por encima del 110 % de la meta nunca se dice «Vas al día».
  const metaKcal = Number(d.metaKcal) || 0;
  const kcal = Number(d.kcal) || 0;
  if (activa('comida') && metaKcal > 0 && kcal * 100 > metaKcal * 110) {
    return {
      id: 'kcal-alta',
      texto: 'Hoy vas por encima de tu meta de calorías.',
      accion: { id: 'nutricion', texto: 'Ver Nutrición', icono: 'pie-chart' },
    };
  }
  const metaProt = Number(d.metaProteinas) || 0;
  const prot = Number(d.proteinas) || 0;
  // Spec 257 (CA-4): solo antes de las 21:00 y si las kcal que quedan alcanzan (5 kcal por gramo que falta).
  const caben = !(metaKcal > 0) || metaKcal - kcal >= (metaProt - prot) * 5;
  if (activa('comida') && hora >= 12 && hora < 21 && caben && metaProt > 0 && prot < metaProt * 0.5) {
    return {
      id: 'proteina',
      texto: `Te faltan ${Math.round(metaProt - prot)} g de proteína hoy. Por ejemplo: ${ejemploProteina(metaProt - prot)}.`,
      accion: { id: 'comida', texto: 'Registrar comida', icono: 'plus' },
    };
  }
  const metaAgua = Number(d.metaAgua) || 0;
  const agua = Number(d.aguaMl) || 0;
  if (activa('agua') && hora >= 15 && metaAgua > 0 && agua < metaAgua * 0.5) {
    return {
      id: 'agua',
      texto: `Te faltan ${formatearLitros(metaAgua - agua)} de agua hoy.`,
      accion: { id: 'agua', texto: '+ 250 ml', icono: 'droplet' },
    };
  }
  // Spec 083, RF-4: sin alarma; sugiere cómo salir del estancamiento.
  if (activa('entreno') && d.estancado?.nombre) {
    return {
      id: 'estancamiento',
      texto: `${d.estancado.nombre} lleva 3 sesiones sin mejorar. Prueba bajar un poco el peso y sumar repeticiones.`,
      accion: { id: 'entreno', texto: 'Ir a Entrenos', icono: 'trending-up' },
    };
  }
  return {
    id: 'al-dia',
    // Spec 226: antes de las 20 h aún queda día.
    texto: hora >= 20 ? 'Vas al día. Sigue así.' : 'Vas bien por ahora.',
    accion: { id: 'semana', texto: 'Ver tu año', icono: 'calendar' },
  };
}

/** Spec 247: la proteína que falta, en comida real. */
export function ejemploProteina(gramos) {
  const g = Math.round(Number(gramos) || 0);
  if (g <= 8) return 'un huevo (6 g)';
  if (g <= 12) return 'un yogur griego (10 g)';
  if (g <= 30) return 'una lata de atún (25 g)';
  const n = Math.round(g / 30);
  return n === 1 ? 'una pechuga de pollo (30 g)' : `${n} pechugas de pollo (30 g cada una)`;
}
