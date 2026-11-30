/**
 * «¿Qué significa?» (Spec 114, RF-6): términos de la app en lenguaje llano, para quien empieza.
 * Cada término es un elemento que existe en la app con ese nombre (comprobado al escribirlo):
 * la tendencia de peso se llama «Peso promedio» desde la Spec 112 y el número de las pestañas no es rojo.
 * `clave` sirve de `enfoque` para abrir la hoja ya desplazada a ese término.
 */
import { PALETA_NIVELES_VASO } from '../utils/waterGlassEngine';

const NIVELES = [0, 1, 2, 3, 4]
  .map((n) => `${n}, ${PALETA_NIVELES_VASO[n].leyenda.toLowerCase()}`)
  .join('; ');

export const GLOSARIO = Object.freeze([
  {
    clave: 'serie',
    termino: 'Serie',
    explicacion: 'Una tanda de un ejercicio sin parar. Por ejemplo, levantar la pesa 10 veces y descansar.',
  },
  {
    clave: 'repeticiones',
    termino: 'Repeticiones',
    explicacion: 'Las veces que haces el movimiento dentro de una serie. «3 × 10» son 3 series de 10.',
  },
  {
    clave: 'volumen',
    termino: 'Volumen',
    explicacion: 'Todo lo que levantaste en un ejercicio: peso por repeticiones, sumado en todas las series.',
  },
  {
    clave: 'record',
    termino: 'Récord',
    explicacion: 'Tu mejor marca en un ejercicio, por ejemplo el peso más alto que levantaste.',
  },
  {
    clave: '1rm',
    termino: '1RM estimado',
    explicacion:
      'El peso que podrías levantar una sola vez. La app lo calcula con tus series; no hace falta probarlo.',
  },
  // Spec 121 (RF-7): tipos de serie, esfuerzo, peso corporal y superseries.
  {
    clave: 'calentamiento',
    termino: 'Calentamiento',
    explicacion: 'Series suaves para preparar el cuerpo antes de las de verdad. No cuentan para tus récords ni tu volumen.',
  },
  {
    clave: 'dropset',
    termino: 'Dropset',
    explicacion: 'Terminas una serie, bajas el peso y sigues enseguida, sin descansar.',
  },
  {
    clave: 'fallo',
    termino: 'Al fallo',
    explicacion: 'Una serie en la que haces repeticiones hasta que no puedes hacer ni una más con buena técnica.',
  },
  {
    clave: 'rpe',
    termino: 'RPE (esfuerzo)',
    explicacion:
      'Cuánto te costó la serie, del 6 al 10. Un 10 es que no podías hacer ni una más; un 8, que te quedaban unas 2.',
  },
  {
    clave: 'pc',
    // Spec 142: «PC» pasa a «Mi peso»; la clave sigue siendo 'pc'.
    termino: 'Mi peso (peso corporal)',
    explicacion:
      'Ejercicios con tu propio cuerpo, como flexiones. «Mi peso + 10 kg» es con 10 kg de más; «Mi peso − 20 kg», con una máquina que te quita 20 kg.',
  },
  {
    clave: 'superserie',
    termino: 'Superserie',
    explicacion: 'Dos o tres ejercicios seguidos sin descansar entre ellos. Descansas al terminar la ronda.',
  },
  {
    clave: 'kcal',
    termino: 'kcal',
    explicacion: 'Kilocalorías: la energía que te da la comida. Tu meta diaria dice cuántas te convienen.',
  },
  {
    clave: 'proteina',
    termino: 'Proteína',
    explicacion: 'Ayuda a formar y mantener los músculos. Está en carne, pescado, huevo, legumbres y lácteos.',
  },
  {
    clave: 'carbohidratos',
    termino: 'Carbohidratos',
    explicacion: 'La fuente de energía principal. Están en el pan, el arroz, la pasta, la fruta y las papas.',
  },
  {
    clave: 'grasa',
    termino: 'Grasa',
    explicacion: 'También da energía y es necesaria. Está en el aceite, los frutos secos, el aguacate y la carne.',
  },
  {
    clave: 'peso-promedio',
    termino: 'Peso promedio (tendencia)',
    explicacion:
      'Tu peso sube y baja cada día por el agua y la comida. El promedio suaviza esos saltos y muestra hacia dónde vas.',
  },
  {
    clave: 'mapa',
    termino: 'Colores del mapa',
    explicacion: `Cada cuadro es un día. Cuanto más claro, más completaste ese día. Niveles del 0 al 4: ${NIVELES}.`,
  },
  {
    clave: 'pestanas',
    termino: 'Número en las pestañas',
    explicacion: 'Cuántas cosas registraste hoy en esa sección. Por ejemplo, un 2 en Nutrición son 2 comidas.',
  },
]);
