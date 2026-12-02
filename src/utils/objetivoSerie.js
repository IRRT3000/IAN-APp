/**
 * Objetivo de hoy por serie (doble progresión) y aviso de estancamiento (Spec 083). Lógica pura.
 */
import { esFechaValida } from './dateUtilsLocal';
import { indexarHistoriales, normalizarNombre } from './progresoEjercicio';
import { nombreCanonicoEjercicio } from './nombresEjercicio';
import { esCardio } from './cardio';
import { diasEntre } from './tendenciaPeso';

export const REPS_TOPE = 12;
export const REPS_REINICIO = 8;
export const SESIONES_ESTANCAMIENTO = 3;
export const DIAS_EJERCICIO_RECIENTE = 30;

// Spec 106 (M7): 2 decimales, para que la sugerencia sobre 100,25 no salga 102,8.
const redondear2 = (n) => Math.round(n * 100) / 100;
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/** 2,5 kg desde 20 kg; 1 kg por debajo. */
export const incrementoPeso = (peso) => (peso >= 20 ? 2.5 : 1);

/**
 * RF-1: si todas las series con peso llegaron a 12 reps (y hay alguna), sube el peso y vuelve a 8 reps;
 * si no, una repetición más sin bajar nunca de lo hecho. Las series sin peso siempre suman 1 rep.
 * Spec 121: `series` ya viene sin calentamientos; si la última vez hubo alguna asistida, no se propone objetivo.
 * @returns {{ tipo: 'peso'|'reps', series: Array<{ peso: number, repeticiones: number }> } | null}
 */
export function objetivoDeHoy(ultimaSesion) {
  const series = Array.isArray(ultimaSesion?.series) ? ultimaSesion.series : [];
  if (series.length === 0) return null;
  // Spec 121: con series asistidas la última vez no hay objetivo (la ayuda no es peso que subir ni lastre).
  if (Array.isArray(ultimaSesion?.seriesTodas) && ultimaSesion.seriesTodas.some((s) => s?.asistida === true)) return null;
  const limpias = series.map((s) => ({ peso: num(s?.peso), repeticiones: Math.floor(num(s?.repeticiones)) }));
  const conPeso = limpias.filter((s) => s.peso > 0);
  const subirPeso = conPeso.length > 0 && conPeso.every((s) => s.repeticiones >= REPS_TOPE);
  return {
    tipo: subirPeso ? 'peso' : 'reps',
    series: limpias.map((s) => {
      if (s.peso <= 0) return { peso: 0, repeticiones: s.repeticiones + 1 };
      if (subirPeso) return { peso: redondear2(s.peso + incrementoPeso(s.peso)), repeticiones: REPS_REINICIO };
      return { peso: s.peso, repeticiones: Math.max(s.repeticiones, Math.min(s.repeticiones + 1, REPS_TOPE)) };
    }),
  };
}

/**
 * RF-3: con 4 sesiones o más, ¿las 3 últimas no superan el mejor valor de las anteriores?
 * Solo con peso en el historial. Métrica única: 1RM si alguna sesión lo tiene; si no, peso máximo.
 */
export function detectarEstancamiento(historial) {
  const lista = Array.isArray(historial) ? historial : [];
  if (lista.length < SESIONES_ESTANCAMIENTO + 1) return null;
  if (!lista.some((d) => num(d?.pesoMaximo) > 0)) return null;
  const campo = lista.some((d) => num(d?.mejor1RM) > 0) ? 'mejor1RM' : 'pesoMaximo';
  const valor = (d) => num(d?.[campo]);
  const anteriores = lista.slice(0, -SESIONES_ESTANCAMIENTO);
  const ultimas = lista.slice(-SESIONES_ESTANCAMIENTO);
  const mejorAnterior = Math.max(...anteriores.map(valor));
  if (mejorAnterior <= 0) return null;
  // Spec 171 (CA-3): si la última sesión superó a la anterior, va mejorando: no se avisa.
  if (valor(lista[lista.length - 1]) > valor(lista[lista.length - 2])) return null;
  return ultimas.every((d) => valor(d) <= mejorAnterior) ? { sesiones: SESIONES_ESTANCAMIENTO } : null;
}

/**
 * RF-4 (Inicio): el ejercicio estancado entrenado más recientemente en los últimos 30 días (empate: nombre).
 * Devuelve `{ nombre }` con el nombre tal como se escribió la última vez, o null.
 */
// Spec 128 (RF-1): resultado guardado por arreglo (solo para la última fecha pedida).
const cacheEstancado = new WeakMap();

export function ejercicioEstancado(entrenamientos, hoy) {
  if (!Array.isArray(entrenamientos) || !esFechaValida(String(hoy ?? ''))) return null;
  const guardado = cacheEstancado.get(entrenamientos);
  if (guardado && guardado.hoy === hoy) return guardado.resultado ? { ...guardado.resultado } : null;
  const resultado = calcularEjercicioEstancado(entrenamientos, hoy);
  cacheEstancado.set(entrenamientos, { hoy, resultado });
  return resultado ? { ...resultado } : null;
}

function calcularEjercicioEstancado(entrenamientos, hoy) {
  const pasados = entrenamientos.filter((r) => !esCardio(r) && esFechaValida(r?.fecha) && r.fecha <= hoy);
  const nombreVisible = new Map();
  pasados.forEach((r) => {
    const clave = normalizarNombre(r?.ejercicio);
    if (!clave) return;
    const previo = nombreVisible.get(clave);
    const t = Number(r?.creadoEn) || 0;
    if (!previo || r.fecha > previo.fecha || (r.fecha === previo.fecha && t >= previo.t)) {
      nombreVisible.set(clave, { fecha: r.fecha, t, nombre: String(nombreCanonicoEjercicio(r.ejercicio)).trim() });
    }
  });
  const candidatos = [...indexarHistoriales(pasados).entries()]
    .map(([clave, historial]) => ({ clave, historial, ultima: historial[historial.length - 1]?.fecha }))
    .filter((c) => c.ultima && diasEntre(c.ultima, hoy) <= DIAS_EJERCICIO_RECIENTE)
    .sort((a, b) => (a.ultima !== b.ultima ? (a.ultima < b.ultima ? 1 : -1) : a.clave < b.clave ? -1 : 1));
  const elegido = candidatos.find((c) => detectarEstancamiento(c.historial));
  return elegido ? { nombre: nombreVisible.get(elegido.clave)?.nombre || elegido.clave } : null;
}
