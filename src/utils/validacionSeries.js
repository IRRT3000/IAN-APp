/**
 * Validación de las series de la sesión en vivo (Spec 105a). Lógica pura: sin storage ni componentes.
 * - Una fila con peso y reps vacíos no cuenta (las filas preparadas de una rutina no bloquean el guardado).
 * - Con peso corporal, una fila con reps y sin peso vale peso 0.
 * - Se valida el texto tal cual se tecleó: «12,5» en reps o «-5» en peso dan error, nunca se recortan.
 */
import { MAX_SERIES, PESO_SERIE_MAX, REPS_MAX, numeroEstricto } from './entradaNumerica';
import { formatearPesoSerie } from './formatoNumero';
import { cuentaParaRecords, esSerieSegundos, opcionalesValidos, pesoEfectivo } from './tipoSerie';

export const PESO_RARO_KG = 500;
export const REPS_RARAS = 100;
export const FACTOR_PESO_RARO = 2;
export const PESO_PREVIO_MIN_COMPARAR = 20;

const texto = (v) => String(v ?? '').trim();

/** Fila sin peso ni repeticiones. */
export const filaVacia = (s) => !texto(s?.peso) && !texto(s?.repeticiones);

/** Errores por campo de una serie: `{ peso?, repeticiones? }` (sin punto final). Vacío si está bien. */
export function erroresSerie(s, { corporal = false } = {}) {
  const errores = {};
  const pesoTexto = texto(s?.peso);
  const repsTexto = texto(s?.repeticiones);

  if (!pesoTexto) {
    if (!(corporal && repsTexto)) errores.peso = 'falta el peso';
  } else {
    const peso = numeroEstricto(pesoTexto);
    if (!Number.isFinite(peso) || peso < 0) errores.peso = 'el peso no es válido';
    else if (peso > PESO_SERIE_MAX) errores.peso = `el peso máximo es ${PESO_SERIE_MAX} kg`;
  }

  if (!repsTexto) {
    errores.repeticiones = 'faltan las repeticiones';
  } else if (!/^\d+$/.test(repsTexto)) {
    errores.repeticiones = 'las repeticiones son números enteros';
  } else {
    const reps = Number(repsTexto);
    if (reps <= 0) errores.repeticiones = 'las repeticiones deben ser al menos 1';
    else if (reps > REPS_MAX) errores.repeticiones = `el máximo es ${REPS_MAX} repeticiones`;
  }
  return errores;
}

/** «Serie 2: el peso máximo es 1000 kg y el máximo es 200 repeticiones.» (un solo error, sin «y»). */
export function textoErroresSerie(numero, errores) {
  const partes = [errores?.peso, errores?.repeticiones].filter(Boolean);
  if (partes.length === 0) return '';
  return `Serie ${numero}: ${partes.join(' y ')}.`;
}

/** Primer motivo con punto final, o '' si la serie está bien (contrato de la Spec 092, lo usa el descanso). */
export function primerMotivoSerie(s, opciones) {
  const errores = erroresSerie(s, opciones);
  const motivo = errores.peso || errores.repeticiones;
  return motivo ? `${motivo}.` : '';
}

/**
 * Series listas para guardar o los errores de todas a la vez.
 * Éxito: `{ ok: true, series: [{ serie, peso, repeticiones }] }` sin filas vacías y renumeradas 1…n. Spec 121: con
 * los opcionales válidos (`tipo`, `rpe` y, en peso corporal, `asistida`); `hecha` nunca se guarda.
 * Error: `{ ok: false, mensaje, invalidas: { [indiceFila]: { peso?, repeticiones? } } }`.
 */
export function prepararSeriesParaGuardar(series, { corporal = false } = {}) {
  const lista = Array.isArray(series) ? series : [];
  const utiles = [];
  const invalidas = {};
  const lineas = [];
  lista.forEach((s, idx) => {
    if (filaVacia(s)) return;
    const errores = erroresSerie(s, { corporal });
    if (errores.peso || errores.repeticiones) {
      invalidas[idx] = errores;
      lineas.push(textoErroresSerie(idx + 1, errores));
      return;
    }
    utiles.push(s);
  });

  if (lineas.length > 0) return { ok: false, mensaje: lineas.join('\n'), invalidas };
  if (utiles.length === 0) {
    return {
      ok: false,
      mensaje: corporal
        ? 'Escribe las repeticiones de al menos una serie.'
        : 'Escribe el peso y las repeticiones de al menos una serie.',
      invalidas: {},
    };
  }
  if (utiles.length > MAX_SERIES) {
    return {
      ok: false,
      mensaje: `Máximo ${MAX_SERIES} series por ejercicio. Quita ${utiles.length - MAX_SERIES} para guardar.`,
      invalidas: {},
    };
  }
  return {
    ok: true,
    series: utiles.map((s, i) => {
      const pesoTexto = texto(s.peso);
      // Spec 106 (D3): el peso de una serie se guarda con 2 decimales (101,25 → 101.25).
      const peso = pesoTexto ? Math.round(numeroEstricto(pesoTexto) * 100) / 100 : 0;
      return { serie: i + 1, peso, repeticiones: Number(texto(s.repeticiones)), ...opcionalesValidos(s, { corporal }) };
    }),
  };
}

/**
 * Decisión D3: ¿hay una serie con un valor raro que conviene confirmar?
 * Más de 500 kg, más de 100 reps o más del doble del mejor peso anterior (solo si ese mejor es de 20 kg o más).
 * Spec 121: el calentamiento no se mira, y una serie asistida no se compara con el máximo (cuenta 0 kg).
 * Devuelve `null` o `{ titulo, mensaje }`.
 */
export function motivoValorRaro(series, { pesoMaximoPrevio = null, nombre = '' } = {}) {
  const lista = Array.isArray(series) ? series : [];
  const previo = Number(pesoMaximoPrevio);
  const comparar = Number.isFinite(previo) && previo >= PESO_PREVIO_MIN_COMPARAR;
  const titulo = '¿Seguro que es correcto?';
  for (const s of lista) {
    // Spec 126: una serie en segundos (plancha) no se mira: 120 s no son 120 repeticiones.
    if (!cuentaParaRecords(s) || esSerieSegundos(s)) continue;
    const peso = Number(s?.peso);
    const reps = Number(s?.repeticiones);
    if (comparar && pesoEfectivo(s) > FACTOR_PESO_RARO * previo) {
      const enEjercicio = nombre ? ` en ${nombre}` : '';
      return {
        titulo,
        mensaje: `${formatearPesoSerie(peso)} kg es mucho más que tu máximo${enEjercicio} (${formatearPesoSerie(previo)} kg).`,
      };
    }
    if (peso > PESO_RARO_KG) return { titulo, mensaje: `${formatearPesoSerie(peso)} kg en una serie es mucho.` };
    if (reps > REPS_RARAS) return { titulo, mensaje: `${reps} repeticiones en una serie es mucho.` };
  }
  return null;
}
