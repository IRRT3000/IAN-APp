/**
 * «Resumen del día» de Inicio (Spec 117, RF-1). Funciones puras.
 * Toma los mismos valores que pintan los anillos (`MenuBienvenida`) y arma una frase con las utilidades de
 * texto que ya existen (B1): `textoEjercicios`/`textoEntrenoDia`, `formatearDecimal`, `formatearCantidadAgua`,
 * `textoSueno` y las etiquetas de ánimo. Solo entran las áreas con dato de hoy.
 */
import { textoEjercicios, textoEntrenoDia } from './cardio';
import { formatearDecimal } from './formatoNumero';
import { formatearCantidadAgua } from './formatoAgua';
import { ETIQUETAS_ANIMO, textoSueno } from './textosCheckin';

export const TEXTO_SIN_REGISTROS = 'Hoy aún no hay registros.';

const positivo = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const metaOpcional = (v) => {
  const n = Number(v);
  return v !== null && v !== undefined && v !== '' && Number.isFinite(n) && n > 0 ? n : null;
};

/**
 * Datos de hoy normalizados (I1: los mismos que usan los anillos).
 * @param {{ entrenamientosHoy?: Array, ejercicios?: number, kcal?: number, metaKcal?: number, aguaMl?: number,
 *   metaAgua?: number|null, suenoHoras?: number|null, animo?: number|null, minutosEstudio?: number, metaEstudio?: number }} p
 */
export function datosResumenDia({
  entrenamientosHoy = [],
  ejercicios = 0,
  kcal = 0,
  metaKcal = 0,
  aguaMl = 0,
  metaAgua = null,
  suenoHoras = null,
  animo = null,
  minutosEstudio = 0,
  metaEstudio = null,
} = {}) {
  const lista = Array.isArray(entrenamientosHoy) ? entrenamientosHoy : [];
  const registros = lista.length > 0 ? lista.length : Math.round(positivo(ejercicios));
  // Con la lista, «3 ejercicios», «30 min de cardio» o los dos; sin ella, el contador (igual que el anillo).
  const entreno = registros > 0 ? (lista.length > 0 ? textoEntrenoDia(lista) : textoEjercicios(registros)) : null;
  const animoValido = Number.isInteger(animo) && animo >= 1 && animo <= ETIQUETAS_ANIMO.length ? animo : null;
  const datos = {
    entreno,
    registrosEntreno: registros,
    kcal: Math.round(positivo(kcal)),
    metaKcal: metaOpcional(metaKcal) !== null ? Math.round(metaOpcional(metaKcal)) : null,
    aguaMl: Math.round(positivo(aguaMl)),
    metaAgua: metaOpcional(metaAgua),
    suenoHoras: positivo(suenoHoras) || null,
    animo: animoValido,
    minutosEstudio: Math.round(positivo(minutosEstudio)),
    metaEstudio: metaOpcional(metaEstudio),
  };
  return {
    ...datos,
    hayDatos: Boolean(
      datos.entreno || datos.kcal > 0 || datos.aguaMl > 0 || datos.suenoHoras || datos.animo || datos.minutosEstudio > 0
    ),
  };
}

const kcalTexto = (n) => formatearDecimal(n, { decimales: 0 });

/** Partes de la frase, en el orden de los anillos (entreno, kcal, agua, sueño, estudio, ánimo). */
export function partesResumenDia(datos) {
  if (!datos) return [];
  const partes = [];
  if (datos.entreno) partes.push(datos.entreno);
  if (datos.kcal > 0) {
    partes.push(datos.metaKcal ? `${kcalTexto(datos.kcal)} de ${kcalTexto(datos.metaKcal)} kcal` : `${kcalTexto(datos.kcal)} kcal`);
  }
  if (datos.aguaMl > 0) {
    partes.push(
      datos.metaAgua
        ? `${formatearCantidadAgua(datos.aguaMl)} de ${formatearCantidadAgua(datos.metaAgua)} de agua`
        : `${formatearCantidadAgua(datos.aguaMl)} de agua`
    );
  }
  if (datos.suenoHoras) partes.push(`${textoSueno(datos.suenoHoras)} de sueño`);
  if (datos.minutosEstudio > 0) partes.push(`${datos.minutosEstudio} min de estudio`);
  if (datos.animo) partes.push(`ánimo ${ETIQUETAS_ANIMO[datos.animo - 1].toLowerCase()}`);
  return partes;
}

const unir = (partes) =>
  partes.length <= 1 ? partes.join('') : `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}`;

/**
 * «Hoy: 3 ejercicios, 1240 de 2080 kcal, 1,5 L de 2 L de agua, 7 h de sueño y 30 min de estudio.»
 * Sin nada registrado: «Hoy aún no hay registros.»
 */
export function textoResumenDia(datos) {
  const partes = partesResumenDia(datos);
  return partes.length ? `Hoy: ${unir(partes)}.` : TEXTO_SIN_REGISTROS;
}
