/**
 * Consejo diario con IA (Spec 079): contexto, prompt, esquema y validación. Funciones puras.
 * Solo se envían agregados numéricos y el objetivo del perfil (lista cerrada): nada de nombre,
 * fotos ni texto libre del usuario.
 */
import { obtenerFechaLocal } from './dateUtilsLocal';
import { EJEMPLO_NUMEROS_CON_CIFRAS, REGLA_NUMEROS_CON_CIFRAS } from './textoIA';
import { etiquetaObjetivo } from './textosObjetivo';

/** Copia de `OBJETIVOS_PERFIL_VALIDOS` (storage.js); un test vigila que coincidan. Así nunca sale texto libre. */
export const OBJETIVOS_CONSEJO = ['Mantenimiento', 'Volumen', 'Definición', 'Recomposición'];
export const LARGO_TITULO = 60;
export const LARGO_CONSEJO = 240;
export const AREAS_CONSEJO = ['entreno', 'comida', 'agua', 'estudio', 'descanso'];
export const ACCIONES_VALIDAS = ['entreno', 'comida', 'agua', 'estudio', 'semana'];

/** Texto e icono del botón por acción: los pone la app, no la IA (RF-6). */
export const ACCIONES_CONSEJO = Object.freeze({
  entreno: { texto: 'Empezar ejercicio', icono: 'activity' },
  comida: { texto: 'Registrar comida', icono: 'pie-chart' },
  agua: { texto: '+ 250 ml', icono: 'droplet', etiqueta: '+ 250 ml: sumar un vaso de agua' },
  estudio: { texto: 'Registrar estudio', icono: 'book-open' },
  semana: { texto: 'Ver tu año', icono: 'calendar' },
});

/** Esquema de respuesta en el formato OpenAPI de Gemini (RF-5). */
export const ESQUEMA_CONSEJO = Object.freeze({
  type: 'OBJECT',
  properties: {
    titulo: { type: 'STRING' },
    consejo: { type: 'STRING' },
    area: { type: 'STRING', enum: AREAS_CONSEJO },
    accion: { type: 'STRING', enum: ACCIONES_VALIDAS },
  },
  required: ['titulo', 'consejo', 'area', 'accion'],
  propertyOrdering: ['titulo', 'consejo', 'area', 'accion'],
});

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const positivoONull = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
};
const redondear1 = (n) => Math.round(n * 10) / 10;

/** Las 7 fechas locales anteriores a `fechaHoy` (sin incluirla), de la más reciente a la más antigua. */
export function fechasPrevias(fechaHoy, dias = 7) {
  const [y, m, d] = String(fechaHoy).split('-').map(Number);
  if (!y || !m || !d) return [];
  return Array.from({ length: dias }, (_, i) => obtenerFechaLocal(new Date(y, m - 1, d - (i + 1))));
}

/**
 * Agregados de los 7 días previos + lo de hoy + metas (RF-4).
 * `hayDatos` es false si no hay nada registrado en la ventana ni hoy: entonces no se pide consejo.
 */
export function construirContextoConsejo({ fechaHoy, resumenAnual = {}, hoy = {}, metas = {}, perfil = {}, hora = 12 } = {}) {
  const fechas = fechasPrevias(fechaHoy);
  let diasEntreno = 0;
  let diasDescanso = 0;
  let comidas = 0;
  let kcal = 0;
  let diasConComida = 0;
  let agua = 0;
  let diasConAgua = 0;
  let diasEstudio = 0;
  let minutosEstudio = 0;
  let diasConRegistro = 0;

  fechas.forEach((f) => {
    const e = resumenAnual?.[f];
    if (!e) return;
    // Spec 090: un día con solo ánimo o sueño no cuenta (el consejo no los usa).
    if (
      e.hasWorkout ||
      e.isRestDay ||
      num(e.comidasCount) > 0 ||
      num(e.aguaMl) > 0 ||
      num(e.minutosEstudio) > 0
    ) {
      diasConRegistro += 1;
    }
    if (e.hasWorkout) diasEntreno += 1;
    else if (e.isRestDay) diasDescanso += 1;
    if (num(e.comidasCount) > 0) {
      diasConComida += 1;
      comidas += num(e.comidasCount);
      kcal += num(e.calorias);
    }
    if (num(e.aguaMl) > 0) {
      diasConAgua += 1;
      agua += num(e.aguaMl);
    }
    if (num(e.minutosEstudio) > 0) {
      diasEstudio += 1;
      minutosEstudio += num(e.minutosEstudio);
    }
  });

  const deHoy = {
    ejercicios: Math.round(num(hoy.ejercicios)),
    kcal: Math.round(num(hoy.kcal)),
    proteinas: Math.round(num(hoy.proteinas)),
    aguaMl: Math.round(num(hoy.aguaMl)),
    minutosEstudio: Math.round(num(hoy.minutosEstudio)),
  };
  const hayHoy = Object.values(deHoy).some((v) => v > 0);

  return {
    hayDatos: diasConRegistro > 0 || hayHoy,
    semana: {
      diasConRegistro,
      diasEntreno,
      diasDescanso,
      mediaComidasPorDia: diasConComida ? redondear1(comidas / diasConComida) : 0,
      mediaKcal: diasConComida ? Math.round(kcal / diasConComida) : 0,
      diasConAgua,
      mediaAguaMl: diasConAgua ? Math.round(agua / diasConAgua) : 0,
      diasEstudio,
      minutosEstudio: Math.round(minutosEstudio),
    },
    hoy: deHoy,
    metas: {
      kcal: positivoONull(metas.kcal),
      proteinas: positivoONull(metas.proteinas),
      aguaMl: positivoONull(metas.agua),
      diasEntrenoSemana: positivoONull(metas.diasSemana),
    },
    objetivo: OBJETIVOS_CONSEJO.includes(perfil?.objetivo) ? perfil.objetivo : null,
    hora: Math.max(0, Math.min(23, Math.trunc(Number(hora)) || 0)),
  };
}

const oNoDefinida = (v, unidad = '') => (v === null || v === undefined ? 'sin meta' : `${v}${unidad}`);

/** Prompt del consejo (RF-4, RF-5). No lleva nombre, clave ni texto libre del usuario. */
export function construirPromptConsejo(c) {
  const s = c.semana;
  return `Actúa como un entrenador de hábitos sobrio y cercano. Da UN consejo para hoy a partir de estos datos de una app de registro (entreno, comida, agua y estudio).

ÚLTIMOS 7 DÍAS (sin hoy):
- Días con algún registro: ${s.diasConRegistro} de 7
- Días con entreno: ${s.diasEntreno} | Días de descanso marcados: ${s.diasDescanso}
- Comidas por día (días con comida): ${s.mediaComidasPorDia} | Kcal medias: ${s.mediaKcal}
- Días con agua: ${s.diasConAgua} | Agua media: ${s.mediaAguaMl} ml
- Días con estudio: ${s.diasEstudio} | Minutos de estudio: ${s.minutosEstudio}

HOY (en curso, hora local ${c.hora}):
- Ejercicios: ${c.hoy.ejercicios} | Kcal: ${c.hoy.kcal} | Proteína: ${c.hoy.proteinas} g
- Agua: ${c.hoy.aguaMl} ml | Estudio: ${c.hoy.minutosEstudio} min

METAS:
- Kcal: ${oNoDefinida(c.metas.kcal)} | Proteína: ${oNoDefinida(c.metas.proteinas, ' g')} | Agua: ${oNoDefinida(c.metas.aguaMl, ' ml')}
- Días de entreno por semana: ${oNoDefinida(c.metas.diasEntrenoSemana)}
- Objetivo: ${etiquetaObjetivo(c.objetivo) || 'sin definir'}

REGLAS:
1. Un solo consejo concreto y accionable para hoy. Si los datos lo permiten, relaciona al menos dos áreas (por ejemplo, agua y entreno, o estudio y descanso).
2. Usa solo los datos de arriba; no inventes cifras. Si hay pocos datos, da un consejo para empezar a registrar.
3. Nada médico ni dietas extremas. Sin emojis. No menciones rachas ni días seguidos. Español neutro, en segunda persona.
4. No aludas a la hora ni al momento del día (nada de «buenos días» ni «esta noche»): el consejo se muestra todo el día.
5. "titulo": máximo ${LARGO_TITULO} caracteres. "consejo": máximo ${LARGO_CONSEJO} caracteres.
6. "area": el área principal del consejo (${AREAS_CONSEJO.join(', ')}).
7. "accion": lo que el usuario puede hacer ahora con un botón (${ACCIONES_VALIDAS.join(', ')}); "semana" abre su resumen del año.
8. ${REGLA_NUMEROS_CON_CIFRAS} ${EJEMPLO_NUMEROS_CON_CIFRAS}

Devuelve solo el objeto JSON del esquema.`;
}

const texto = (v, max) => {
  if (typeof v !== 'string') return '';
  const limpio = v.replace(/\s+/g, ' ').trim();
  return limpio.length > max ? `${limpio.slice(0, max - 1).trimEnd()}…` : limpio;
};

/** Valida y normaliza la respuesta (RF-5). Devuelve `null` si no sirve. */
export function validarConsejo(json) {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return null;
  const titulo = texto(json.titulo, LARGO_TITULO);
  const consejo = texto(json.consejo, LARGO_CONSEJO);
  const area = AREAS_CONSEJO.includes(json.area) ? json.area : null;
  const accion = ACCIONES_VALIDAS.includes(json.accion) ? json.accion : null;
  if (!titulo || !consejo || !area || !accion) return null;
  return { titulo, consejo, area, accion };
}
