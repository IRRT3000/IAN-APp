/**
 * Pasos escritos de «Cómo se hace» (Spec 125, RF-4): de 3 a 4 frases cortas, en tú y sin jerga, y una nota de
 * seguridad para cada ejercicio de los planes «Empiezo de cero». Se buscan por el `id` del catálogo; para un
 * ejercicio que llega solo con su nombre (una rutina o un registro), `pasosDeEjercicio` lo resuelve por el nombre
 * actual del catálogo (también con un nombre viejo, Spec 112).
 */
import { CATALOGO_EJERCICIOS_BASE } from './catalogoEjercicios';
import { nombreCanonicoEjercicio, normalizarTextoEjercicio } from '../utils/nombresEjercicio';

export const AVISO_COMO_SE_HACE = 'Es orientativo y no sustituye a un profesional.';

export const PASOS_EJERCICIO = Object.freeze({
  'base-casa-1': {
    pasos: [
      'Ponte de pie con los pies a la anchura de los hombros.',
      'Baja la cadera hacia atrás, como si fueras a sentarte.',
      'Baja hasta donde te resulte cómodo, con la espalda recta.',
      'Sube empujando el suelo con los pies.',
    ],
    seguridad: 'Las rodillas siguen la dirección de los pies. Si te duelen, baja menos.',
  },
  'base-casa-2': {
    pasos: [
      'Túmbate boca arriba con las rodillas dobladas y los pies en el suelo.',
      'Aprieta los glúteos y sube la cadera.',
      'Mantén un segundo arriba, con el cuerpo en línea.',
      'Baja despacio hasta el suelo.',
    ],
    seguridad: 'No arquees la espalda al subir. Si notas molestia en la zona lumbar, sube menos.',
  },
  'base-casa-3': {
    pasos: [
      'Ponte de pie frente a una pared, a un paso de ella.',
      'Apoya las manos en la pared a la altura del pecho.',
      'Dobla los codos y acerca el pecho a la pared.',
      'Empuja la pared para volver al inicio.',
    ],
    seguridad: 'Usa calzado que no resbale. Cuanto más cerca de la pared, más fácil.',
  },
  'base-casa-4': {
    pasos: [
      'Apoya las manos en el suelo, algo más abiertas que los hombros.',
      'Apoya las rodillas y forma una línea de rodillas a cabeza.',
      'Baja el pecho doblando los codos.',
      'Empuja el suelo para subir.',
    ],
    seguridad: 'Pon una toalla bajo las rodillas. Si te cuesta, vuelve a hacerlas en la pared.',
  },
  'base-casa-5': {
    pasos: [
      'Siéntate en el borde de una silla firme.',
      'Cruza los brazos sobre el pecho.',
      'Levántate despacio empujando con los pies.',
      'Vuelve a sentarte con control.',
    ],
    seguridad: 'Usa una silla que no se mueva; si te mareas, para.',
  },
  'base-casa-6': {
    pasos: [
      'Ponte de pie y apoya las manos en una pared o en el respaldo de una silla.',
      'Sube despacio sobre las puntas de los pies.',
      'Mantén un segundo arriba.',
      'Baja los talones con control.',
    ],
    seguridad: 'No sueltes el apoyo. Si pierdes el equilibrio, para y descansa.',
  },
  'base-casa-7': {
    pasos: [
      'De pie o en una silla, con los brazos relajados.',
      'Sube los hombros hacia las orejas.',
      'Llévalos hacia atrás y luego hacia abajo, en círculo.',
      'Haz la mitad de las veces hacia delante.',
    ],
    seguridad: 'Hazlo despacio y sin forzar. Si algo duele, haz círculos más pequeños.',
  },
  'base-core-3': {
    pasos: [
      'Apoya los antebrazos en el suelo, con los codos bajo los hombros.',
      'Estira las piernas y apoya las puntas de los pies.',
      'Mantén el cuerpo en línea, de la cabeza a los talones.',
      'Aguanta los segundos que toca sin dejar de respirar.',
    ],
    seguridad: 'No dejes que la cadera se hunda. Si cuesta, apoya las rodillas.',
  },
  'base-core-6': {
    pasos: [
      'Túmbate boca arriba con las rodillas dobladas.',
      'Pon las manos en el pecho o junto a la cabeza, sin tirar del cuello.',
      'Sube un poco los hombros del suelo apretando el abdomen.',
      'Baja despacio.',
    ],
    seguridad: 'El movimiento es corto: no hace falta sentarse del todo. Para si te duele el cuello.',
  },
  'base-core-7': {
    pasos: [
      'Túmbate de lado y apoya el antebrazo, con el codo bajo el hombro.',
      'Sube la cadera hasta que el cuerpo forme una línea.',
      'Aguanta los segundos que toca y respira con calma.',
      'Repite del otro lado.',
    ],
    seguridad: 'Si cuesta, apoya la rodilla de abajo. No dejes caer la cadera.',
  },
  'base-core-11': {
    pasos: [
      'Ponte a cuatro patas, con las manos bajo los hombros y las rodillas bajo la cadera.',
      'Estira a la vez un brazo hacia delante y la pierna contraria hacia atrás.',
      'Mantén un segundo sin girar la cadera.',
      'Vuelve despacio y cambia de lado.',
    ],
    seguridad: 'Mira al suelo y no arquees la espalda. Pon una toalla bajo las rodillas.',
  },
  'base-pierna-2': {
    pasos: [
      'Siéntate en la máquina con la espalda apoyada en el respaldo.',
      'Pon los pies en la plataforma, a la anchura de la cadera.',
      'Quita el seguro y baja la plataforma doblando las rodillas.',
      'Empuja sin bloquear del todo las rodillas al subir.',
    ],
    seguridad: 'Vuelve a poner el seguro al terminar. No despegues la espalda del respaldo.',
  },
  'base-pecho-8': {
    pasos: [
      'Ajusta el asiento para que los agarres queden a la altura del pecho.',
      'Siéntate con la espalda apoyada en el respaldo.',
      'Empuja los agarres hacia delante hasta casi estirar los brazos.',
      'Vuelve despacio hasta el inicio.',
    ],
    seguridad: 'Mantén los hombros bajos y la espalda en el respaldo. Para si te duele el hombro.',
  },
  'base-espalda-1': {
    pasos: [
      'Siéntate y ajusta el rodillo sobre los muslos.',
      'Coge la barra con las manos algo más abiertas que los hombros.',
      'Baja la barra hasta la parte alta del pecho, llevando los codos hacia abajo.',
      'Sube la barra despacio hasta estirar los brazos.',
    ],
    seguridad: 'Baja la barra por delante de la cara, nunca por detrás de la nuca.',
  },
  'base-espalda-8': {
    pasos: [
      'Ajusta el asiento para que el pecho quede contra el apoyo.',
      'Coge los agarres con los brazos estirados.',
      'Tira de los agarres llevando los codos hacia atrás.',
      'Vuelve despacio hasta estirar los brazos.',
    ],
    seguridad: 'No despegues el pecho del apoyo ni tires con la espalda baja.',
  },
  'base-hombro-10': {
    pasos: [
      'Ajusta el asiento para que los agarres queden a la altura de los hombros.',
      'Siéntate con la espalda apoyada en el respaldo.',
      'Empuja los agarres hacia arriba sin bloquear los codos.',
      'Baja despacio hasta la altura de los hombros.',
    ],
    seguridad: 'Empieza con poco peso. Para si notas un pinchazo en el hombro.',
  },
});

// Índice nombre normalizado → id, solo de los ejercicios con pasos.
const INDICE_NOMBRE_A_ID_PASOS = new Map(
  CATALOGO_EJERCICIOS_BASE.filter((e) => Object.hasOwn(PASOS_EJERCICIO, e.id)).map((e) => [
    normalizarTextoEjercicio(e.nombre),
    e.id,
  ])
);

/**
 * Pasos de un ejercicio por su `id` del catálogo o, si no, por su nombre. Devuelve `{ id, pasos, seguridad }` o null.
 * @param {{ id?: string, nombre?: string }} datos
 */
export function pasosDeEjercicio(datos) {
  const { id, nombre } = datos ?? {};
  const resuelto =
    typeof id === 'string' && Object.hasOwn(PASOS_EJERCICIO, id)
      ? id
      : INDICE_NOMBRE_A_ID_PASOS.get(normalizarTextoEjercicio(nombreCanonicoEjercicio(nombre))) ?? null;
  return resuelto ? { id: resuelto, ...PASOS_EJERCICIO[resuelto] } : null;
}
