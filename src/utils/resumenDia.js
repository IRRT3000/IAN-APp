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
 *   metaAgua?: number|null, suenoHoras?: number|null, animo?: number|null, minutosEstudio?: number, metaEstudio?: number,
 *   proteinas?: number, metaProteinas?: number, objetivo?: string|null,
 *   areas?: string[] }} p - Spec 123 (CA-10): con `areas`, las áreas desmarcadas quedan sin dato (no se nombran).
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
  proteinas = 0,
  metaProteinas = 0,
  objetivo = null,
  areas,
} = {}) {
  const activa = (clave) => !Array.isArray(areas) || areas.includes(clave);
  const lista = activa('entreno') && Array.isArray(entrenamientosHoy) ? entrenamientosHoy : [];
  const registros = lista.length > 0 ? lista.length : activa('entreno') ? Math.round(positivo(ejercicios)) : 0;
  // Con la lista, «3 ejercicios», «30 min de cardio» o los dos; sin ella, el contador (igual que el anillo).
  const entreno = registros > 0 ? (lista.length > 0 ? textoEntrenoDia(lista) : textoEjercicios(registros)) : null;
  const animoValido =
    activa('animo') && Number.isInteger(animo) && animo >= 1 && animo <= ETIQUETAS_ANIMO.length ? animo : null;
  const comida = activa('comida');
  const agua = activa('agua');
  const estudio = activa('estudio');
  const datos = {
    entreno,
    registrosEntreno: registros,
    kcal: comida ? Math.round(positivo(kcal)) : 0,
    metaKcal: comida && metaOpcional(metaKcal) !== null ? Math.round(metaOpcional(metaKcal)) : null,
    aguaMl: agua ? Math.round(positivo(aguaMl)) : 0,
    metaAgua: agua ? metaOpcional(metaAgua) : null,
    suenoHoras: activa('sueno') ? positivo(suenoHoras) || null : null,
    animo: animoValido,
    minutosEstudio: estudio ? Math.round(positivo(minutosEstudio)) : 0,
    metaEstudio: estudio ? metaOpcional(metaEstudio) : null,
  };
  return {
    ...datos,
    // Spec 256 (CA-2): la lista con que se filtró (null = todas), para que la IA solo nombre esas áreas.
    areas: Array.isArray(areas) ? [...areas] : null,
    // Spec 281 (CA-5): fuera de `datos` para que `hayDatos` y el texto local no cambien.
    proteinas: comida ? Math.round(positivo(proteinas)) : 0,
    metaProteinas: comida && metaOpcional(metaProteinas) !== null ? Math.round(metaOpcional(metaProteinas)) : null,
    objetivo: comida && typeof objetivo === 'string' ? objetivo : null,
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
