/**
 * «Mi próxima sesión» (Spec 271): la regla de la app que decide la progresión sugerida de un ejercicio de fuerza.
 * Lógica pura: sin AsyncStorage, React ni objetos Date (la fecha de referencia de la edad llega por parámetro).
 * No cambia `objetivoDeHoy` de Live Mode (Spec 083): esta regla solo se ve en «Ver progreso».
 */
import { esFechaValida } from './dateUtilsLocal';
import { esCardio } from './cardio';
import { esEjercicioDeTiempo } from './ejercicioDeTiempo';
import { esMenorDeEdad } from './metaNutricional';
import { partesFechaISO } from './validacionAlta';
import { detectarEstancamiento } from './objetivoSerie';
import { formatearPesoSerie, pesoATexto } from './formatoNumero';
import { conNumero } from './plural';
import { normalizarNombre, resumirSeries, seriesCompletasDeRegistro, seriesDeRegistro } from './progresoEjercicio';
import { FACTOR_PESO_RARO, PESO_PREVIO_MIN_COMPARAR, PESO_RARO_KG, REPS_RARAS } from './validacionSeries';
import { MAX_SERIES, PESO_SERIE_MAX, REPS_MAX } from './entradaNumerica';
import { nombreParaClave } from './explicacionProgreso';
import { esCopiaSinTocar } from './copiaSerie';

export const SESIONES_MINIMAS = 3;
export const SESIONES_PARA_SUBIR = 2;
export const TOPE_SUBIDA = 0.05;
export const FACTOR_DESCARGA = 0.9;
export const PASO_SEGUNDOS = 5;
export const TOPE_REPS_CARGA = 15;
export const SEGUNDOS_MAX = 3600;
// Descarga por bajada: 4 sesiones o más y el peso máximo de las 4 últimas bajando estrictamente (3 bajadas).
export const SESIONES_BAJADA = 4;
export const PIE_PROGRESION = 'Si sientes dolor, para y consulta a un profesional.';

const NBSP = ' ';
const EPS = 1e-9;
const redondear2 = (n) => Math.round(n * 100) / 100;
const esMancuerna = (implemento) => implemento === 'Mancuerna';

/**
 * Sesiones de fuerza del ejercicio, una por fecha y en orden ascendente: `{ fecha, implemento, series, asistida }`.
 * `series` son las que cuentan para récords (sin calentamiento; la asistida a 0 kg). El implemento es el del último
 * registro del día por `creadoEn`, como `ultimaSesionEjercicio`.
 */
export function sesionesDeEjercicio(entrenamientos, nombre) {
  const clave = normalizarNombre(nombre);
  if (!clave || !Array.isArray(entrenamientos)) return [];
  const porFecha = new Map();
  entrenamientos.forEach((r, idx) => {
    if (esCardio(r) || !esFechaValida(r?.fecha) || normalizarNombre(r?.ejercicio) !== clave) return;
    porFecha.set(r.fecha, [...(porFecha.get(r.fecha) ?? []), { r, idx, t: Number(r.creadoEn) || 0 }]);
  });
  return [...porFecha.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([fecha, lista]) => {
      const delDia = [...lista].sort((a, b) => a.t - b.t || a.idx - b.idx);
      return {
        fecha,
        implemento: String(delDia[delDia.length - 1].r?.implemento ?? ''),
        series: delDia.flatMap(({ r }) => seriesDeRegistro(r)),
        asistida: delDia.some(({ r }) => seriesCompletasDeRegistro(r).some((s) => s.asistida === true)),
      };
    });
}

const serieEnRango = (s) => {
  const tope = s.segundos === true ? SEGUNDOS_MAX : REPS_RARAS;
  return s.peso <= PESO_RARO_KG && s.repeticiones >= 1 && s.repeticiones <= tope;
};

const pesoMaximo = (sesion) => sesion.series.reduce((m, s) => Math.max(m, s.peso), 0);

const mediana = (valores) => {
  const orden = [...valores].sort((a, b) => a - b);
  const mitad = Math.floor(orden.length / 2);
  return orden.length % 2 === 1 ? orden[mitad] : (orden[mitad - 1] + orden[mitad]) / 2;
};

/**
 * CA-9: quita las series fuera de rango y, después, las sesiones con un peso máximo de más del doble de la mediana
 * de las demás (si esa mediana es de 20 kg o más). `ignoradas` cuenta las sesiones quitadas enteras.
 */
export function limpiarSesiones(sesiones) {
  const lista = Array.isArray(sesiones) ? sesiones : [];
  const conSeries = lista.filter((s) => s.series.length > 0);
  const filtradas = conSeries
    .map((s) => ({ ...s, series: s.series.filter(serieEnRango).map((x) => ({ ...x })) }))
    .filter((s) => s.series.length > 0);
  const maximos = filtradas.map(pesoMaximo);
  const validas = filtradas.filter((s, i) => {
    const otros = maximos.filter((_, j) => j !== i);
    if (otros.length === 0) return true;
    const m = mediana(otros);
    return !(m >= PESO_PREVIO_MIN_COMPARAR && maximos[i] > FACTOR_PESO_RARO * m);
  });
  return { validas, ignoradas: conSeries.length - validas.length };
}

/** Regla 2: 'tiempo' | 'corporal' | 'carga'. */
export function modoEjercicio(nombre, ultima) {
  const series = Array.isArray(ultima?.series) ? ultima.series : [];
  if (esEjercicioDeTiempo(nombre) || (series.length > 0 && series.every((s) => s.segundos === true))) return 'tiempo';
  if (ultima?.implemento === 'Corporal' || (series.length > 0 && series.every((s) => s.peso === 0))) return 'corporal';
  return 'carga';
}

/**
 * Regla 3: objetivo de la primera rutina que tiene el ejercicio. `{ series, repeticiones }` solo si `repeticiones`
 * es un entero > 0; `series` es null si no es un entero > 0 (entonces cuentan las de la última sesión).
 * Si el ejercicio está en varias rutinas con objetivos distintos, manda la primera de la lista.
 */
export function objetivoDeRutina(rutinas, nombre) {
  const clave = normalizarNombre(nombre);
  if (!clave || !Array.isArray(rutinas)) return null;
  for (const rutina of rutinas) {
    const ejercicios = Array.isArray(rutina?.ejercicios) ? rutina.ejercicios : [];
    const item = ejercicios.find((e) => normalizarNombre(e?.ejercicio) === clave);
    if (item) {
      if (!Number.isInteger(item.repeticiones) || item.repeticiones <= 0) return null;
      return {
        series: Number.isInteger(item.series) && item.series > 0 ? item.series : null,
        repeticiones: item.repeticiones,
      };
    }
  }
  return null;
}

/** Regla 6: incremento de peso (escalón del implemento con tope del 5 %). 0 si no llega al mínimo. */
export function incrementoProgresion(peso, implemento) {
  const p = Number(peso) || 0;
  if (p <= 0) return 0;
  const mancuerna = esMancuerna(implemento);
  const escalon = mancuerna ? (p >= 10 ? 2 : 1) : 2.5;
  const paso = mancuerna ? 1 : 0.5;
  const inc = Math.floor(Math.min(escalon, p * TOPE_SUBIDA) / paso + EPS) * paso;
  return inc >= paso ? inc : 0;
}

/** Descarga: al múltiplo de 2,5 kg (1 kg en mancuerna) hacia abajo. */
export function redondearAbajo(peso, implemento) {
  const paso = esMancuerna(implemento) ? 1 : 2.5;
  return redondear2(Math.floor((Number(peso) || 0) / paso + EPS) * paso);
}

/** Regla 8: menor de 18, sin fecha de nacimiento válida o sin alta completa. */
export function tratarComoMenor(perfil, fechaReferencia) {
  if (perfil?.onboardingCompletado !== true) return true;
  if (partesFechaISO(perfil.fechaNacimiento) === null) return true;
  return esMenorDeEdad(perfil, fechaReferencia);
}

/** En carga, las series con el peso máximo de la sesión; en peso corporal y tiempo, todas. */
const seriesDeTrabajo = (sesion, modo) => {
  if (modo !== 'carga') return sesion.series;
  const max = pesoMaximo(sesion);
  return sesion.series.filter((s) => s.peso === max);
};

const bajandoEnLasUltimas = (validas) => {
  if (validas.length < SESIONES_BAJADA) return false;
  const maximos = validas.slice(-SESIONES_BAJADA).map(pesoMaximo);
  return maximos.every((m, i) => i === 0 || m < maximos[i - 1]);
};

/**
 * Regla 5. `menor` es true por defecto: si el llamador lo olvida, nunca se sugiere subir peso.
 * `previas` (Spec 279): en carga y sin rutina, las series de la última sesión con menos peso que el máximo, en su
 * orden; vacío en descarga, pocos datos, peso corporal, tiempo y con rutina.
 * @returns {{ tipo: string, modo: string, series: Array<{ peso: number, repeticiones: number, segundos?: true }>,
 *   previas: Array<{ peso: number, repeticiones: number }>, basadaEn: string|null, motivo: Object }}
 */
export function decidirProgresion({ entrenamientos, nombre, rutinas = [], menor = true } = {}) {
  const { validas, ignoradas } = limpiarSesiones(sesionesDeEjercicio(entrenamientos, nombre));
  const ultima = validas[validas.length - 1] ?? null;
  const modo = ultima ? modoEjercicio(nombre, ultima) : esEjercicioDeTiempo(nombre) ? 'tiempo' : 'carga';
  const basadaEn = ultima ? ultima.fecha : null;
  const base = { modo, basadaEn };
  const motivoDe = (codigo, extra = {}) => ({ codigo, ignoradas, limitadoPorEdad: false, ...extra });

  if (validas.length < SESIONES_MINIMAS) {
    return {
      ...base,
      tipo: 'pocosDatos',
      series: [],
      previas: [],
      motivo: motivoDe('pocosDatos', { sesiones: validas.length, necesarias: SESIONES_MINIMAS }),
    };
  }

  const ruta = objetivoDeRutina(rutinas, nombre);
  const trabajoUltima = seriesDeTrabajo(ultima, modo);
  const objSeries = ruta?.series ?? trabajoUltima.length;
  const objReps = ruta?.repeticiones ?? trabajoUltima[0].repeticiones;
  const peso = modo === 'carga' ? pesoMaximo(ultima) : 0;
  const previas =
    modo === 'carga' && !ruta
      ? ultima.series.filter((s) => s.peso < peso).map(({ peso: p, repeticiones }) => ({ peso: p, repeticiones }))
      : [];
  const conPrevias = { ...base, previas };
  const tope = modo === 'carga' ? TOPE_REPS_CARGA : modo === 'tiempo' ? SEGUNDOS_MAX : REPS_RARAS;
  const paso = modo === 'tiempo' ? PASO_SEGUNDOS : 1;
  const armar = (pesoSerie, reps) =>
    reps.map((r) => ({ peso: pesoSerie, repeticiones: r, ...(modo === 'tiempo' ? { segundos: true } : {}) }));
  const iguales = (r) => Array.from({ length: objSeries }, () => r);

  const repetir = (extra) => ({ ...conPrevias, tipo: 'repetir', series: armar(peso, iguales(objReps)), motivo: extra });
  // Spec 279 (CA-3): repetir por una serie corta son las series de trabajo de la última vez tal cual, rellenas con
  // `objReps` hasta `objSeries` si la rutina pide más o recortadas a `objSeries` si pide menos.
  const repetirComoLaUltima = (extra) => {
    const hechas = trabajoUltima.map((s) => s.repeticiones);
    const reps = [...hechas, ...Array.from({ length: Math.max(0, objSeries - hechas.length) }, () => objReps)];
    return { ...conPrevias, tipo: 'repetir', series: armar(peso, reps.slice(0, objSeries)), motivo: extra };
  };
  // Sin rutina, el objetivo de cada sesión son las repeticiones de su propia primera serie de trabajo.
  // Spec 279 (CA-1): `serie` es la posición en la sesión, con las de menos peso; null si la sesión está completa.
  const faltante = (sesion) => {
    const trabajo = seriesDeTrabajo(sesion, modo);
    const meta = ruta?.repeticiones ?? trabajo[0].repeticiones;
    const corta = trabajo.findIndex((s) => s.repeticiones < meta);
    if (corta >= 0) {
      return { serie: sesion.series.indexOf(trabajo[corta]) + 1, hechas: trabajo[corta].repeticiones, meta };
    }
    return trabajo.length < objSeries ? { faltanSeries: true, hechas: trabajo.length, objetivo: objSeries } : null;
  };
  const completada = (sesion) => faltante(sesion) === null;
  // Spec 284 (CA-7): la primera serie parte de lo hecho la última vez si superó el objetivo; nunca pide menos.
  const subirRepsPrimera = (codigo, extra = {}) => {
    const primera = Math.max(objReps, trabajoUltima[0]?.repeticiones ?? objReps) + paso;
    if (primera > tope) return repetirComoLaUltima(motivoDe('topeReps', { tope, ...extra }));
    const reps = iguales(objReps).map((r, i) => (i === 0 ? primera : r));
    return { ...conPrevias, tipo: 'subirReps', series: armar(peso, reps), motivo: motivoDe(codigo, { soloPrimera: true, ...extra }) };
  };

  if (ultima.asistida) return repetir(motivoDe('asistida'));

  if (modo === 'carga') {
    const historial = validas.map((s) => ({ fecha: s.fecha, ...resumirSeries(s.series) }));
    const codigo = detectarEstancamiento(historial) ? 'estancamiento' : bajandoEnLasUltimas(validas) ? 'pesoBajando' : null;
    const pesoDescarga = redondearAbajo(peso * FACTOR_DESCARGA, ultima.implemento);
    if (codigo && pesoDescarga > 0) {
      return {
        ...base,
        tipo: 'descarga',
        previas: [],
        series: armar(pesoDescarga, iguales(objReps)),
        motivo: motivoDe(codigo, { pesoAnterior: peso }),
      };
    }
  }

  // Spec 284 (CA-6): en carga, la penúltima puede tener menos peso que la última, pero al menos el 95 % (sin
  // descargas); con más peso no cuenta. Índice 0 penúltima, 1 última.
  const ultimas = validas.slice(-SESIONES_PARA_SUBIR);
  const pesoValePara2 = (s, i) => {
    if (i === ultimas.length - 1) return pesoMaximo(s) === peso;
    return pesoMaximo(s) <= peso && pesoMaximo(s) >= peso * (1 - TOPE_SUBIDA) - EPS;
  };
  const dosCompletadas = ultimas.every(completada) && (modo !== 'carga' || ultimas.every(pesoValePara2));
  if (dosCompletadas) {
    if (modo !== 'carga') {
      const reps = iguales(objReps + paso);
      if (objReps + paso > tope) return repetir(motivoDe('topeReps', { tope }));
      return { ...conPrevias, tipo: 'subirReps', series: armar(0, reps), motivo: motivoDe('dosCompletadas', { soloPrimera: false }) };
    }
    if (menor) return subirRepsPrimera('dosCompletadas', { limitadoPorEdad: true });
    const incremento = incrementoProgresion(peso, ultima.implemento);
    if (incremento === 0) return subirRepsPrimera('incrementoPequeno');
    return {
      ...conPrevias,
      tipo: 'subirPeso',
      series: armar(redondear2(peso + incremento), iguales(objReps)),
      motivo: motivoDe('dosCompletadas', { incremento }),
    };
  }

  if (completada(ultima)) return subirRepsPrimera('ultimaCompletada');
  const corta = faltante(ultima);
  return repetirComoLaUltima(motivoDe('serieCorta', corta));
}

const kg = (peso) => `${formatearPesoSerie(peso)}${NBSP}kg`;
const seg = (n) => `${formatearPesoSerie(n)}${NBSP}s`;

const PORQUE_SUBIR = {
  dosCompletadas: 'Completaste todas las series en tus 2 últimas sesiones.',
  ultimaCompletada: 'Completaste todas las series la última vez.',
  incrementoPequeno: 'Con este peso, el siguiente escalón sería demasiado grande: antes suma repeticiones.',
};

/** CA-11: `{ titulo, porque }` fijos, con espacio duro antes de «kg» y «s». */
export function textoProgresion(decision) {
  const { tipo, modo, series = [], motivo = {} } = decision ?? {};
  const primera = series[0] ?? { peso: 0, repeticiones: 0 };
  if (tipo === 'pocosDatos') {
    const extra = motivo.ignoradas > 0
      ? ` No conté ${conNumero(motivo.ignoradas, 'sesión', 'sesiones')} con datos fuera de lo normal.`
      : '';
    return {
      titulo: 'Necesito más sesiones para recomendarte',
      porque: `Llevas ${motivo.sesiones ?? 0} de ${motivo.necesarias ?? SESIONES_MINIMAS}.${extra}`,
    };
  }
  if (tipo === 'subirPeso') {
    return {
      titulo: `Próxima vez: ${kg(primera.peso)} × ${series.map((s) => s.repeticiones).join(', ')}`,
      porque: PORQUE_SUBIR.dosCompletadas,
    };
  }
  if (tipo === 'subirReps') {
    let titulo;
    if (motivo.soloPrimera) {
      const meta = modo === 'tiempo' ? seg(primera.repeticiones) : `${primera.repeticiones} repeticiones`;
      titulo = modo === 'carga'
        ? `Mantén ${kg(primera.peso)} y busca ${meta} en la primera serie`
        : `Busca ${meta} en la primera serie`;
    } else {
      titulo = modo === 'tiempo'
        ? `Próxima vez: ${series.map((s) => seg(s.repeticiones)).join(', ')}`
        : `Próxima vez: ${series.map((s) => s.repeticiones).join(', ')} repeticiones`;
    }
    return { titulo, porque: PORQUE_SUBIR[motivo.codigo] ?? PORQUE_SUBIR.ultimaCompletada };
  }
  if (tipo === 'descarga') {
    return {
      titulo: `Toca una sesión ligera: ${conNumero(series.length, 'serie', 'series')} con ${kg(primera.peso)}`,
      porque: motivo.codigo === 'pesoBajando'
        ? `Tu peso máximo bajó en cada una de tus ${SESIONES_BAJADA} últimas sesiones.`
        : 'Llevas 3 sesiones sin superar tu mejor marca.',
    };
  }
  const titulo = modo === 'carga'
    ? `Repite ${kg(primera.peso)} × ${series.map((s) => s.repeticiones).join(', ')}`
    : modo === 'tiempo'
      ? `Repite ${series.map((s) => seg(s.repeticiones)).join(', ')}`
      : `Repite ${series.map((s) => s.repeticiones).join(', ')} repeticiones`;
  const unidad = modo === 'tiempo' ? seg : (n) => conNumero(n, 'repetición', 'repeticiones');
  const porque = motivo.codigo === 'asistida'
    ? 'La última vez usaste ayuda en alguna serie.'
    : motivo.codigo === 'topeReps'
      ? 'Ya llegas al máximo de repeticiones que sugerimos.'
      : motivo.faltanSeries
        ? `La última vez hiciste ${motivo.hechas} de ${conNumero(motivo.objetivo, 'serie', 'series')}.`
        : `La última vez la serie ${motivo.serie} se quedó en ${motivo.hechas} de ${unidad(motivo.meta)}.`;
  return { titulo, porque };
}

/** Spec 279 (CA-5): «Antes, como la última vez: 60,5 kg × 10.» con las `previas`; null si no hay. */
export function textoPrevias(decision) {
  const previas = Array.isArray(decision?.previas) ? decision.previas : [];
  if (previas.length === 0) return null;
  const lista = previas.map((s) => `${kg(s.peso)} × ${s.repeticiones}`).join(', ');
  return `Antes, como la última vez: ${lista}.`;
}

/**
 * Spec 275 (CA-1): el «Objetivo de hoy» de Live Mode desde la decisión de la regla. `undefined` si no hay decisión
 * utilizable (el llamador usa la Spec 083), `null` con `repetir` y, si no, `{ tipo, series, explicacion }` nuevos.
 */
export function objetivoDesdeProgresion(decision, ultimaSesion) {
  if (!decision || decision.tipo === 'pocosDatos' || decision.basadaEn !== ultimaSesion?.fecha) return undefined;
  if (decision.tipo === 'repetir') return null;
  return {
    tipo: decision.tipo === 'subirPeso' ? 'peso' : decision.tipo === 'descarga' ? 'descarga' : 'reps',
    series: [...(decision.previas ?? []), ...decision.series].map(({ peso, repeticiones }) => ({ peso, repeticiones })),
    explicacion: textoProgresion(decision).porque,
  };
}

// Spec 273 (CA-1 y CA-2): la sugerencia que se guarda con «Usar en mi próxima sesión».
const TIPOS_PENDIENTE = Object.freeze(['subirPeso', 'subirReps', 'repetir', 'descarga']);
const MODOS_PENDIENTE = Object.freeze(['carga', 'corporal', 'tiempo']);

const seriePendienteValida = (s, modo) => {
  if (!s || typeof s !== 'object') return false;
  const { peso, repeticiones } = s;
  if (typeof peso !== 'number' || !Number.isFinite(peso) || peso < 0 || peso > PESO_SERIE_MAX) return false;
  if (!Number.isInteger(repeticiones)) return false;
  if (modo === 'tiempo') return s.segundos === true && repeticiones >= 1 && repeticiones <= SEGUNDOS_MAX;
  return s.segundos === undefined && repeticiones >= 1 && repeticiones <= REPS_MAX;
};

/**
 * CA-1: forma de una sugerencia guardada `{ basadaEn, tipo, modo, series, creadoEn }`. Nunca «pocos datos»; de 1 a 20
 * series con peso de 0 a 1000 kg y repeticiones de 1 a 200 (o segundos de 1 a 3600 con `segundos: true` en tiempo).
 */
export function esPendienteValida(entrada) {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) return false;
  const { basadaEn, tipo, modo, series, creadoEn } = entrada;
  if (!esFechaValida(basadaEn) || !TIPOS_PENDIENTE.includes(tipo) || !MODOS_PENDIENTE.includes(modo)) return false;
  if (typeof creadoEn !== 'number' || !Number.isFinite(creadoEn)) return false;
  if (!Array.isArray(series) || series.length === 0 || series.length > MAX_SERIES) return false;
  return series.every((s) => seriePendienteValida(s, modo));
}

/**
 * CA-2 y CA-13: la sugerencia guardada del ejercicio solo si se calculó con la misma última sesión que ve Live Mode
 * (`ultimaSesion.fecha`, de `ultimaSesionEjercicio`) y sus series son válidas; si no, null.
 */
export function sugerenciaVigente(pendientes, nombre, ultimaSesion) {
  const clave = nombreParaClave(nombre);
  if (!clave || !pendientes || typeof pendientes !== 'object' || !esFechaValida(ultimaSesion?.fecha)) return null;
  if (!Object.prototype.hasOwnProperty.call(pendientes, clave)) return null;
  const entrada = pendientes[clave];
  return esPendienteValida(entrada) && entrada.basadaEn === ultimaSesion.fecha ? entrada : null;
}

// Spec 273b (CA-5, CA-6, CA-8 y CA-12): la sugerencia en Live Mode.
/** CA-6: «82,5 kg × 8, 8, 8», «11, 11, 10 repeticiones» o «45, 45, 45 s» (con pesos distintos, «80 kg × 8, 77,5 kg × 7»). */
export function textoSeriesSugerencia(entrada) {
  const series = Array.isArray(entrada?.series) ? entrada.series : [];
  const reps = series.map((s) => s.repeticiones).join(', ');
  if (entrada?.modo === 'tiempo') return series.map((s) => seg(s.repeticiones)).join(', ');
  if (entrada?.modo !== 'carga') return `${reps} repeticiones`;
  const mismoPeso = series.every((s) => s.peso === series[0]?.peso);
  return mismoPeso
    ? `${kg(series[0]?.peso ?? 0)} × ${reps}`
    : series.map((s) => `${kg(s.peso)} × ${s.repeticiones}`).join(', ');
}

/**
 * CA-5: filas de Live Mode con la sugerencia: peso con coma (vacío en peso corporal y tiempo), repeticiones o segundos,
 * `segundos: true` en tiempo y `copiaAuto: true` en cada fila (son de la app, como las de una rutina).
 * Spec 275 (CA-5): con `conPeso` (el ejercicio tiene columna de peso), el peso corporal se precarga con «0».
 */
export function filasDeSugerencia(entrada, { conPeso = false } = {}) {
  const series = Array.isArray(entrada?.series) ? entrada.series : [];
  return series.map((s, i) => ({
    serie: i + 1,
    peso: entrada.modo === 'carga' ? pesoATexto(s.peso) : entrada.modo === 'corporal' && conPeso ? '0' : '',
    repeticiones: String(s.repeticiones),
    ...(entrada.modo === 'tiempo' ? { segundos: true } : {}),
    copiaAuto: true,
  }));
}

/** CA-8: ¿todas las filas (al menos una) son de la app sin tocar ni marcar como hechas? */
export function todasSugerenciaSinTocar(filas) {
  return Array.isArray(filas) && filas.length > 0 && filas.every(esCopiaSinTocar);
}

/** CA-12: ¿las filas (de un borrador) son las de la sugerencia, todas sin tocar? Compara peso y repeticiones. */
export function filasSonSugerencia(filas, entrada, { conPeso = false } = {}) {
  if (!entrada || !todasSugerenciaSinTocar(filas)) return false;
  const esperadas = filasDeSugerencia(entrada, { conPeso });
  return (
    filas.length === esperadas.length &&
    filas.every(
      (f, i) =>
        String(f?.peso ?? '') === esperadas[i].peso && String(f?.repeticiones ?? '') === esperadas[i].repeticiones
    )
  );
}

/**
 * Spec 275 (CA-6 y CA-7): ¿la persona cambió las filas que cargó la app (número de filas, peso o repeticiones como
 * texto)? Sin filas cargadas (`cargadas` null), false.
 */
export function filasCambiadas(filas, cargadas) {
  if (!Array.isArray(cargadas)) return false;
  if (!Array.isArray(filas) || filas.length !== cargadas.length) return true;
  return filas.some(
    (f, i) =>
      String(f?.peso ?? '') !== String(cargadas[i]?.peso ?? '') ||
      String(f?.repeticiones ?? '') !== String(cargadas[i]?.repeticiones ?? '')
  );
}
