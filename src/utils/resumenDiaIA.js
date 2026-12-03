/**
 * «Resumen con IA» de la hoja «Resumen del día» (Spec 117, RF-3): contexto, prompt, esquema y validación.
 * Funciones puras. Solo viajan los números agregados de hoy (los de `datosResumenDia`) y la etiqueta del ánimo;
 * nunca texto libre del usuario, nombres, notas ni la clave.
 */
import { esFechaValida, fechaLegibleIA, humanizarFechasISO } from './dateUtilsLocal';
import { ETIQUETAS_ANIMO, FRASES_ANIMO_IA, REGLA_ANIMO_CON_PALABRAS } from './textosCheckin';
import { EJEMPLO_NUMEROS_CON_CIFRAS, REGLA_NUMEROS_CON_CIFRAS, REGLA_ORTOGRAFIA, recortarTextoIA } from './textoIA';
import { etiquetaObjetivo } from './textosObjetivo';

/** Una clave por día (I2): `@fitness_tracker_resumen_dia_v1:<fecha>`. */
export const PREFIJO_RESUMEN_DIA = '@fitness_tracker_resumen_dia_v1:';
export const MAX_DIAS_RESUMEN_DIA = 30;
export const LARGO_RESUMEN_DIA = 280;
export const LARGO_ANIMO_DIA = 120;
const LARGO_FIRMA = 400;

/** Esquema de respuesta en el formato OpenAPI de Gemini. */
export const ESQUEMA_RESUMEN_DIA = Object.freeze({
  type: 'OBJECT',
  properties: {
    resumen: { type: 'STRING' },
    animo: { type: 'STRING' },
  },
  required: ['resumen', 'animo'],
  propertyOrdering: ['resumen', 'animo'],
});

/**
 * Contexto que se envía: los mismos datos de la hoja, solo números y la etiqueta cerrada del ánimo.
 * @param {Object} datos - de `datosResumenDia`
 * @param {string} fecha - «YYYY-MM-DD» local
 * @param {number|null} [hora] - Spec 281 (CA-6): hora local (0-23)
 */
export function construirContextoResumenDia(datos, fecha, hora = null) {
  if (!datos || !datos.hayDatos) return null;
  return {
    fecha,
    registrosEntreno: datos.registrosEntreno || 0,
    entreno: datos.entreno || null,
    kcal: datos.kcal || 0,
    metaKcal: datos.metaKcal ?? null,
    aguaMl: datos.aguaMl || 0,
    metaAgua: datos.metaAgua ?? null,
    suenoHoras: datos.suenoHoras ?? null,
    animo: datos.animo ? ETIQUETAS_ANIMO[datos.animo - 1] : null,
    minutosEstudio: datos.minutosEstudio || 0,
    metaEstudio: datos.metaEstudio ?? null,
    // Spec 256 (CA-2): sin lista, todas las áreas.
    areasActivas: Array.isArray(datos.areas) ? [...datos.areas] : null,
    // Spec 281 (CA-6): proteína, objetivo y hora para que el texto cuadre con su meta.
    proteinas: datos.proteinas || 0,
    metaProteinas: datos.metaProteinas ?? null,
    objetivo: datos.objetivo ?? null,
    hora: Number.isInteger(hora) && hora >= 0 && hora <= 23 ? hora : null,
  };
}

/** Prompt del resumen. Sin texto libre del usuario. */
export function construirPromptResumenDia(c) {
  // Spec 256 (CA-2): las áreas apagadas no se nombran.
  const activa = (clave) => !Array.isArray(c.areasActivas) || c.areasActivas.includes(clave);
  const lineas = [];
  if (activa('entreno')) lineas.push(c.registrosEntreno > 0 ? `- Entreno: ${c.entreno}.` : '- Entreno: nada registrado.');
  if (activa('comida')) {
    lineas.push(
      c.kcal > 0
        ? `- Calorías: ${c.kcal} kcal${c.metaKcal ? ` de una meta de ${c.metaKcal} kcal` : ' (sin meta)'}${
            c.metaKcal && c.kcal > c.metaKcal ? ` (${c.kcal - c.metaKcal} kcal por encima de la meta)` : ''
          }.`
        : '- Calorías: sin comidas anotadas.'
    );
    // Spec 281 (CA-7): proteína y objetivo tras las calorías.
    if (c.metaProteinas) lineas.push(`- Proteína: ${c.proteinas} g de una meta de ${c.metaProteinas} g.`);
    if (c.objetivo) lineas.push(`- Objetivo: ${etiquetaObjetivo(c.objetivo)}.`);
  }
  if (activa('agua')) {
    lineas.push(
      c.aguaMl > 0 ? `- Agua: ${c.aguaMl} ml${c.metaAgua ? ` de una meta de ${c.metaAgua} ml` : ''}.` : '- Agua: sin registrar.'
    );
  }
  if (activa('sueno')) lineas.push(c.suenoHoras ? `- Sueño: ${c.suenoHoras} horas.` : '- Sueño: sin registrar.');
  if (activa('estudio')) {
    lineas.push(
      c.minutosEstudio > 0
        ? `- Estudio: ${c.minutosEstudio} minutos${c.metaEstudio ? ` de una meta de ${c.metaEstudio}` : ''}.`
        : '- Estudio: sin registrar.'
    );
  }
  // Spec 264 (CA-5): el ánimo con palabras («te sentiste mal»), no como etiqueta suelta.
  const fraseAnimo = c.animo ? FRASES_ANIMO_IA[ETIQUETAS_ANIMO.indexOf(c.animo)] ?? c.animo.toLowerCase() : null;
  if (activa('animo')) lineas.push(fraseAnimo ? `- Ánimo: ${fraseAnimo}.` : '- Ánimo: sin registrar.');
  // Spec 264 (CA-5, CA-8): reglas extra tras la 8.
  const extra = [
    ...(activa('animo') && fraseAnimo ? [REGLA_ANIMO_CON_PALABRAS] : []),
    'La frase de "animo" debe cuadrar con los datos: si se pasó de la meta de calorías o le faltó agua, sueño o estudio, no digas que va bien; reconócelo con calma, sin reproche, y propone un paso concreto para el resto del día o para mañana.',
    // Spec 281 (CA-7): objetivo de déficit, proteína primero y nada más por hoy de noche.
    ...(activa('comida') &&
    (c.objetivo === 'Definición' || c.objetivo === 'Recomposición') &&
    c.metaKcal &&
    c.kcal < c.metaKcal
      ? ['Con su objetivo, quedar por debajo de la meta de calorías no es un fallo: no digas que le faltó llegar ni le pidas comer más para llegar.']
      : []),
    ...(activa('comida') && c.metaProteinas && c.proteinas < c.metaProteinas
      ? [`Si nombras algo que faltó, empieza por la proteína: le faltan ${c.metaProteinas - c.proteinas} g.`]
      : []),
    ...(c.hora >= 21 ? ['Ya es de noche: no le propongas comer ni hacer nada más hoy; si propones un paso, que sea para mañana.'] : []),
  ];
  return `Actúa como un entrenador cercano y sobrio. Resume en voz cercana el día de hoy de una persona que usa una app de hábitos.

HOY (${fechaLegibleIA(c.fecha)}):
${lineas.join('\n')}

REGLAS:
1. Usa solo los datos de arriba; no inventes cifras ni hábitos. Habla solo de estas áreas.
2. Sin reproches, sin culpa y nada médico. Sin emojis. Español neutro, en segunda persona. Frases claras y cortas.
3. Habla solo de hoy; no compares con otros días.
4. "resumen": máximo ${LARGO_RESUMEN_DIA} caracteres.
5. "animo": una frase breve de ánimo para el resto del día, máximo ${LARGO_ANIMO_DIA} caracteres.
6. Si mencionas la fecha, escríbela como «el domingo 29 de noviembre» o «hoy»; nunca en formato AAAA-MM-DD.
7. ${REGLA_NUMEROS_CON_CIFRAS} ${EJEMPLO_NUMEROS_CON_CIFRAS}
8. ${REGLA_ORTOGRAFIA}
${extra.map((r, i) => `${i + 9}. ${r}`).join('\n')}

Devuelve solo el objeto JSON del esquema.`;
}

/** Valida y normaliza la respuesta (corta a 280/120). `null` si falta un campo, está vacío o no es texto. */
export function validarResumenDia(json) {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return null;
  if (typeof json.resumen !== 'string' || typeof json.animo !== 'string') return null;
  const resumen = recortarTextoIA(humanizarFechasISO(json.resumen), LARGO_RESUMEN_DIA);
  const animo = recortarTextoIA(humanizarFechasISO(json.animo), LARGO_ANIMO_DIA);
  if (!resumen || !animo) return null;
  return { resumen, animo };
}

const esTextoHasta = (v, max) => typeof v === 'string' && v.trim().length > 0 && Array.from(v).length <= max;
const esObjetoPlano = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const sinProto = (v) => !Object.prototype.hasOwnProperty.call(v, '__proto__');

/**
 * ¿Es una entrada guardada válida? `{ fecha, resumen: { resumen, animo }, creadoEn, firma }`.
 * La usan la lectura y el respaldo (I2); con `clave`, la fecha debe coincidir con la de la clave.
 */
export function esResumenDiaValido(entrada, clave) {
  if (!esObjetoPlano(entrada) || !sinProto(entrada)) return false;
  if (!esFechaValida(entrada.fecha)) return false;
  if (typeof clave === 'string' && clave !== `${PREFIJO_RESUMEN_DIA}${entrada.fecha}`) return false;
  if (!Number.isFinite(entrada.creadoEn)) return false;
  if (entrada.firma !== undefined && !(typeof entrada.firma === 'string' && entrada.firma.length <= LARGO_FIRMA)) return false;
  const r = entrada.resumen;
  if (!esObjetoPlano(r) || !sinProto(r)) return false;
  return esTextoHasta(r.resumen, LARGO_RESUMEN_DIA) && esTextoHasta(r.animo, LARGO_ANIMO_DIA);
}

/** Firma del día para saber si el resumen guardado se hizo con otros datos: el propio texto local. */
export const firmaResumenDia = (textoLocal) => String(textoLocal ?? '').slice(0, LARGO_FIRMA);
