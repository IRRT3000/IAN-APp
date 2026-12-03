/**
 * «Explicar mi semana con IA» (Spec 116, RF-3): contexto, prompt, esquema y validación. Funciones puras.
 * Solo viajan números agregados de la semana pasada y la etiqueta del objetivo. Nunca texto libre del
 * usuario, nombres, notas ni la clave.
 */
import { formatearDecimal } from './formatoNumero';
import { EJEMPLO_NUMEROS_CON_CIFRAS, REGLA_NUMEROS_CON_CIFRAS, REGLA_ORTOGRAFIA, recortarTextoIA } from './textoIA';
import { etiquetaObjetivo } from './textosObjetivo';
import { LARGO_EXPLICACION_SEMANA, LARGO_SUGERENCIA_SEMANA } from './constancia';
import { ETIQUETAS_ANIMO } from './textosCheckin';

/** Esquema de respuesta en el formato OpenAPI de Gemini. */
export const ESQUEMA_EXPLICACION_SEMANA = Object.freeze({
  type: 'OBJECT',
  properties: {
    explicacion: { type: 'STRING' },
    sugerencia: { type: 'STRING' },
  },
  required: ['explicacion', 'sugerencia'],
  propertyOrdering: ['explicacion', 'sugerencia'],
});

const OBJETIVOS = ['Definición', 'Mantenimiento', 'Volumen', 'Recomposición'];

/**
 * Contexto que se envía: los mismos datos de la tarjeta (RF-3).
 * @param {Object} datos - de `datosSemanaPasada`
 * @param {string|null} objetivo - valor guardado del perfil
 * @param {string[]} [areas] - Spec 256 (CA-4): áreas activas; sin ellas, todas.
 * @param {{ fisicoVisible?: boolean }} [opciones] - Spec 265 (CA-4): con Físico oculto, el peso no viaja.
 */
export function construirContextoSemana(datos, objetivo = null, areas, opciones = {}) {
  if (!datos) return null;
  const { fisicoVisible = true } = opciones;
  return {
    lunes: datos.lunes,
    diasActivos: datos.diasActivos,
    diasPosibles: datos.diasPosibles ?? 7,
    kcal: datos.kcal ? { media: datos.kcal.media, meta: datos.kcal.meta, dias: datos.kcal.dias } : null,
    peso:
      datos.peso && fisicoVisible
        ? { cambioKg: datos.peso.cambioKg, pesos: datos.peso.pesos, primerKg: datos.peso.primerKg, ultimoKg: datos.peso.ultimoKg }
        : null,
    estudioMin: datos.estudioMin ?? null,
    diasEntreno: datos.diasEntreno ?? 0,
    // Spec 265 (CA-5, CA-6): solo números agregados.
    sueno: datos.sueno ? { media: datos.sueno.media, dias: datos.sueno.dias } : null,
    animo: datos.animo ? { media: datos.animo.media, dias: datos.animo.dias } : null,
    agua: datos.agua ? { mediaMl: datos.agua.mediaMl, meta: datos.agua.meta, dias: datos.agua.dias } : null,
    records: datos.records ?? 0,
    minutosCardio: datos.minutosCardio ?? null,
    metaEstudio: datos.metaEstudio ? { meta: datos.metaEstudio.meta, dias: datos.metaEstudio.dias } : null,
    areasActivas: Array.isArray(areas) ? [...areas] : null,
    objetivo: OBJETIVOS.includes(objetivo) ? objetivo : null,
  };
}

const kg = (v) => `${v > 0 ? '+' : ''}${formatearDecimal(v, { decimales: 1 })} kg`;
const esNumero = (v) => typeof v === 'number' && Number.isFinite(v);

/** Spec 265 (CA-3, CA-4): línea del peso real y la tendencia; sin peso, ninguna. */
function lineaPeso(p) {
  const tendencia = `Cambio de la tendencia (la media suavizada de los pesajes): ${kg(p.cambioKg)}.`;
  if (!esNumero(p.primerKg) || !esNumero(p.ultimoKg)) return `- Peso: ${tendencia}`;
  const primer = formatearDecimal(p.primerKg, { decimales: 1 });
  const ultimo = formatearDecimal(p.ultimoKg, { decimales: 1 });
  return `- Peso: primer pesaje de la semana ${primer} kg y último ${ultimo} kg (${p.pesos} pesajes). ${tendencia}`;
}

/** Spec 265 (CA-7): áreas activas y si Físico se ve, para no mostrar una explicación pedida con otros ajustes. */
export const firmaExplicacionSemana = (areas, fisicoVisible) =>
  `${Array.isArray(areas) ? areas.join(',') : 'todas'}|${fisicoVisible ? 'fisico' : 'sin-fisico'}`;

/** Prompt de la explicación. Sin texto libre del usuario. */
export function construirPromptExplicacionSemana(c) {
  // Spec 256 (CA-4): las áreas apagadas no se nombran.
  const activa = (clave) => !Array.isArray(c.areasActivas) || c.areasActivas.includes(clave);
  const lineas = [`- Días con algún registro: ${c.diasActivos} de ${c.diasPosibles ?? 7}.`];
  if (activa('entreno')) lineas.push(`- Días con entreno: ${c.diasEntreno ?? 0} de ${c.diasPosibles ?? 7}.`);
  if (activa('comida') && c.kcal) {
    lineas.push(
      c.kcal.meta
        ? `- Media de calorías en ${c.kcal.dias} días con comidas: ${c.kcal.media} kcal; meta diaria ${c.kcal.meta} kcal.`
        : `- Media de calorías en ${c.kcal.dias} días con comidas: ${c.kcal.media} kcal (sin meta).`
    );
  } else if (activa('comida')) {
    lineas.push('- Calorías: pocos días con comidas anotadas.');
  }
  if (c.peso) lineas.push(lineaPeso(c.peso));
  if (activa('estudio')) lineas.push(c.estudioMin ? `- Estudio: ${c.estudioMin} minutos.` : '- Estudio: sin registros.');
  // Spec 265 (CA-5, CA-6): una línea por área activa con dato.
  if (activa('sueno') && c.sueno) {
    lineas.push(`- Sueño medio: ${formatearDecimal(c.sueno.media, { decimales: 1 })} h en ${c.sueno.dias} noches.`);
  }
  if (activa('animo') && c.animo && ETIQUETAS_ANIMO[c.animo.media - 1]) {
    lineas.push(`- Ánimo medio: ${ETIQUETAS_ANIMO[c.animo.media - 1].toLowerCase()} (${c.animo.dias} días).`);
  }
  if (activa('agua') && c.agua) {
    const meta = c.agua.meta ? `meta ${formatearDecimal(c.agua.meta, { decimales: 0 })} ml` : '(sin meta)';
    lineas.push(`- Agua: media de ${formatearDecimal(c.agua.mediaMl, { decimales: 0 })} ml al día en ${c.agua.dias} días; ${meta}.`);
  }
  if (activa('entreno') && c.records > 0) lineas.push(`- Récords de fuerza: ${c.records}.`);
  if (activa('entreno') && c.minutosCardio) lineas.push(`- Cardio: ${formatearDecimal(c.minutosCardio, { decimales: 0 })} minutos.`);
  if (activa('estudio') && c.metaEstudio) {
    lineas.push(`- Meta semanal: ${c.metaEstudio.meta} días con estudio; la semana pasada hubo ${c.metaEstudio.dias}.`);
  }
  const reglaTendencia = c.peso
    ? '\n9. El cambio de la tendencia se nombra "la tendencia de tu peso", nunca "tu peso"; para el peso real usa el primer y el último pesaje.'
    : '';
  const objetivo = c.objetivo ? etiquetaObjetivo(c.objetivo) : 'sin indicar';
  return `Actúa como un entrenador cercano y sobrio. Explica en pocas palabras la semana pasada de una persona que usa una app de hábitos.

SEMANA QUE EMPIEZA EL ${c.lunes}. Objetivo: ${objetivo}.
${lineas.join('\n')}

REGLAS:
1. Usa solo los datos de arriba; no inventes cifras ni hábitos.
2. Sin reproches, sin culpa y nada médico. Sin emojis. Español neutro, en segunda persona.
3. Habla de los días de la semana con registro, nunca de si fueron consecutivos.
4. "explicacion": máximo ${LARGO_EXPLICACION_SEMANA} caracteres.
5. "sugerencia": una sola idea concreta para esta semana, máximo ${LARGO_SUGERENCIA_SEMANA} caracteres.
6. ${REGLA_NUMEROS_CON_CIFRAS} ${EJEMPLO_NUMEROS_CON_CIFRAS}
7. ${REGLA_ORTOGRAFIA}
8. No hables de datos que no aparecen en la lista, ni para decir que faltan.${reglaTendencia}

Devuelve solo el objeto JSON del esquema.`;
}

/**
 * Valida y normaliza la respuesta. Corta a 300/140 caracteres (como la Spec 115) y devuelve null solo si
 * falta un campo, está vacío o no es texto.
 */
export function validarExplicacionSemana(json) {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return null;
  if (typeof json.explicacion !== 'string' || typeof json.sugerencia !== 'string') return null;
  const explicacion = recortarTextoIA(json.explicacion, LARGO_EXPLICACION_SEMANA);
  const sugerencia = recortarTextoIA(json.sugerencia, LARGO_SUGERENCIA_SEMANA);
  if (!explicacion || !sugerencia) return null;
  return { explicacion, sugerencia };
}
