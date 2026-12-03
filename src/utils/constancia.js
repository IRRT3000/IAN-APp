/**
 * Constancia (Spec 116). Lógica pura con fechas locales «YYYY-MM-DD».
 * - RF-1: «Activo 9 de los últimos 14 días» (Inicio) y «Entrenaste 6 de los últimos 14 días» (Entrenos).
 * - RF-2: logros de la tarjeta «Bienvenido de vuelta» (nunca un cero ni un reproche).
 * - RF-3: datos y sugerencia local de «Tu semana pasada».
 * - La clave `@fitness_tracker_constancia_v1`: forma, saneo y tope de 12 semanas (también para el respaldo).
 * Spec 099: solo se cuentan días dentro de una ventana; nunca si fueron consecutivos.
 */
import { esFechaValida } from './dateUtilsLocal';
import { UMBRAL_DIA_COMPLETO } from './resumenNutricion';
import { hayActividad, hayActividadEnAreas } from './actividadDias';
import { inicioSemana } from './estadisticasEstudio';
import { diasEntre, serieTendencia, sumarDias } from './tendenciaPeso';
import { conNumero } from './plural';
import { formatearDecimal, formatearPesoSerie } from './formatoNumero';
import { esCardio, minutosCardio } from './cardio';
import { indexarHistoriales, normalizarNombre, registroEsRecord, resumirSeries, seriesDeRegistro } from './progresoEjercicio';
import { nombreCanonicoEjercicio } from './nombresEjercicio';

export const CLAVE_CONSTANCIA = '@fitness_tracker_constancia_v1';
export const DIAS_VENTANA = 14;
export const MAX_SEMANAS_EXPLICACION = 12;
export const LARGO_EXPLICACION_SEMANA = 300;
export const LARGO_SUGERENCIA_SEMANA = 140;
export const MAX_LOGROS_REGRESO = 2;
export const MAX_DATOS_SEMANA = 3;
/** RF-3: la media de kcal solo con 3 días o más con comidas. */
export const DIAS_MINIMOS_KCAL = 3;

// Espacio sin corte entre la cifra y la unidad: «0,3 kg» nunca se parte con zoom.
const NBSP = '\u00A0';

const esFecha = (f) => typeof f === 'string' && esFechaValida(f);

// ---------------------------------------------------------------------------------------------------------------
// RF-1. Ventana móvil
// ---------------------------------------------------------------------------------------------------------------

/**
 * Fechas (≤ hoy) con actividad según `hayActividad` en un resumen por fecha.
 * Spec 136 (I3): con `{ areas }`, solo cuentan las áreas marcadas (`hayActividadEnAreas`); sin ella, como siempre.
 * @param {Object} resumenPorFecha
 * @param {string} [hoy]
 * @param {{ areas?: string[] }} [opciones]
 */
export function fechasConActividad(resumenPorFecha, hoy, opciones = {}) {
  if (!resumenPorFecha || typeof resumenPorFecha !== 'object') return [];
  const areas = Array.isArray(opciones?.areas) ? opciones.areas : null;
  return Object.keys(resumenPorFecha).filter(
    (f) =>
      esFecha(f) &&
      (!hoy || f <= hoy) &&
      (areas ? hayActividadEnAreas(resumenPorFecha[f], areas) : hayActividad(resumenPorFecha[f]))
  );
}

/**
 * Spec 136 (I3): ¿hoy tiene actividad en alguna de las áreas marcadas? Mismo criterio que la línea de la ventana
 * para los días pasados, pero con los datos de hoy en vivo (los que usa Inicio) más el resumen de hoy.
 * Sin `areas`, cuenta todas (igual que `hayActividad`).
 * @param {{ ejercicios?: number, kcal?: number, aguaMl?: number, minutos?: number, checkin?: Object|null,
 *   resumenHoy?: Object|null, areas?: string[] }} datos
 * @returns {boolean}
 */
export function hoyActivoEnAreas({ ejercicios = 0, kcal = 0, aguaMl = 0, minutos = 0, checkin = null, resumenHoy = null, areas } = {}) {
  const lista = Array.isArray(areas) ? areas : null;
  const cuenta = (clave) => !lista || lista.includes(clave);
  const c = checkin && typeof checkin === 'object' ? checkin : {};
  const enVivo =
    (cuenta('entreno') && (Number(ejercicios) || 0) > 0) ||
    (cuenta('comida') && (Number(kcal) || 0) > 0) ||
    (cuenta('agua') && (Number(aguaMl) || 0) > 0) ||
    (cuenta('estudio') && (Number(minutos) || 0) > 0) ||
    (cuenta('animo') && Number.isInteger(c.animo)) ||
    (cuenta('sueno') && (Number(c.suenoHoras) || 0) > 0);
  return enVivo || (lista ? hayActividadEnAreas(resumenHoy, lista) : hayActividad(resumenHoy));
}

/**
 * Días activos en los últimos `dias` días (hoy incluido).
 * @param {{ fechas: Iterable<string>, hoy: string, dias?: number, primera?: string|null }} params
 *   `fechas`: días con actividad; `primera`: primer día con actividad de todo el historial (si se sabe).
 * @returns {{ activos: number, total: number, desdeInicio: boolean }|null} null sin hoy válido o sin historial.
 */
export function ventanaActividad({ fechas, hoy, dias = DIAS_VENTANA, primera = null } = {}) {
  if (!esFecha(hoy)) return null;
  const validas = [...new Set(Array.from(fechas ?? []).filter((f) => esFecha(f) && f <= hoy))];
  let inicio = esFecha(primera) && primera <= hoy ? primera : null;
  validas.forEach((f) => {
    if (inicio === null || f < inicio) inicio = f;
  });
  if (inicio === null) return null;
  const desde = sumarDias(hoy, -(dias - 1));
  const activos = validas.filter((f) => f >= desde).length;
  const total = Math.min(dias, diasEntre(inicio, hoy) + 1);
  return { activos, total, desdeInicio: total < dias };
}

/**
 * Texto de la ventana, o null si no hay días activos (nunca «0 de 14»).
 * @param {{ activos: number, total: number, desdeInicio: boolean }|null} v
 * @param {'Activo'|'Entrenaste'} verbo
 */
export function textoVentana(v, verbo = 'Activo') {
  if (!v || !(v.activos > 0) || !(v.total > 0)) return null;
  // Spec 136 (I2): con un solo día en la ventana, «Activo hoy» y no «Activo 1 de 1 día».
  if (v.total === 1) return `${verbo} hoy`;
  // Spec 182: «desde tu primer registro» (con «desde que empezaste» se leía como el primer día de entreno de la vida).
  // Spec 282: sin denominador mientras la ventana es corta (anotar días hacia atrás no la empeora).
  if (v.desdeInicio) return `${verbo} ${conNumero(v.activos, 'día', 'días')} desde tu primer registro`;
  return `${verbo} ${v.activos} de los últimos ${conNumero(v.total, 'día', 'días')}`;
}

/** Spec 196 (CA-1): la ventana de la cifra en corto: «Últimos 14 días» o «Desde tu primer registro». */
export function textoVentanaCorta(v) {
  if (!v || !(v.total > 0)) return null;
  return v.desdeInicio ? 'Desde tu primer registro' : `Últimos ${conNumero(v.total, 'día', 'días')}`;
}

/** B1: en los primeros 21 días de enero la ventana y la semana pasada también miran diciembre. */
export const DIAS_ENERO_CON_ANIO_ANTERIOR = 21;
export const necesitaAnioAnterior = (hoy) =>
  esFecha(hoy) && hoy.slice(5, 7) === '01' && Number(hoy.slice(8, 10)) <= DIAS_ENERO_CON_ANIO_ANTERIOR;

// ---------------------------------------------------------------------------------------------------------------
// Spec 150. «Tu constancia» en Inicio: mapa de 8 semanas y días activos (Spec 099)
// ---------------------------------------------------------------------------------------------------------------

export const SEMANAS_CONSTANCIA = 8;

/**
 * Celdas del mapa compacto: `semanas` × 7 días, de lunes a domingo, terminando en la semana de `hoy`.
 * Fechas locales con `sumarDias`/`inicioSemana` (nunca `toISOString` ni `new Date("YYYY-MM-DD")`).
 * @param {Iterable<string>} fechas - días con actividad
 * @param {string} hoy
 * @param {number} [semanas]
 * @returns {Array<{ fecha: string, activo: boolean, futuro: boolean }>} vacío sin `hoy` válido.
 */
export function celdasConstancia(fechas, hoy, semanas = SEMANAS_CONSTANCIA) {
  if (!esFecha(hoy)) return [];
  const n = Number.isInteger(semanas) && semanas > 0 ? semanas : SEMANAS_CONSTANCIA;
  const activas = new Set(Array.from(fechas ?? []).filter((f) => esFecha(f) && f <= hoy));
  const inicio = sumarDias(inicioSemana(hoy), -7 * (n - 1));
  return Array.from({ length: n * 7 }, (_, i) => {
    const fecha = sumarDias(inicio, i);
    return { fecha, activo: activas.has(fecha), futuro: fecha > hoy };
  });
}

/**
 * Cifra grande de «Tu constancia»: «9 de 14 días activos» con `ventanaActividad` (hoy incluido). null sin actividad.
 * @param {Iterable<string>} fechas
 * @param {string} hoy
 * @param {string|null} [primera] - primer día con actividad de todo el historial (si se sabe)
 */
export function textoDiasActivosVentana(fechas, hoy, primera = null) {
  const v = ventanaActividad({ fechas, hoy, primera });
  if (!v || !(v.activos > 0)) return null;
  // Spec 182: con un solo día en la ventana, «1 día activo» y no «1 de 1 día activo».
  if (v.total === 1) return conNumero(v.activos, 'día activo', 'días activos');
  // Spec 282 (CA-3): sin «de N» mientras la ventana es corta.
  if (v.desdeInicio) return conNumero(v.activos, 'día activo', 'días activos');
  return `${v.activos} de ${conNumero(v.total, 'día activo', 'días activos')}`;
}

/** Días activos (no futuros) en las celdas del mapa. */
export const diasActivosEnCeldas = (celdas) => (Array.isArray(celdas) ? celdas.filter((c) => c?.activo && !c.futuro).length : 0);

/** «20 días activos en 8 semanas». */
export const textoDiasActivosSemanas = (n, semanas = SEMANAS_CONSTANCIA) =>
  `${conNumero(Math.max(0, Math.floor(Number(n) || 0)), 'día activo', 'días activos')} en ${conNumero(semanas, 'semana', 'semanas')}`;

/**
 * Resumen para lector de pantalla: «Activo 9 de los últimos 14 días, 20 días activos en 8 semanas».
 * @param {Iterable<string>} fechas
 * @param {string} hoy
 * @param {string|null} [primera]
 */
export function resumenAccesibleConstancia(fechas, hoy, primera = null) {
  if (!esFecha(hoy)) return '';
  const ventana = textoVentana(ventanaActividad({ fechas, hoy, primera }), 'Activo');
  const enSemanas = textoDiasActivosSemanas(diasActivosEnCeldas(celdasConstancia(fechas, hoy)));
  return ventana ? `${ventana}, ${enSemanas}` : enSemanas;
}

// ---------------------------------------------------------------------------------------------------------------
// B2. Días con actividad de todo el historial (un solo pase)
// ---------------------------------------------------------------------------------------------------------------

/**
 * Días con actividad (mismo criterio que `hayActividad`) en todo el historial, sin mirar el año.
 * @param {{ entrenamientos?: Array, comidas?: Array, agua?: Object, sesionesEstudio?: Array, checkins?: Object }} listas
 * @param {{ hoy?: string }} [opciones]
 * @returns {{ total: number, primera: string|null, ultimaAntesDeHoy: string|null, hoyContado: boolean }}
 *   `ultimaAntesDeHoy`: último día con actividad antes de `hoy` (para el regreso cuando el resumen no lo trae).
 */
export function contarDiasConActividadTotal(listas = {}, opciones = {}) {
  const hoy = esFecha(opciones?.hoy) ? opciones.hoy : null;
  const dias = new Map();
  const dia = (fecha) => {
    if (!esFecha(fecha) || (hoy && fecha > hoy)) return null;
    if (!dias.has(fecha)) dias.set(fecha, { entrenamientos: [], comidasCount: 0, aguaMl: 0, minutosEstudio: 0, animo: null, suenoHoras: null });
    return dias.get(fecha);
  };
  (Array.isArray(listas.entrenamientos) ? listas.entrenamientos : []).forEach((e) => {
    dia(e?.fecha)?.entrenamientos.push(e);
  });
  (Array.isArray(listas.comidas) ? listas.comidas : []).forEach((c) => {
    const d = dia(c?.fecha);
    if (d) d.comidasCount += 1;
  });
  const agua = listas.agua && typeof listas.agua === 'object' ? listas.agua : {};
  Object.keys(agua).forEach((fecha) => {
    const ml = Number(agua[fecha]);
    if (!(ml > 0)) return;
    const d = dia(fecha);
    if (d) d.aguaMl = ml;
  });
  (Array.isArray(listas.sesionesEstudio) ? listas.sesionesEstudio : []).forEach((s) => {
    const minutos = Number(s?.minutos);
    if (!(minutos > 0)) return;
    const d = dia(s?.fecha);
    if (d) d.minutosEstudio += minutos;
  });
  const checkins = listas.checkins && typeof listas.checkins === 'object' ? listas.checkins : {};
  Object.keys(checkins).forEach((fecha) => {
    const c = checkins[fecha];
    if (!c || typeof c !== 'object') return;
    const d = dia(fecha);
    if (!d) return;
    if (Number.isInteger(c.animo)) d.animo = c.animo;
    if (Number(c.suenoHoras) > 0) d.suenoHoras = Number(c.suenoHoras);
  });
  let total = 0;
  let primera = null;
  let ultimaAntesDeHoy = null;
  let hoyContado = false;
  dias.forEach((d, fecha) => {
    if (!hayActividad(d)) return;
    total += 1;
    if (primera === null || fecha < primera) primera = fecha;
    if (fecha === hoy) hoyContado = true;
    else if ((!hoy || fecha < hoy) && (ultimaAntesDeHoy === null || fecha > ultimaAntesDeHoy)) ultimaAntesDeHoy = fecha;
  });
  return { total, primera, ultimaAntesDeHoy, hoyContado };
}

// ---------------------------------------------------------------------------------------------------------------
// RF-2. «Bienvenido de vuelta»
// ---------------------------------------------------------------------------------------------------------------

/** El récord más reciente de fuerza: `{ ejercicio, pesoKg, fecha }` o null. */
export function ultimoRecord(entrenamientos) {
  const lista = (Array.isArray(entrenamientos) ? entrenamientos : []).filter(
    (r) => !esCardio(r) && esFecha(r?.fecha)
  );
  if (lista.length === 0) return null;
  const indice = indexarHistoriales(lista);
  let mejor = null;
  lista.forEach((r) => {
    if (mejor && (r.fecha < mejor.fecha || (r.fecha === mejor.fecha && (Number(r.creadoEn) || 0) <= mejor.creadoEn))) return;
    // Solo un récord de peso máximo: el texto nunca muestra un peso menor que uno anterior (un récord de 1RM sí
    // podría serlo con más repeticiones).
    const pesoKg = resumirSeries(seriesDeRegistro(r)).pesoMaximo;
    if (!(pesoKg > 0)) return;
    const historial = indice.get(normalizarNombre(r.ejercicio)) ?? [];
    const anteriores = historial.filter((dia) => dia.fecha < r.fecha);
    if (anteriores.length === 0 || pesoKg <= Math.max(...anteriores.map((d) => d.pesoMaximo))) return;
    mejor = { ejercicio: nombreCanonicoEjercicio(r.ejercicio), pesoKg, fecha: r.fecha, creadoEn: Number(r.creadoEn) || 0 };
  });
  return mejor ? { ejercicio: mejor.ejercicio, pesoKg: mejor.pesoKg, fecha: mejor.fecha } : null;
}

/**
 * Cambio de la tendencia de peso (Spec 081) entre el primer y el último punto, redondeado a 0,1 kg.
 * @param {Array<{ fecha: string, pesoKg: number }>} puntos - de `seriePeso`, ascendente
 * @returns {number|null}
 */
export function cambioTendencia(puntos) {
  const serie = serieTendencia(Array.isArray(puntos) ? puntos : []);
  if (serie.length < 2) return null;
  const delta = serie[serie.length - 1].tendenciaExacta - serie[0].tendenciaExacta;
  const redondeado = Math.round(delta * 10) / 10;
  return Object.is(redondeado, -0) ? 0 : redondeado;
}

/** «12 h», «1,5 h» o «45 min»; null con 0 o sin dato. */
export function textoTiempoEstudio(minutos) {
  const m = Math.round(Number(minutos) || 0);
  if (!(m > 0)) return null;
  if (m < 60) return `${formatearDecimal(m, { decimales: 0 })}${NBSP}min`;
  return `${formatearDecimal(m / 60, { decimales: 1 })}${NBSP}h`;
}

/**
 * Hasta 2 logros reales, en el orden de RF-2. Ninguno con 0.
 * @param {{ diasTotales?: number, record?: Object|null, cambioPesoKg?: number|null, objetivo?: string,
 *   minutosMes?: number }} datos
 * @returns {string[]}
 */
export function logrosRegreso({ diasTotales = 0, record = null, cambioPesoKg = null, objetivo = null, minutosMes = 0 } = {}) {
  const logros = [];
  const dias = Math.floor(Number(diasTotales) || 0);
  if (dias > 0) logros.push(`Llevas ${conNumero(dias, 'día registrado', 'días registrados')} en total`);
  if (record && record.ejercicio && record.pesoKg > 0) {
    logros.push(`Tu último récord: ${record.ejercicio} ${formatearPesoSerie(record.pesoKg)}${NBSP}kg`);
  }
  const cambio = Number(cambioPesoKg);
  if (Number.isFinite(cambio) && Math.abs(cambio) >= 0.1) {
    const kg = `${formatearDecimal(Math.abs(cambio), { decimales: 1 })}${NBSP}kg`;
    // Solo si va en la dirección del objetivo: bajar con «Definición», subir con «Volumen».
    if (cambio < 0 && objetivo === 'Definición') logros.push(`Has bajado ${kg} desde que empezaste`);
    if (cambio > 0 && objetivo === 'Volumen') logros.push(`Has subido ${kg} desde que empezaste`);
  }
  const estudio = textoTiempoEstudio(minutosMes);
  if (estudio) logros.push(`${estudio} de estudio este mes`);
  return logros.slice(0, MAX_LOGROS_REGRESO);
}

/** Minutos de estudio del mes de `hoy` (hasta hoy) en el resumen por fecha. */
export function minutosEstudioMes(resumenPorFecha, hoy) {
  if (!esFecha(hoy) || !resumenPorFecha || typeof resumenPorFecha !== 'object') return 0;
  const prefijo = hoy.slice(0, 8);
  return Object.keys(resumenPorFecha).reduce((total, f) => {
    if (!esFecha(f) || !f.startsWith(prefijo) || f > hoy) return total;
    const m = Number(resumenPorFecha[f]?.minutosEstudio);
    return total + (m > 0 ? m : 0);
  }, 0);
}

/** Fecha de la última actividad antes del regreso (`hoy − diasSinActividad`), o null. */
export function ultimaActividadAntesDe(hoy, diasSin) {
  if (!esFecha(hoy) || !Number.isFinite(diasSin) || diasSin < 1) return null;
  return sumarDias(hoy, -diasSin);
}

// ---------------------------------------------------------------------------------------------------------------
// RF-3. «Tu semana pasada»
// ---------------------------------------------------------------------------------------------------------------

/** Lunes de la semana anterior a la de `hoy`. */
export const lunesSemanaPasada = (hoy) => sumarDias(inicioSemana(hoy), -7);

/**
 * Datos de la semana pasada (lunes a domingo) o null si no tuvo actividad.
 * @param {{ resumenPorFecha: Object, metaKcal?: number|null, puntosPeso?: Array, hoy: string, primeraActividad?: string|null }} params
 *   `puntosPeso`: de `seriePeso` (todo el historial, ascendente).
 *   `primeraActividad`: Spec 258, primer día con registro de todo el historial (sin él, `diasPosibles` = 7).
 *   Spec 265: `metaAgua` (ml), `entrenamientos` (historial completo, para los récords) y `metaDiasEstudio` (meta
 *   semanal en días cuando cuenta estudio). Sin ellos, sus campos quedan en null (o 0 en `records`).
 *   Spec 277: `metaDiasEntreno` (meta semanal en días cuando cuenta entrenos); sin ella, `metaEntreno` es null.
 */
export function datosSemanaPasada({
  resumenPorFecha,
  metaKcal = null,
  puntosPeso = [],
  hoy,
  primeraActividad = null,
  metaAgua = null,
  entrenamientos = null,
  metaDiasEstudio = null,
  metaDiasEntreno = null,
} = {}) {
  if (!esFecha(hoy)) return null;
  const lunes = lunesSemanaPasada(hoy);
  const fechas = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
  const resumen = resumenPorFecha && typeof resumenPorFecha === 'object' ? resumenPorFecha : {};
  const diasActivos = fechas.filter((f) => hayActividad(resumen[f])).length;
  if (diasActivos === 0) return null;

  const meta = Number(metaKcal) > 0 ? Math.round(Number(metaKcal)) : null;
  // Spec 258 (CA-3): con meta, un día por debajo del 40 % es un día a medias y no entra en la media.
  const conComidas = fechas.filter(
    (f) =>
      (Number(resumen[f]?.comidasCount) || 0) > 0 &&
      !(meta && (Number(resumen[f]?.calorias) || 0) < meta * UMBRAL_DIA_COMPLETO)
  );
  const kcal =
    conComidas.length >= DIAS_MINIMOS_KCAL
      ? {
          media: Math.round(conComidas.reduce((s, f) => s + (Number(resumen[f]?.calorias) || 0), 0) / conComidas.length),
          meta,
          dias: conComidas.length,
        }
      : null;

  const domingo = fechas[6];
  const serie = serieTendencia((Array.isArray(puntosPeso) ? puntosPeso : []).filter((p) => esFecha(p?.fecha) && p.fecha <= domingo));
  const enSemana = serie.filter((p) => p.fecha >= lunes);
  let peso = null;
  if (enSemana.length >= 2) {
    const delta = Math.round((enSemana[enSemana.length - 1].tendenciaExacta - enSemana[0].tendenciaExacta) * 10) / 10;
    peso = {
      cambioKg: Object.is(delta, -0) ? 0 : delta,
      pesos: enSemana.length,
      // Spec 265 (CA-3): primer y último pesaje real de la semana.
      primerKg: enSemana[0].pesoKg,
      ultimoKg: enSemana[enSemana.length - 1].pesoKg,
    };
  }

  const estudioMin = Math.round(fechas.reduce((s, f) => s + (Number(resumen[f]?.minutosEstudio) || 0), 0));
  // Spec 265 (CA-5): sueño, ánimo, agua, cardio y récords de la semana; solo agregados.
  const diasSueno = fechas.filter((f) => Number(resumen[f]?.suenoHoras) > 0);
  const sueno = diasSueno.length
    ? {
        media: Math.round((diasSueno.reduce((s, f) => s + Number(resumen[f].suenoHoras), 0) / diasSueno.length) * 10) / 10,
        dias: diasSueno.length,
      }
    : null;
  const diasAnimo = fechas.filter((f) => Number.isInteger(resumen[f]?.animo) && resumen[f].animo >= 1 && resumen[f].animo <= 5);
  const animo = diasAnimo.length
    ? { media: Math.round(diasAnimo.reduce((s, f) => s + resumen[f].animo, 0) / diasAnimo.length), dias: diasAnimo.length }
    : null;
  const diasAgua = fechas.filter((f) => (Number(resumen[f]?.aguaMl) || 0) > 0);
  const agua = diasAgua.length
    ? {
        mediaMl: Math.round(diasAgua.reduce((s, f) => s + Number(resumen[f].aguaMl), 0) / diasAgua.length),
        meta: Number(metaAgua) > 0 ? Math.round(Number(metaAgua)) : null,
        dias: diasAgua.length,
      }
    : null;
  const cardioMin = fechas.reduce((s, f) => s + minutosCardio(resumen[f]?.entrenamientos), 0);
  let records = 0;
  if (Array.isArray(entrenamientos)) {
    const indice = indexarHistoriales(entrenamientos);
    records = fechas
      .flatMap((f) => (Array.isArray(resumen[f]?.entrenamientos) ? resumen[f].entrenamientos : []))
      .filter((r) => registroEsRecord(entrenamientos, r, indice)).length;
  }
  // Spec 265 (CA-6): meta semanal en días de estudio.
  const metaEstudio =
    Number(metaDiasEstudio) > 0
      ? { meta: Number(metaDiasEstudio), dias: fechas.filter((f) => (Number(resumen[f]?.minutosEstudio) || 0) > 0).length }
      : null;
  // Spec 256 (CA-4): días con al menos un entreno (mismo criterio que `hayActividad`).
  const diasEntreno = fechas.filter((f) => resumen[f]?.entrenamientos?.length > 0).length;
  // Spec 277 (CA-1): meta semanal en días de entreno.
  const metaEntreno = Number(metaDiasEntreno) > 0 ? { meta: Number(metaDiasEntreno), dias: diasEntreno } : null;
  // Spec 258 (CA-3): días de la semana desde el primer registro en la app (7 si empezó antes o no se sabe).
  const diasPosibles =
    esFecha(primeraActividad) && primeraActividad > lunes
      ? Math.max(1, Math.min(7, diasEntre(primeraActividad, domingo) + 1))
      : 7;

  return {
    lunes,
    diasActivos,
    kcal,
    peso,
    estudioMin: estudioMin > 0 ? estudioMin : null,
    diasEntreno,
    diasPosibles,
    sueno,
    animo,
    agua,
    minutosCardio: cardioMin > 0 ? cardioMin : null,
    records,
    metaEstudio,
    metaEntreno,
  };
}

/** Las 1 a 3 líneas visibles de la tarjeta, en el orden de RF-3. */
export function lineasSemanaPasada(datos) {
  if (!datos) return [];
  const lineas = [`Activo ${datos.diasActivos} de ${datos.diasPosibles ?? 7} días`];
  // Spec 277 (CA-2): la meta semanal de entreno, también con 0 días.
  if (datos.metaEntreno) {
    const { dias, meta } = datos.metaEntreno;
    lineas.push(
      dias >= meta
        ? `Meta de entreno cumplida: ${conNumero(dias, 'día', 'días')} con entreno`
        : `Entrenaste ${dias} de ${conNumero(meta, 'día', 'días')} de tu meta`
    );
  }
  // Spec 265 (CA-6): la meta semanal de estudio, sin línea con 0 días.
  if (datos.metaEstudio?.dias > 0) {
    const { dias, meta } = datos.metaEstudio;
    lineas.push(
      dias >= meta
        ? `Meta de estudio cumplida: ${conNumero(dias, 'día', 'días')} con estudio`
        : `Estudiaste ${dias} de ${conNumero(meta, 'día', 'días')} de tu meta`
    );
  }
  if (datos.kcal) {
    const media = formatearDecimal(datos.kcal.media, { decimales: 0 });
    lineas.push(
      datos.kcal.meta
        ? `Media de ${media}${NBSP}kcal frente a una meta de ${formatearDecimal(datos.kcal.meta, { decimales: 0 })}${NBSP}kcal`
        : `Media de ${media}${NBSP}kcal al día`
    );
  }
  if (datos.peso) {
    const c = datos.peso.cambioKg;
    const kg = `${formatearDecimal(Math.abs(c), { decimales: 1 })}${NBSP}kg`;
    lineas.push(c < 0 ? `Tu tendencia de peso bajó ${kg}` : c > 0 ? `Tu tendencia de peso subió ${kg}` : 'Tu tendencia de peso se mantuvo estable');
  }
  if (datos.estudioMin) lineas.push(`${textoTiempoEstudio(datos.estudioMin)} de estudio`);
  return lineas.slice(0, MAX_DATOS_SEMANA);
}

/** Sugerencia local de una línea, sin regaños (tabla corta de reglas). */
export function sugerenciaSemana(datos) {
  if (!datos) return null;
  // Spec 265 (CA-1): con todos los días posibles cubiertos no se piden más días.
  const posibles = datos.diasPosibles ?? 7;
  // Spec 277 (CA-3): con meta de entreno, se apunta a esa meta y no a «3 días» de cualquier registro.
  if (datos.metaEntreno) {
    if (datos.metaEntreno.dias < datos.metaEntreno.meta)
      return `Esta semana, apunta a tus ${conNumero(datos.metaEntreno.meta, 'día', 'días')} de entreno.`;
  } else if (datos.diasActivos <= 2 && datos.diasActivos < posibles)
    return 'Esta semana, prueba con 3 días: un vaso de agua anotado ya cuenta.';
  if (datos.kcal?.meta) {
    const r = datos.kcal.media / datos.kcal.meta;
    // Spec 265 (CA-2): «anotar cada comida» solo si hubo días activos sin comidas completas.
    if (r < 0.9)
      return datos.kcal.dias < datos.diasActivos
        ? 'Anotar cada comida te ayudará a acercarte a tu meta de kcal.'
        : 'Suma un tentempié al día para acercarte a tu meta de kcal.';
    if (r > 1.1) return 'Una comida algo más ligera al día te acercará a tu meta de kcal.';
  }
  if (datos.diasActivos >= 5) return 'Buen ritmo. Repite lo que te funcionó la semana pasada.';
  if (datos.diasActivos >= posibles) return 'Registraste todos los días posibles. Mantén ese ritmo esta semana.';
  return 'Intenta sumar un día activo más que la semana pasada.';
}

// ---------------------------------------------------------------------------------------------------------------
// Clave `@fitness_tracker_constancia_v1`
// ---------------------------------------------------------------------------------------------------------------

export const CONSTANCIA_VACIA = Object.freeze({ regresoCerradoTrasActividad: null, semanaSaltada: null, explicaciones: {} });

const esTextoHasta = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;

/** ¿Es una explicación guardada válida? `{ explicacion, sugerencia }` */
export const esExplicacionSemanaValida = (e) =>
  Boolean(
    e &&
      typeof e === 'object' &&
      !Array.isArray(e) &&
      esTextoHasta(e.explicacion, LARGO_EXPLICACION_SEMANA) &&
      esTextoHasta(e.sugerencia, LARGO_SUGERENCIA_SEMANA)
  );

/** Un lunes válido (las explicaciones y «Saltar» van por semana). */
const esLunes = (f) => esFecha(f) && inicioSemana(f) === f;

/**
 * Deja solo lo válido: fechas reales (sin `new Date("YYYY-MM-DD")`), lunes en las semanas, explicaciones
 * válidas y como mucho las 12 semanas más recientes. Nunca lanza; sin `__proto__`.
 */
export function sanearConstancia(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return { ...CONSTANCIA_VACIA, explicaciones: {} };
  const crudas = v.explicaciones && typeof v.explicaciones === 'object' && !Array.isArray(v.explicaciones) ? v.explicaciones : {};
  const semanas = Object.keys(crudas)
    .filter((k) => k !== '__proto__' && esLunes(k) && esExplicacionSemanaValida(crudas[k]))
    .sort()
    .slice(-MAX_SEMANAS_EXPLICACION);
  const explicaciones = {};
  semanas.forEach((k) => {
    explicaciones[k] = { explicacion: crudas[k].explicacion, sugerencia: crudas[k].sugerencia };
    // Spec 265 (CA-7): la firma de las áreas y de Físico con que se pidió.
    if (esTextoHasta(crudas[k].firma, 120)) explicaciones[k] = { ...explicaciones[k], firma: crudas[k].firma };
  });
  return {
    regresoCerradoTrasActividad: esFecha(v.regresoCerradoTrasActividad) ? v.regresoCerradoTrasActividad : null,
    semanaSaltada: esLunes(v.semanaSaltada) ? v.semanaSaltada : null,
    explicaciones,
  };
}
