/**
 * Validación de los datos del alta (Spec 095, RF-4). Lógica pura.
 * Fechas locales YYYY-MM-DD armadas con padStart y comparadas como texto:
 * nunca toISOString ni new Date('YYYY-MM-DD').
 */
import { NOMBRES_MESES_COMPLETOS } from './dateUtilsLocal';
import { numeroEstricto } from './entradaNumerica';
import { PESO_MAXIMO_VALIDO, PESO_MINIMO_VALIDO } from './evolucionPeso';

export const ESTATURA_MIN_CM = 120;
export const ESTATURA_MAX_CM = 230;
export const PESO_ALTA_MIN_KG = 30;
export const PESO_ALTA_MAX_KG = 250;
export const EDAD_MIN = 10;
export const EDAD_MAX = 100;

/** Número de un valor del formulario (número o texto con coma o punto); `null` si está vacío; NaN si no es número. */
const aNumero = (valor) => {
  if (valor === null || valor === undefined) return null;
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : NaN;
  if (String(valor).trim() === '') return null;
  return numeroEstricto(valor);
};

const enumerar = (partes) =>
  partes.length <= 1 ? partes.join('') : `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}`;

/** Días del mes (1-12) de ese año, con bisiestos; calendario local. */
export const diasDelMes = (anio, mes) => new Date(anio, mes, 0).getDate();

export const armarFechaISO = (anio, mes, dia) =>
  `${String(anio).padStart(4, '0')}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;

/**
 * Partes de una fecha YYYY-MM-DD que existe en el calendario, o `null`.
 * A diferencia de `parsearFechaLocalYYYYMMDD` (storage), nunca cae en una fecha por defecto.
 */
export function partesFechaISO(fecha) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(fecha ?? ''));
  if (!m) return null;
  const anio = Number(m[1]);
  const mes = Number(m[2]);
  const dia = Number(m[3]);
  if (mes < 1 || mes > 12 || dia < 1 || dia > diasDelMes(anio, mes)) return null;
  return { anio, mes, dia };
}

/** Fecha local YYYY-MM-DD de un día o `null` si falta algún dato. */
export const fechaISOoNull = ({ dia, mes, anio }) =>
  [dia, mes, anio].every((v) => Number.isInteger(v)) ? armarFechaISO(anio, mes, dia) : null;

/**
 * Valida una fecha tecleada en tres campos.
 * Orden de los avisos: vacío, mes, año, día del mes y fecha futura.
 * @param {{ dia, mes, anio }} campos números o textos; vacío = null o ''.
 * @param {{ anioMin: number, anioMax: number, hoyISO: string, nombre: string, mensajeAnioMin?: string }} opciones
 *   `nombre` completa «de …» (p. ej. 'nacimiento' o 'inicio').
 * @returns {{ errores: { dia?: true, mes?: true, anio?: true }, mensaje: string }}
 */
export function validarFechaAlta({ dia, mes, anio }, { anioMin, anioMax, hoyISO, nombre, mensajeAnioMin } = {}) {
  const d = aNumero(dia);
  const m = aNumero(mes);
  const a = aNumero(anio);

  const vacios = [];
  const errores = {};
  if (d === null) {
    vacios.push('el día');
    errores.dia = true;
  }
  if (m === null) {
    vacios.push('el mes');
    errores.mes = true;
  }
  if (a === null) {
    vacios.push('el año');
    errores.anio = true;
  }
  if (vacios.length) return { errores, mensaje: `Escribe ${enumerar(vacios)} de ${nombre}.` };

  if (!Number.isInteger(m) || m < 1 || m > 12) {
    return { errores: { mes: true }, mensaje: 'El mes va de 1 a 12.' };
  }
  if (!Number.isInteger(a) || a < anioMin || a > anioMax) {
    const mensaje =
      Number.isInteger(a) && a < anioMin && mensajeAnioMin
        ? mensajeAnioMin
        : `El año de ${nombre} va de ${anioMin} a ${anioMax}.`;
    return { errores: { anio: true }, mensaje };
  }
  const maxDia = diasDelMes(a, m);
  if (!Number.isInteger(d) || d < 1 || d > maxDia) {
    const mesNombre = NOMBRES_MESES_COMPLETOS[m - 1];
    const sujeto = m === 2 ? `${mesNombre} de ${a}` : mesNombre;
    return { errores: { dia: true }, mensaje: `${sujeto} tiene ${maxDia} días.` };
  }
  if (hoyISO && armarFechaISO(a, m, d) > hoyISO) {
    return {
      errores: { dia: true, mes: true, anio: true },
      mensaje: `La fecha de ${nombre} no puede ser posterior a hoy.`,
    };
  }
  return { errores: {}, mensaje: '' };
}

/** Años cumplidos a `hoyISO` por quien nació en `fechaISO` (ambas YYYY-MM-DD locales). */
export function edadEnAnios(fechaISO, hoyISO) {
  const [an, mn, dn] = fechaISO.split('-').map(Number);
  const [ah, mh, dh] = hoyISO.split('-').map(Number);
  const yaCumplio = mh > mn || (mh === mn && dh >= dn);
  return ah - an - (yaCumplio ? 0 : 1);
}

/** La edad real debe estar entre 10 y 100 años (Spec 095, M4). Se llama con una fecha ya válida. */
export function validarEdadAlta({ dia, mes, anio }, hoyISO) {
  const edad = edadEnAnios(armarFechaISO(aNumero(anio), aNumero(mes), aNumero(dia)), hoyISO);
  if (edad < EDAD_MIN || edad > EDAD_MAX) {
    return {
      errores: { dia: true, mes: true, anio: true },
      mensaje: `Debes tener entre ${EDAD_MIN} y ${EDAD_MAX} años.`,
    };
  }
  return { errores: {}, mensaje: '' };
}

/**
 * Estatura entera de 120 a 230 cm, peso de 30 a 250 kg y peso objetivo opcional (20 a 400 kg,
 * los mismos límites que `esPesoObjetivoValido`). Marca todos los campos con error y el mensaje
 * es el del primero.
 * @returns {{ errores: { estaturaCm?: true, pesoKg?: true, pesoObjetivoKg?: true }, mensaje: string }}
 */
export function validarMedidasAlta({ estaturaCm, pesoKg, pesoObjetivoKg } = {}) {
  const est = aNumero(estaturaCm);
  const peso = aNumero(pesoKg);
  const meta = aNumero(pesoObjetivoKg);
  const errores = {};
  const mensajes = [];

  if (est === null) {
    errores.estaturaCm = true;
    mensajes.push('Escribe tu estatura.');
  } else if (!Number.isInteger(est) || est < ESTATURA_MIN_CM || est > ESTATURA_MAX_CM) {
    errores.estaturaCm = true;
    mensajes.push(`La estatura va de ${ESTATURA_MIN_CM} a ${ESTATURA_MAX_CM} cm.`);
  }

  if (peso === null) {
    errores.pesoKg = true;
    mensajes.push('Escribe tu peso.');
  } else if (!Number.isFinite(peso) || peso < PESO_ALTA_MIN_KG || peso > PESO_ALTA_MAX_KG) {
    errores.pesoKg = true;
    mensajes.push(`El peso va de ${PESO_ALTA_MIN_KG} a ${PESO_ALTA_MAX_KG} kg.`);
  }

  if (meta !== null) {
    const redondeada = Math.round(meta * 10) / 10;
    if (!Number.isFinite(redondeada) || redondeada < PESO_MINIMO_VALIDO || redondeada > PESO_MAXIMO_VALIDO) {
      errores.pesoObjetivoKg = true;
      mensajes.push(`El peso objetivo va de ${PESO_MINIMO_VALIDO} a ${PESO_MAXIMO_VALIDO} kg.`);
    }
  }

  return { errores, mensaje: mensajes[0] || '' };
}
