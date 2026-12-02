/**
 * Cardio por tiempo (Spec 097). Lógica pura: sin AsyncStorage ni objetos Date.
 * El cardio vive en la misma lista que la fuerza con `tipo: 'cardio'`; todo lo que es de fuerza
 * (historial, récords, «Última vez», estancamiento, compartir, recientes) lo filtra con `esCardio`/`soloFuerza`.
 */
import { numeroEstricto } from './entradaNumerica';
import { formatearDecimal } from './formatoNumero';
import { nombreCanonicoEjercicio, normalizarTextoEjercicio } from './nombresEjercicio';

export const ACTIVIDADES_CARDIO = [
  { id: 'caminar', etiqueta: 'Caminar' },
  { id: 'correr', etiqueta: 'Correr' },
  { id: 'bici', etiqueta: 'Bici' },
  { id: 'nadar', etiqueta: 'Nadar' },
  // Spec 233
  { id: 'yoga', etiqueta: 'Yoga o pilates' },
  // Spec 227
  { id: 'futbol', etiqueta: 'Fútbol' },
  // Spec 259 (CA-1): baile y zumba con nombre propio.
  { id: 'baile', etiqueta: 'Baile o zumba' },
  // Spec 222: spinning, aeróbicos y otras clases.
  { id: 'clase', etiqueta: 'Clase (spinning, aeróbicos)' },
  { id: 'otra', etiqueta: 'Otra' },
];
export const ACTIVIDAD_POR_DEFECTO = 'caminar';
// Spec 106 (D4): el mismo tope de 720 minutos que el estudio.
export const MINUTOS_CARDIO_MAX = 720;
export const DISTANCIA_MIN_KM = 0.1;
export const DISTANCIA_MAX_KM = 200;
export const NOMBRE_CARDIO_MAX = 40;

export const MENSAJES_CARDIO = {
  minutos: `Escribe los minutos en números enteros, de 1 a ${MINUTOS_CARDIO_MAX}.`,
  distancia: `La distancia va de ${formatearDecimal(DISTANCIA_MIN_KM)} a ${formatearDecimal(DISTANCIA_MAX_KM)} km.`,
  nombre: 'Escribe el nombre de la actividad.',
  nombreLargo: `El nombre tiene como máximo ${NOMBRE_CARDIO_MAX} caracteres.`,
  actividad: 'Elige una actividad.',
};

export const esCardio = (registro) => registro?.tipo === 'cardio';

/** Solo los registros de fuerza (los antiguos sin `tipo` también lo son). Acepta algo que no sea un arreglo. */
export const soloFuerza = (lista) => (Array.isArray(lista) ? lista.filter((r) => !esCardio(r)) : []);

const actividadValida = (id) => ACTIVIDADES_CARDIO.some((a) => a.id === id);
export const etiquetaActividad = (id) => ACTIVIDADES_CARDIO.find((a) => a.id === id)?.etiqueta ?? '';

// Spec 105 (RF-f3): palabras de búsqueda que son cardio, ya normalizadas (sin acentos y en minúsculas).
const PALABRAS_CARDIO = [
  ['caminar', ['caminar', 'caminata', 'andar', 'pasear']],
  ['correr', ['correr', 'trotar', 'carrera']],
  ['bici', ['bici', 'bicicleta', 'ciclismo']],
  ['nadar', ['nadar', 'natacion']],
  ['yoga', ['yoga', 'pilates']],
  ['futbol', ['futbol', 'soccer', 'futbito']],
  ['baile', ['baile', 'bailar', 'zumba', 'danza']],
  ['clase', ['clase', 'spinning']],
];

// Igual que `normalizarNombre` de progresoEjercicio (que importa este archivo: copiarla evita el ciclo).
const normalizarBusqueda = (texto) =>
  String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

/**
 * Actividad de cardio que busca alguien en el catálogo de fuerza («Caminata» → 'caminar'), o null.
 * Coincide si la búsqueda es una de las palabras o empieza por ella.
 */
export function actividadCardioDeBusqueda(texto) {
  const busqueda = normalizarBusqueda(texto);
  if (!busqueda) return null;
  const encontrada = PALABRAS_CARDIO.find(([, palabras]) => palabras.some((p) => busqueda.startsWith(p)));
  return encontrada ? encontrada[0] : null;
}

/**
 * Valida el formulario de cardio sobre el texto crudo (Spec 092: nada se corrige en silencio).
 * @returns {{ valido: true, datos: { actividad, ejercicio, minutos, distanciaKm } } | { valido: false, errores: Object }}
 */
export function validarCardio({ actividad, nombreOtra, minutosTexto, distanciaTexto } = {}) {
  const errores = {};
  let ejercicio = '';
  if (!actividadValida(actividad)) {
    errores.actividad = MENSAJES_CARDIO.actividad;
  } else if (actividad === 'otra') {
    ejercicio = String(nombreOtra ?? '').trim();
    if (!ejercicio) errores.nombre = MENSAJES_CARDIO.nombre;
    else if (ejercicio.length > NOMBRE_CARDIO_MAX) errores.nombre = MENSAJES_CARDIO.nombreLargo;
  } else {
    ejercicio = etiquetaActividad(actividad);
  }

  const crudoMin = String(minutosTexto ?? '').trim();
  const minutos = /^\d+$/.test(crudoMin) ? Number(crudoMin) : NaN;
  if (!Number.isInteger(minutos) || minutos < 1 || minutos > MINUTOS_CARDIO_MAX) {
    errores.minutos = MENSAJES_CARDIO.minutos;
  }

  const crudoDist = String(distanciaTexto ?? '').trim();
  let distanciaKm = null;
  if (crudoDist) {
    const n = numeroEstricto(crudoDist);
    const redondeado = Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
    if (!Number.isFinite(redondeado) || redondeado < DISTANCIA_MIN_KM || redondeado > DISTANCIA_MAX_KM) {
      errores.distancia = MENSAJES_CARDIO.distancia;
    } else {
      distanciaKm = redondeado;
    }
  }

  if (Object.keys(errores).length > 0) return { valido: false, errores };
  return { valido: true, datos: { actividad, ejercicio, minutos, distanciaKm } };
}

/** Revalida datos ya convertidos (los que llegan a storage). Devuelve los datos limpios o null. */
export function sanearDatosCardio(datos) {
  if (!datos || typeof datos !== 'object') return null;
  const { minutos, distanciaKm } = datos;
  if (typeof minutos !== 'number' && typeof minutos !== 'string') return null;
  if (distanciaKm !== null && distanciaKm !== undefined && typeof distanciaKm !== 'number') return null;
  const r = validarCardio({
    actividad: datos.actividad,
    nombreOtra: datos.ejercicio,
    minutosTexto: String(minutos),
    distanciaTexto: distanciaKm === null || distanciaKm === undefined ? '' : String(distanciaKm),
  });
  return r.valido ? r.datos : null;
}

/** «2,5», «10» o «2,25»: coma decimal, sin ceros sobrantes. */
export function formatearKm(km) {
  const n = Math.round(Number(km) * 100) / 100;
  if (!Number.isFinite(n)) return '';
  return String(n).replace('.', ',');
}

// Number(null) es 0 (INC-019): sin distancia no pasa el > 0.
const tieneDistancia = (r) => Number.isFinite(Number(r?.distanciaKm)) && Number(r?.distanciaKm) > 0;

/** «Caminar · 30 min · 2,5 km» o «Caminar · 30 min». */
export function textoCardio(registro) {
  const nombre = String(registro?.ejercicio ?? '').trim() || 'Cardio';
  const partes = [nombre, `${Number(registro?.minutos) || 0} min`];
  if (tieneDistancia(registro)) partes.push(`${formatearKm(registro.distanciaKm)} km`);
  return partes.join(' · ');
}

/** Línea del contexto para Gemini: «Correr: 30 min, 2,5 km (cardio)». */
export function textoCardioGemini(registro) {
  const nombre = String(registro?.ejercicio ?? '').trim() || 'Cardio';
  const distancia = tieneDistancia(registro) ? `, ${formatearKm(registro.distanciaKm)} km` : '';
  return `${nombre}: ${Number(registro?.minutos) || 0} min${distancia} (cardio)`;
}

// Spec 259 (CA-2): MET por actividad para estimar las kcal gastadas (solo informativo).
const MET_CARDIO = { caminar: 3.5, correr: 9.8, bici: 7.5, nadar: 7, yoga: 3, futbol: 7, baile: 6.5, clase: 6.5, otra: 5 };

/** Kcal estimadas de un cardio (MET × peso × horas, redondeado a 10), o null sin peso (30–300 kg) o sin minutos. */
export function kcalCardio(registro, pesoKg) {
  const peso = Number(pesoKg);
  const minutos = Number(registro?.minutos);
  const met = MET_CARDIO[registro?.actividad];
  if (!met || !Number.isFinite(peso) || peso < 30 || peso > 300 || !Number.isFinite(minutos) || minutos <= 0) return null;
  return Math.round((met * peso * minutos) / 60 / 10) * 10;
}

/** Minutos de cardio de una lista (la de un día, normalmente). */
export const minutosCardio = (lista) =>
  (Array.isArray(lista) ? lista : []).reduce((acc, r) => acc + (esCardio(r) ? Number(r.minutos) || 0 : 0), 0);

/** «1 ejercicio», «3 ejercicios» (Spec 117: una sola copia; la usan Inicio y el resumen del día). */
export const textoEjercicios = (n) => (n === 1 ? '1 ejercicio' : `${n} ejercicios`);

/** «0 ejercicios», «1 ejercicio», «30 min de cardio» o «2 ejercicios y 30 min de cardio». */
export function textoEntrenoDia(lista) {
  // Spec 214: cuenta ejercicios distintos, no registros (las rondas de una superserie se guardan por separado).
  const fuerza = new Set(
    soloFuerza(lista).map((r, i) => normalizarTextoEjercicio(nombreCanonicoEjercicio(String(r?.ejercicio ?? ''))) || `#${i}`)
  ).size;
  const minutos = minutosCardio(lista);
  if (minutos <= 0) return textoEjercicios(fuerza);
  const cardio = `${minutos} min de cardio`;
  return fuerza > 0 ? `${textoEjercicios(fuerza)} y ${cardio}` : cardio;
}

/**
 * Estado inicial del formulario: vacío al crear o con los datos del registro al editar.
 * Spec 125: al crear, `minutosIniciales` (entero de 1 a 720) ya viene puesto; va en el estado inicial, así que no
 * cuenta como cambio y cerrar no pregunta por descartar.
 */
export function formularioCardioInicial(registro, actividadInicial = null, minutosIniciales = null) {
  if (!esCardio(registro)) {
    // Spec 105 (RF-f3): al venir de la búsqueda del catálogo, con esa actividad ya elegida (solo al crear).
    const actividad = actividadValida(actividadInicial) ? actividadInicial : ACTIVIDAD_POR_DEFECTO;
    const minutos =
      Number.isInteger(minutosIniciales) && minutosIniciales >= 1 && minutosIniciales <= MINUTOS_CARDIO_MAX ? String(minutosIniciales) : '';
    return { actividad, nombreOtra: '', minutosTexto: minutos, distanciaTexto: '' };
  }
  const actividad = actividadValida(registro.actividad) ? registro.actividad : 'otra';
  return {
    actividad,
    nombreOtra: actividad === 'otra' ? String(registro.ejercicio ?? '') : '',
    minutosTexto: Number(registro.minutos) > 0 ? String(registro.minutos) : '',
    distanciaTexto: tieneDistancia(registro) ? formatearKm(registro.distanciaKm) : '',
  };
}

/** ¿El formulario cambió desde que se abrió? Punto de enganche para confirmar el descarte (Spec 096). */
export const formularioCardioCambiado = (inicial, actual) =>
  ['actividad', 'nombreOtra', 'minutosTexto', 'distanciaTexto'].some(
    (k) => String(inicial?.[k] ?? '') !== String(actual?.[k] ?? '')
  );
