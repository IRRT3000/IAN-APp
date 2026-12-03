/**
 * Etiquetas legibles para lectores de pantalla (Spec 026, RF-1 y RF-3).
 * Las fechas se construyen con componentes locales; prohibido new Date('YYYY-MM-DD') y toISOString().
 */
import { NOMBRES_MESES, obtenerFechaLocal } from './dateUtilsLocal';

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

const descomponer = (fechaLocal) => {
  if (typeof fechaLocal !== 'string') return null;
  const partes = fechaLocal.split('-').map(Number);
  if (partes.length !== 3 || partes.some((n) => !Number.isInteger(n))) return null;
  const [anio, mes, dia] = partes;
  const fecha = new Date(anio, mes - 1, dia);
  if (fecha.getFullYear() !== anio || fecha.getMonth() !== mes - 1 || fecha.getDate() !== dia) return null;
  return { anio, mes, dia, diaSemana: fecha.getDay() };
};

/** "viernes 27 de noviembre de 2026"; con opciones se omite el año o el día de la semana. */
export function etiquetaFecha(fechaLocal, { conAnio = true, conDiaSemana = true } = {}) {
  const f = descomponer(fechaLocal);
  if (!f) return '';
  const base = `${f.dia} de ${MESES[f.mes - 1]}`;
  const conDia = conDiaSemana ? `${DIAS[f.diaSemana]} ${base}` : base;
  return conAnio ? `${conDia} de ${f.anio}` : conDia;
}

/** Spec 291: «26 nov» (día y mes corto, sin año ni día de la semana). Fecha inválida: ''. */
export function fechaCortaDiaMes(fechaLocal) {
  const f = descomponer(fechaLocal);
  return f ? `${f.dia} ${NOMBRES_MESES[f.mes - 1].toLowerCase()}` : '';
}

/** Día del selector semanal: "viernes 27 de noviembre, hoy, con actividad". */
export function etiquetaDiaSelector({ fecha, esHoy = false, tieneActividad = false, futuro = false }) {
  // Si la fecha no es válida se usa tal cual, para que el control nunca quede sin nombre.
  const base = etiquetaFecha(fecha, { conAnio: false }) || String(fecha || '');
  if (!base) return '';
  const etiqueta = [base, esHoy && 'hoy', tieneActividad && 'con actividad'].filter(Boolean).join(', ');
  // Spec 141: los días de la semana actual que aún no llegan.
  return futuro ? `${etiqueta}, todavía no llega` : etiqueta;
}

/** Celda de calendario o heatmap: "viernes 27 de noviembre, hoy, actividad nivel 2 de 4". */
export function etiquetaCeldaHeatmap({ fecha, nivel = 0, esHoy = false, esFutura = false }) {
  // Si la fecha no es válida se usa tal cual, para que el control nunca quede sin nombre.
  const base = etiquetaFecha(fecha, { conAnio: false }) || String(fecha || '');
  if (!base) return '';
  if (esFutura) return `${base}, día futuro`;
  const nivelSeguro = Math.max(0, Math.min(4, Number(nivel) || 0));
  const actividad = nivelSeguro ? `actividad nivel ${nivelSeguro} de 4` : 'sin actividad';
  return [base, esHoy && 'hoy', actividad].filter(Boolean).join(', ');
}

/** Campo de una serie en Live Mode: "Peso en kilogramos, serie 2" / "Repeticiones, serie 2". */
export function etiquetaCampoSerie({ campo, serie, unidad = 'kg' }) {
  if (campo === 'repeticiones') return `Repeticiones, serie ${serie}`;
  return `Peso en ${unidad === 'lb' ? 'libras' : 'kilogramos'}, serie ${serie}`;
}

/**
 * «Sábado, 28 de noviembre»: subtítulo de los encabezados de pantalla (Specs 039–043).
 * Spec 111 (RF-10): con el año si la fecha es de otro año que `fechaHoy` («Sábado, 29 de noviembre de 2025»).
 */
export function fechaEncabezado(fechaLocal, fechaHoy = obtenerFechaLocal()) {
  const texto = etiquetaFechaConAnioSiOtro(fechaLocal, fechaHoy);
  const i = texto.indexOf(' ');
  if (!texto) return '';
  const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  return i > 0 ? `${mayus(texto.slice(0, i))},${texto.slice(i)}` : mayus(texto);
}

/**
 * «viernes 27 de noviembre» si la fecha es del año de `fechaHoy`; si no, con el año
 * («jueves 31 de diciembre de 2025»). Sin `fechaHoy` válida, sin año (como antes).
 */
export function etiquetaFechaConAnioSiOtro(fechaLocal, fechaHoy, { conDiaSemana = true } = {}) {
  const anioHoy = typeof fechaHoy === 'string' ? fechaHoy.slice(0, 4) : '';
  const conAnio = Boolean(anioHoy) && typeof fechaLocal === 'string' && fechaLocal.slice(0, 4) !== anioHoy;
  return etiquetaFecha(fechaLocal, { conAnio, conDiaSemana });
}
