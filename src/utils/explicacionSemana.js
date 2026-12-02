/**
 * «Explicar mi semana con IA» (Spec 116, RF-3): contexto, prompt, esquema y validación. Funciones puras.
 * Solo viajan números agregados de la semana pasada y la etiqueta del objetivo. Nunca texto libre del
 * usuario, nombres, notas ni la clave.
 */
import { formatearDecimal } from './formatoNumero';
import { EJEMPLO_NUMEROS_CON_CIFRAS, REGLA_NUMEROS_CON_CIFRAS, REGLA_ORTOGRAFIA } from './textoIA';
import { etiquetaObjetivo } from './textosObjetivo';
import { LARGO_EXPLICACION_SEMANA, LARGO_SUGERENCIA_SEMANA } from './constancia';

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
 */
export function construirContextoSemana(datos, objetivo = null, areas) {
  if (!datos) return null;
  return {
    lunes: datos.lunes,
    diasActivos: datos.diasActivos,
    diasPosibles: datos.diasPosibles ?? 7,
    kcal: datos.kcal ? { media: datos.kcal.media, meta: datos.kcal.meta, dias: datos.kcal.dias } : null,
    peso: datos.peso ? { cambioKg: datos.peso.cambioKg, pesos: datos.peso.pesos } : null,
    estudioMin: datos.estudioMin ?? null,
    diasEntreno: datos.diasEntreno ?? 0,
    areasActivas: Array.isArray(areas) ? [...areas] : null,
    objetivo: OBJETIVOS.includes(objetivo) ? objetivo : null,
  };
}

const kg = (v) => `${v > 0 ? '+' : ''}${formatearDecimal(v, { decimales: 1 })} kg`;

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
  lineas.push(c.peso ? `- Cambio de la tendencia de peso: ${kg(c.peso.cambioKg)} (${c.peso.pesos} pesajes).` : '- Peso: sin datos suficientes.');
  if (activa('estudio')) lineas.push(c.estudioMin ? `- Estudio: ${c.estudioMin} minutos.` : '- Estudio: sin registros.');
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

Devuelve solo el objeto JSON del esquema.`;
}

const recortar = (v, max) => {
  const limpio = v.replace(/\s+/g, ' ').trim();
  return limpio.length > max ? `${limpio.slice(0, max - 1).trimEnd()}…` : limpio;
};

/**
 * Valida y normaliza la respuesta. Corta a 300/140 caracteres (como la Spec 115) y devuelve null solo si
 * falta un campo, está vacío o no es texto.
 */
export function validarExplicacionSemana(json) {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return null;
  if (typeof json.explicacion !== 'string' || typeof json.sugerencia !== 'string') return null;
  const explicacion = recortar(json.explicacion, LARGO_EXPLICACION_SEMANA);
  const sugerencia = recortar(json.sugerencia, LARGO_SUGERENCIA_SEMANA);
  if (!explicacion || !sugerencia) return null;
  return { explicacion, sugerencia };
}
