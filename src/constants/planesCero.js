/**
 * Planes guiados «Empiezo de cero» (Spec 125, RF-1 y RF-2). Contenido estático: tres planes de 6 semanas y 3 días
 * por semana. Cada sesión es una lista de ejercicios del catálogo por `idCatalogo`; `segundos: true` marca los que
 * se cuentan en segundos (las planchas) y `desdeSemana`/`hastaSemana` los que cambian con la semana (las flexiones
 * en casa). La progresión es la misma para los tres planes. Nada de esto sustituye a un profesional.
 */

export const SEMANAS_PLAN = 6;

/** Series, repeticiones y segundos según la semana: la fila que vale es la última con `desde` ≤ semana. */
export const PROGRESION = Object.freeze([
  Object.freeze({ desde: 1, series: 2, reps: 10, segundos: 20 }),
  Object.freeze({ desde: 3, series: 3, reps: 10, segundos: 30 }),
  Object.freeze({ desde: 5, series: 3, reps: 12, segundos: 40 }),
]);

export const GUIA_PESO_GIMNASIO =
  'Elige un peso con el que puedas hacer todas las repeticiones con buena técnica y te sobren 2.';

// Spec 185: «Detente si…» (antes «Para si…», que se leía como la preposición).
export const AVISO_PLAN =
  'Este plan es orientativo y no sustituye a un profesional. Si tienes una lesión, dolor o una enfermedad, consulta antes con tu médico. Detente si sientes dolor, mareo o falta de aire.';

// Spec 185: dice dónde se marca (en la ronda 3 no se encontraba la casilla).
export const NOTA_DESCANSO_PLAN = 'Toca el círculo con el número al terminar cada serie: así empieza el descanso.';

const congelar = (lista) => Object.freeze(lista.map((e) => Object.freeze({ ...e })));

export const PLANES_CERO = Object.freeze([
  Object.freeze({
    id: 'cero-casa',
    titulo: 'En casa, sin material',
    nombreCorto: 'Casa',
    paraQuien: 'Para empezar en casa, con tu propio cuerpo.',
    duracion: '6 semanas · 3 días por semana',
    material: 'Sin material: una toalla o una esterilla para el suelo.',
    semanas: SEMANAS_PLAN,
    sesiones: Object.freeze({
      A: congelar([
        { idCatalogo: 'base-casa-1' }, // Sentadilla con peso corporal
        { idCatalogo: 'base-casa-3', hastaSemana: 2 }, // Flexiones en la pared
        { idCatalogo: 'base-casa-4', desdeSemana: 3 }, // Flexiones con rodillas apoyadas
        { idCatalogo: 'base-casa-2' }, // Puente de glúteo en el suelo
        { idCatalogo: 'base-core-3', segundos: true }, // Plancha isométrica abdominal
      ]),
      B: congelar([
        { idCatalogo: 'base-casa-1' }, // Sentadilla con peso corporal
        { idCatalogo: 'base-core-11' }, // Cuadrupedia con brazo y pierna alternos
        { idCatalogo: 'base-core-6' }, // Abdominales cortos en el suelo
        { idCatalogo: 'base-core-7', segundos: true }, // Plancha lateral isométrica
      ]),
    }),
  }),
  Object.freeze({
    id: 'cero-gimnasio',
    titulo: 'En gimnasio, con máquinas',
    nombreCorto: 'Gimnasio',
    paraQuien: 'Para tus primeras semanas en el gimnasio, con máquinas guiadas.',
    duracion: '6 semanas · 3 días por semana',
    material: 'Máquinas del gimnasio: prensa, press, jalón y remo.',
    semanas: SEMANAS_PLAN,
    sesiones: Object.freeze({
      A: congelar([
        { idCatalogo: 'base-pierna-2' }, // Prensa de piernas 45°
        { idCatalogo: 'base-pecho-8' }, // Press en máquina sentado
        { idCatalogo: 'base-espalda-1' }, // Jalón al pecho en polea
        { idCatalogo: 'base-core-3', segundos: true }, // Plancha isométrica abdominal
      ]),
      B: congelar([
        { idCatalogo: 'base-pierna-2' }, // Prensa de piernas 45°
        { idCatalogo: 'base-espalda-8' }, // Remo en máquina con apoyo en pecho
        { idCatalogo: 'base-hombro-10' }, // Press de hombros en máquina
        { idCatalogo: 'base-core-3', segundos: true }, // Plancha isométrica abdominal
      ]),
    }),
  }),
  Object.freeze({
    id: 'cero-caminar',
    titulo: 'Caminar y movilidad',
    nombreCorto: 'Movilidad',
    paraQuien: 'Para moverte más sin impacto: una caminata y ejercicios suaves.',
    duracion: '6 semanas · 3 días por semana',
    material: 'Calzado cómodo y una silla firme.',
    semanas: SEMANAS_PLAN,
    sesiones: Object.freeze({
      A: congelar([
        { idCatalogo: 'base-casa-5' }, // Sentarse y levantarse de una silla
        { idCatalogo: 'base-casa-6' }, // Elevación de talones con apoyo
        { idCatalogo: 'base-casa-7' }, // Círculos de hombros
        { idCatalogo: 'base-core-11' }, // Cuadrupedia con brazo y pierna alternos
      ]),
    }),
    caminata: Object.freeze({ minutosPorSemana: Object.freeze([10, 10, 15, 15, 20, 20]) }),
  }),
]);

export const IDS_PLANES_CERO = Object.freeze(PLANES_CERO.map((p) => p.id));

export const planCeroPorId = (id) => PLANES_CERO.find((p) => p.id === id) ?? null;
