/**
 * Semana de entrenos frente a la meta (Spec 034, RF-3). Lógica pura con fechas locales.
 */
import { DIAS_SEMANA_CORTO, esFechaValida } from './dateUtilsLocal';
import { inicioSemana } from './estadisticasEstudio';
import { sumarDias } from './tendenciaPeso';
import { cifraDias, conNumero, textoCantidadDias } from './plural';
import { esCardio } from './cardio';
import { calcularAreasDia } from './waterGlassEngine';
import { sufijoCuenta } from './textosMetaSemanal';

export const META_POR_DEFECTO = 3;
// Spec 284 (CA-1): un día con solo caminatas vale medio día en la meta semanal de entrenos.
export const VALOR_CAMINATA = 0.5;
export const METAS_VALIDAS = [1, 2, 3, 4, 5, 6, 7];
export const esMetaValida = (n) => METAS_VALIDAS.includes(n);

export const NOMBRES_DIA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

/** Fechas únicas con al menos un entrenamiento. */
export function fechasEntreno(entrenamientos) {
  return [
    ...new Set(
      (Array.isArray(entrenamientos) ? entrenamientos : [])
        .map((e) => String(e?.fecha ?? ''))
        .filter((f) => esFechaValida(f))
    ),
  ];
}

const esCaminata = (r) => esCardio(r) && r.actividad === 'caminar';

/** Spec 284 (CA-1): fecha → 1 si algún registro no es caminata, 0,5 si todos lo son. */
const valorPorFecha = (entrenamientos) =>
  (Array.isArray(entrenamientos) ? entrenamientos : []).reduce((acc, r) => {
    if (!r || typeof r !== 'object') return acc;
    const fecha = String(r.fecha ?? '');
    if (!esFechaValida(fecha)) return acc;
    const valor = esCaminata(r) ? VALOR_CAMINATA : 1;
    return { ...acc, [fecha]: Math.max(acc[fecha] ?? 0, valor) };
  }, {});

/**
 * @returns {{ dias: Array<{ fecha, inicial, nombre, entreno, medio, esHoy, futuro }>, diasEntrenados: number,
 *   meta: number, restantes: number, cumplida: boolean }}
 */
export function resumenSemanaEntrenos(entrenamientos, hoy, metaPedida) {
  const meta = esMetaValida(metaPedida) ? metaPedida : META_POR_DEFECTO;
  const valores = valorPorFecha(entrenamientos);
  const lunes = inicioSemana(hoy);
  const dias = DIAS_SEMANA_CORTO.map((inicial, i) => {
    const fecha = sumarDias(lunes, i);
    const entreno = fecha <= hoy && valores[fecha] > 0;
    return {
      fecha,
      inicial,
      nombre: NOMBRES_DIA[i],
      entreno,
      medio: entreno && valores[fecha] === VALOR_CAMINATA,
      esHoy: fecha === hoy,
      futuro: fecha > hoy,
    };
  });
  const diasEntrenados = dias.reduce((suma, d) => (d.entreno ? suma + valores[d.fecha] : suma), 0);
  return {
    dias,
    diasEntrenados,
    meta,
    restantes: Math.max(0, meta - diasEntrenados),
    cumplida: diasEntrenados >= meta,
  };
}

// Spec 123 (RF-4): qué cuenta la meta semanal.
export const CUENTAS_META = Object.freeze(['entreno', 'estudio', 'cualquiera']);
export const CUENTA_META_POR_DEFECTO = 'entreno';
export const sanearCuentaMeta = (v) => (CUENTAS_META.includes(v) ? v : CUENTA_META_POR_DEFECTO);

/**
 * Cuenta que se usa de verdad (derivada, nunca se guarda): si el área elegida está desmarcada, «cualquiera».
 * Al volver a marcarla, vuelve sola a contar esa área.
 * @param {string} cuenta
 * @param {string[]} [areas] - áreas marcadas (ausente = las seis)
 */
export function metaCuentaEfectiva(cuenta, areas) {
  const c = sanearCuentaMeta(cuenta);
  if (c === 'cualquiera' || !Array.isArray(areas)) return c;
  return areas.includes(c) ? c : 'cualquiera';
}

const diaCuentaHabitos = (entrada, cuenta, areas) => {
  if (!entrada || typeof entrada !== 'object') return false;
  if (cuenta === 'estudio') return Number(entrada.minutosEstudio) > 0;
  // «cualquiera»: alguna área marcada con algo ese día (el descanso cuenta: su área vale 1).
  const valores = calcularAreasDia(entrada, {
    metaKcal: entrada.metaKcal ?? null,
    metaAgua: entrada.metaAgua ?? null,
    aguaCuenta: true,
    estudioCuenta: true,
    animoCuenta: true,
    suenoCuenta: true,
    ...(Array.isArray(areas) ? { areasActivas: areas } : {}),
  });
  return Object.values(valores).some((v) => v !== null && v > 0);
};

/**
 * Semana frente a la meta contando estudio o cualquier área (Spec 123, B4). Misma forma de salida que
 * `resumenSemanaEntrenos` (`dias[].entreno` marca el día que cuenta) más `cuenta`. Fechas locales.
 * @param {Record<string, Object>} resumenHabitos - resumen por fecha (el de `obtenerResumenAnualHabitos`)
 * @param {{ cuenta: 'estudio'|'cualquiera', areas?: string[], hoy: string, meta: number }} opciones
 */
export function resumenSemanaHabitos(resumenHabitos, { cuenta, areas, hoy, meta: metaPedida } = {}) {
  const meta = esMetaValida(metaPedida) ? metaPedida : META_POR_DEFECTO;
  const resumen = resumenHabitos && typeof resumenHabitos === 'object' ? resumenHabitos : {};
  const lunes = inicioSemana(hoy);
  const dias = DIAS_SEMANA_CORTO.map((inicial, i) => {
    const fecha = sumarDias(lunes, i);
    return {
      fecha,
      inicial,
      nombre: NOMBRES_DIA[i],
      entreno: fecha <= hoy && diaCuentaHabitos(resumen[fecha], cuenta, areas),
      esHoy: fecha === hoy,
      futuro: fecha > hoy,
    };
  });
  const diasEntrenados = dias.filter((d) => d.entreno).length;
  return {
    dias,
    diasEntrenados,
    meta,
    restantes: Math.max(0, meta - diasEntrenados),
    cumplida: diasEntrenados >= meta,
    cuenta,
  };
}

/**
 * Fila «Semana» de Entrenos (Spec 111, RF-7, D2). Con la meta alcanzada o superada no se dice «4/3».
 * @param {{ dias: number, meta: number }} datos
 * @returns {{ visible: string, leido: string }}
 */
export function textoSemana({ dias, meta, cuenta } = {}) {
  const d = Math.max(0, Number(dias) || 0);
  const m = Math.max(0, Math.floor(Number(meta) || 0));
  // Spec 123: «días con estudio» o «días con actividad» cuando la meta no cuenta entrenos.
  const sufijo = sufijoCuenta(cuenta);
  if (m > 0 && d >= m) {
    const cuantos = `${textoCantidadDias(d)}${sufijo}`;
    return { visible: `Meta cumplida · ${cuantos}`, leido: `Esta semana: meta cumplida, ${cuantos}` };
  }
  // Spec 179 (F1): «1 de 3 días esta semana», como en Inicio; «Semana 1 de 3» chocaba con «Semana 1 de 6» del plan.
  return { visible: `${cifraDias(d)} de ${conNumero(m, 'día', 'días')} esta semana`, leido: `Esta semana: ${cifraDias(d)} de ${conNumero(m, 'día', 'días')}${sufijo}` };
}

