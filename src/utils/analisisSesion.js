/**
 * «Analizar mi sesión» de Entrenos (Spec 115, RF-4): contexto, prompt, esquema y validación. Funciones puras.
 * Solo viajan los nombres de los ejercicios (limpios), las series (peso y reps), «la última vez» y los récords
 * previos. Nunca las notas libres, el perfil ni la clave.
 */
import { soloFuerza } from './cardio';
import { EJEMPLO_NUMEROS_CON_CIFRAS, REGLA_NUMEROS_CON_CIFRAS, REGLA_ORTOGRAFIA, recortarTextoIA } from './textoIA';
import { formatearPesoSerie } from './formatoNumero';
import { fechaLegibleIA, humanizarFechasISO } from './dateUtilsLocal';
import { nombreCanonicoEjercicio } from './nombresEjercicio';
import {
  historialEjercicio,
  normalizarNombre,
  recordsEjercicio,
  registroEsRecord,
  seriesCompletasDeRegistro,
  ultimaSesionEjercicio,
} from './progresoEjercicio';

/** Una clave por día (como `PREFIJO_RESUMEN_ESTUDIO`): el respaldo y «Borrar todo» la cubren por prefijo. */
export const PREFIJO_ANALISIS_SESION = '@fitness_tracker_analisis_sesion_';
export const MAX_DIAS_ANALISIS_SESION = 60;
/**
 * Límites de LECTURA (`esAnalisisSesionValido`): los análisis largos ya guardados siguen siendo válidos (Spec 149, CA-3).
 * Spec 264 (CA-4): también los de `validarAnalisisSesion`, para no guardar cortado lo que se pasa un poco del prompt.
 */
export const LARGO_RESUMEN_SESION = 240;
export const MAX_PUNTOS_SESION = 3;
export const LARGO_PUNTO_SESION = 160;
/** Límites de GENERACIÓN (lo que pide el prompt): veredicto de una frase y puntos cortos (Spec 149, CA-1). */
export const LARGO_VEREDICTO_SESION = 90;
export const LARGO_PUNTO_CORTO_SESION = 90;
export const LARGO_SUGERENCIA_SESION = 200;
export const MAX_EJERCICIOS_SESION = 15;
export const MAX_SERIES_POR_EJERCICIO = 20;
const LARGO_NOMBRE = 80;

/** Esquema de respuesta en el formato OpenAPI de Gemini. */
export const ESQUEMA_ANALISIS_SESION = Object.freeze({
  type: 'OBJECT',
  properties: {
    resumen: { type: 'STRING' },
    puntos: { type: 'ARRAY', items: { type: 'STRING' } },
    sugerencia: {
      type: 'OBJECT',
      nullable: true,
      properties: {
        ejercicio: { type: 'STRING' },
        texto: { type: 'STRING' },
      },
      required: ['ejercicio', 'texto'],
      propertyOrdering: ['ejercicio', 'texto'],
    },
  },
  required: ['resumen', 'puntos', 'sugerencia'],
  propertyOrdering: ['resumen', 'puntos', 'sugerencia'],
});

/** Mismo criterio que `limpiarTextoUsuario` de `gemini.js` (sin importarlo: evita el ciclo con el servicio). */
const limpiarNombre = (texto) =>
  Array.from(String(texto ?? '').replace(/\s+/g, ' ').trim())
    .slice(0, LARGO_NOMBRE)
    .join('')
    .replace(/"/g, "'");

const esFechaTexto = (fecha) => typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha);

/** «YYYY-MM-DD» real (sin `new Date`): mes 1–12 y día dentro del mes, con años bisiestos. */
export function esFechaAnalisisValida(fecha) {
  if (!esFechaTexto(fecha)) return false;
  const [y, m, d] = fecha.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1) return false;
  const bisiesto = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const dias = [31, bisiesto ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  return d <= dias;
}

/**
 * Spec 121: todas las series (con las de calentamiento, que cuentan en el número de series del día). Una de
 * calentamiento lleva `calentamiento: true` y una asistida `asistida: true` con la ayuda en `peso`, para que el
 * texto diga «peso corporal − 20 kg» y no «0 kg».
 */
const seriesUtiles = (series) =>
  (Array.isArray(series) ? series : [])
    .filter((s) => s.peso > 0 || s.repeticiones > 0)
    .slice(0, MAX_SERIES_POR_EJERCICIO)
    .map((s) => ({
      peso: s.peso,
      reps: s.repeticiones,
      ...(s.tipo === 'calentamiento' ? { calentamiento: true } : {}),
      ...(s.asistida === true ? { asistida: true } : {}),
      ...(s.segundos === true ? { segundos: true } : {}),
    }));

/** Spec 121: el volumen no cuenta el calentamiento y una asistida pesa 0 kg. Spec 126: ni las series en segundos. */
const volumenSeries = (series) =>
  series.reduce((a, s) => (s.calentamiento || s.segundos ? a : a + (s.asistida ? 0 : s.peso) * s.reps), 0);

/** Firma de los registros de fuerza del día: cambia si se añade o se borra un ejercicio. */
export const firmaSesion = (registros) =>
  soloFuerza(Array.isArray(registros) ? registros : [])
    .map((r) => String(r?.id ?? ''))
    .sort()
    .join('|');

/**
 * Spec 268 (CA-6): firma de las series de fuerza del día: cambia si cambia el peso, las repeticiones o las marcas
 * (tipo, asistida, segundos) de cualquier serie, y no al reordenar los registros.
 */
export const firmaSeriesSesion = (registros) =>
  JSON.stringify(
    soloFuerza(Array.isArray(registros) ? registros : [])
      .map((r) => ({
        id: String(r?.id ?? ''),
        series: seriesCompletasDeRegistro(r).map((s) => [
          s.peso,
          s.repeticiones,
          s.tipo ?? null,
          s.asistida === true,
          s.segundos === true,
        ]),
      }))
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  );

/**
 * Resumen local de la sesión de fuerza de `fecha`.
 * @param {Array} registrosDelDia - registros de ese día, en el orden de la sesión
 * @param {Array} historial - todos los entrenamientos (para «la última vez» y los récords previos)
 * @param {string} fecha - «YYYY-MM-DD» local
 */
export function construirContextoSesion(registrosDelDia, historial, fecha) {
  const fuerza = soloFuerza(Array.isArray(registrosDelDia) ? registrosDelDia : []).filter((r) => r?.fecha === fecha);
  const todos = Array.isArray(historial) ? historial : [];
  const anteriores = todos.filter((r) => esFechaTexto(r?.fecha) && r.fecha < fecha);

  const grupos = [];
  const porClave = new Map();
  fuerza.forEach((registro) => {
    const clave = normalizarNombre(registro?.ejercicio);
    if (!clave) return;
    if (!porClave.has(clave)) {
      const grupo = {
        clave,
        original: registro.ejercicio,
        nombre: limpiarNombre(nombreCanonicoEjercicio(registro.ejercicio)),
        registros: [],
      };
      porClave.set(clave, grupo);
      grupos.push(grupo);
    }
    porClave.get(clave).registros.push(registro);
  });

  const ejercicios = grupos.slice(0, MAX_EJERCICIOS_SESION).map((grupo) => {
    const series = seriesUtiles(grupo.registros.flatMap((r) => seriesCompletasDeRegistro(r)));
    const ultima = ultimaSesionEjercicio(anteriores, grupo.original);
    const records = recordsEjercicio(historialEjercicio(anteriores, grupo.original));
    return {
      nombre: grupo.nombre,
      series,
      ultimaVez: ultima ? { fecha: ultima.fecha, series: seriesUtiles(ultima.seriesTodas) } : null,
      recordPrevio: records
        ? {
            pesoMaximo: records.pesoMaximo?.valor ?? 0,
            mejor1RM: records.mejor1RM?.valor ?? 0,
            // Spec 264 (CA-7): récords sin peso (Spec 260).
            mejoresReps: records.mejoresReps?.valor ?? 0,
            mejorTiempo: records.mejorTiempo?.valor ?? 0,
          }
        : null,
      esRecord: grupo.registros.some((r) => registroEsRecord(todos, r)),
    };
  });

  const totalSeries = ejercicios.reduce((n, e) => n + e.series.length, 0);
  const volumen = ejercicios.reduce((v, e) => v + volumenSeries(e.series), 0);
  return {
    fecha,
    ejercicios,
    totalSeries,
    volumen: Math.round(volumen * 100) / 100,
    hayFuerza: ejercicios.some((e) => e.series.length > 0),
    firma: firmaSesion(fuerza),
    firmaSeries: firmaSeriesSesion(fuerza),
  };
}

const textoSerie = (s) => {
  // Spec 126 (RF-7): una plancha se cuenta en segundos («40 s»).
  const base = s.segundos
    ? `${s.reps} s`
    : s.asistida
    ? `peso corporal − ${formatearPesoSerie(s.peso)} kg × ${s.reps}`
    : s.peso > 0
      ? `${formatearPesoSerie(s.peso)} kg × ${s.reps}`
      : `${s.reps} repeticiones`; // Spec 264 (CA-6): «peso corporal × 16» se leía como una carga.
  return s.calentamiento ? `${base} (calentamiento)` : base;
};
const textoSeries = (series) => (series.length ? series.map(textoSerie).join(', ') : 'sin series');

/** Spec 264 (CA-6): todas las series sin peso, ni asistidas ni en segundos. */
const esSoloPesoCorporal = (series) =>
  series.length > 0 && series.every((s) => s.peso <= 0 && !s.asistida && !s.segundos);

/** Spec 264 (CA-7): solo las cifras mayores que 0 y el 1RM estimado si no repite el peso máximo. Sin cifras, null. */
const textoRecordPrevio = (r) => {
  const partes = [];
  if (r.pesoMaximo > 0) partes.push(`peso máximo ${formatearPesoSerie(r.pesoMaximo)} kg`);
  if (r.pesoMaximo > 0 && r.mejor1RM > 0 && r.mejor1RM !== r.pesoMaximo) {
    partes.push(`1RM estimado ${formatearPesoSerie(r.mejor1RM)} kg`);
  }
  if (r.mejoresReps > 0) partes.push(`mejor serie ${r.mejoresReps} repeticiones`);
  if (r.mejorTiempo > 0) partes.push(`mejor tiempo ${r.mejorTiempo} s`);
  return partes.length ? `   Récord previo: ${partes.join('; ')}` : null;
};

const antes = (previo, texto) => (previo > 0 ? ` (antes ${texto})` : '');

/** Spec 264 (CA-7): qué récord supera hoy, con una sola cifra. Las cifras de hoy no cuentan el calentamiento. */
const textoRecordHoy = (e) => {
  const r = e.recordPrevio;
  if (!r) return '   Hoy supera su récord previo.';
  const hoy = e.series.filter((s) => !s.calentamiento);
  const conCarga = hoy.filter((s) => !s.asistida && !s.segundos);
  const peso = conCarga.reduce((m, s) => Math.max(m, s.peso), 0);
  // Como `maxReps` (Spec 260): repeticiones sin peso efectivo, asistidas incluidas.
  const reps = hoy.filter((s) => !s.segundos && (s.asistida || s.peso <= 0)).reduce((m, s) => Math.max(m, s.reps), 0);
  const segundos = hoy.filter((s) => s.segundos).reduce((m, s) => Math.max(m, s.reps), 0);
  if (peso > r.pesoMaximo) {
    const previo = `${formatearPesoSerie(r.pesoMaximo)} kg`;
    return `   Hoy supera su récord de peso máximo: ${formatearPesoSerie(peso)} kg${antes(r.pesoMaximo, previo)}.`;
  }
  if (reps > r.mejoresReps) return `   Hoy supera su récord de repeticiones: ${reps}${antes(r.mejoresReps, r.mejoresReps)}.`;
  if (segundos > r.mejorTiempo) {
    return `   Hoy supera su récord de tiempo: ${segundos} s${antes(r.mejorTiempo, `${r.mejorTiempo} s`)}.`;
  }
  if (peso <= 0) return '   Hoy supera su récord previo.'; // Sin peso, el 1RM estimado no aplica.
  return '   Hoy supera su 1RM estimado (es un cálculo, no un peso levantado).';
};

/** Prompt del análisis (RF-4). Sin notas, perfil ni clave. */
export function construirPromptAnalisisSesion(c) {
  const bloques = c.ejercicios
    .map((e, i) => {
      const corporal = esSoloPesoCorporal(e.series) ? ' (con su peso corporal)' : '';
      const lineas = [`${i + 1}. "${e.nombre}"${corporal}: ${textoSeries(e.series)}`];
      lineas.push(e.ultimaVez ? `   La última vez (${fechaLegibleIA(e.ultimaVez.fecha)}): ${textoSeries(e.ultimaVez.series)}` : '   La última vez: primera vez que lo registra');
      const previo = e.recordPrevio ? textoRecordPrevio(e.recordPrevio) : null;
      if (previo) lineas.push(previo);
      if (e.esRecord) lineas.push(textoRecordHoy(e));
      return lineas.join('\n');
    })
    .join('\n');
  return `Actúa como un entrenador de fuerza sobrio y cercano. Analiza esta sesión de gimnasio registrada en una app.

SESIÓN (${fechaLegibleIA(c.fecha)}): ${c.ejercicios.length} ejercicios, ${c.totalSeries} series, volumen ${formatearPesoSerie(c.volumen)} kg.
${bloques}

REGLAS:
1. Usa solo los datos de arriba; no inventes cifras, ejercicios ni sensaciones.
2. Compara con «la última vez» cuando exista (más peso, más reps o menos) y menciona los récords.
3. Nada médico. Sin emojis. Español neutro, en segunda persona. Habla solo de esta sesión y de la última vez.
4. "resumen": el veredicto de la sesión en UNA sola frase citable, máximo ${LARGO_VEREDICTO_SESION} caracteres, sin emojis.
5. "puntos": de 1 a ${MAX_PUNTOS_SESION} observaciones concretas, máximo ${LARGO_PUNTO_CORTO_SESION} caracteres cada una.
6. "sugerencia": una idea para la próxima vez sobre UNO de los ejercicios de la lista, con "ejercicio" escrito exactamente como aparece entre comillas; o null si no hay nada útil que sugerir.
7. Si mencionas una fecha, escríbela como «el domingo 29 de noviembre» o «la última vez»; nunca en formato AAAA-MM-DD.
8. ${REGLA_NUMEROS_CON_CIFRAS} ${EJEMPLO_NUMEROS_CON_CIFRAS}
9. Si citas el peso de una serie, cítalo tal como está en los datos; no digas que todas las series fueron con el mismo peso si no es así.
10. ${REGLA_ORTOGRAFIA}
11. En los ejercicios con su peso corporal, habla de repeticiones (por ejemplo, «llegaste a 16 repeticiones de fondos»); no escribas «peso corporal» como si fuera un peso.
12. Menciona cada récord una sola vez y con una sola cifra.
13. Los puntos interpretan la sesión (progreso, constancia, qué cambió) y no repiten la lista de series ni el total de kilos que ya se ven en la pantalla. Usa solo la cifra que hace falta para la observación.

Devuelve solo el objeto JSON del esquema.`;
}

/** Spec 264 (CA-3): recorta por frase o palabra con «…» (lo usa también la imagen para compartir). */
export const recortarTextoSesion = recortarTextoIA;

/**
 * Valida y normaliza la respuesta de Gemini. `null` si no sirve.
 * `sugerencia.ejercicio` debe ser uno de los enviados (si no, la sugerencia es `null`).
 * @param {Object} json
 * @param {string[]} nombres - nombres de los ejercicios enviados
 */
export function validarAnalisisSesion(json, nombres = []) {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return null;
  const resumen = recortarTextoSesion(humanizarFechasISO(json.resumen), LARGO_RESUMEN_SESION);
  if (!resumen || !Array.isArray(json.puntos)) return null;
  const puntos = json.puntos
    .map((p) => recortarTextoSesion(humanizarFechasISO(p), LARGO_PUNTO_SESION))
    .filter(Boolean)
    .slice(0, MAX_PUNTOS_SESION);
  let sugerencia = null;
  const s = json.sugerencia;
  if (s && typeof s === 'object' && !Array.isArray(s)) {
    const clave = normalizarNombre(typeof s.ejercicio === 'string' ? s.ejercicio : '');
    const elegido = clave ? (Array.isArray(nombres) ? nombres : []).find((n) => normalizarNombre(n) === clave) : null;
    const texto = recortarTextoSesion(humanizarFechasISO(s.texto), LARGO_SUGERENCIA_SESION);
    if (elegido && texto) sugerencia = { ejercicio: elegido, texto };
  }
  return { resumen, puntos, sugerencia };
}

const esTextoHasta = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;

/** ¿Es una entrada guardada válida? `{ fecha, analisis: { resumen, puntos, sugerencia }, creadoEn, firma }` */
export function esAnalisisSesionValido(entrada) {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) return false;
  if (!esFechaAnalisisValida(entrada.fecha)) return false;
  if (!Number.isFinite(entrada.creadoEn)) return false;
  if (entrada.firma !== undefined && typeof entrada.firma !== 'string') return false;
  if (entrada.firmaSeries !== undefined && typeof entrada.firmaSeries !== 'string') return false;
  const a = entrada.analisis;
  if (!a || typeof a !== 'object' || Array.isArray(a)) return false;
  if (!esTextoHasta(a.resumen, LARGO_RESUMEN_SESION)) return false;
  if (!Array.isArray(a.puntos) || a.puntos.length > MAX_PUNTOS_SESION) return false;
  if (!a.puntos.every((p) => esTextoHasta(p, LARGO_PUNTO_SESION))) return false;
  if (a.sugerencia === null) return true;
  const s = a.sugerencia;
  return Boolean(
    s && typeof s === 'object' && !Array.isArray(s) && esTextoHasta(s.ejercicio, LARGO_NOMBRE) && esTextoHasta(s.texto, LARGO_SUGERENCIA_SESION)
  );
}
