/**
 * Spec 159 (CA-4): «2 huevos», «huevos x2», «½ taza arroz», «200 g pollo» separan cantidad y nombre en
 * «Buscar plato». Lógica pura; la porción se aplica después con `escalarPlato` (solo ½, 1, 1½ o 2).
 */
import { FACTORES_PORCION, normalizarBusqueda } from './buscarPlatos';

const FRACCIONES = Object.freeze({ '½': 0.5, '¼': 0.25, '¾': 0.75 });
// Medidas caseras que no forman parte del nombre del plato («½ taza arroz» busca «arroz»).
const MEDIDAS = /^(?:tazas?|platos?|piezas?|porcion(?:es)?|porción|raciones?|racion|ración|rebanadas?|unidades?|de)$/i;

/** «2», «1,5», «1.5», «½», «1½» → número; NaN si no es una cantidad. */
function leerCantidad(texto) {
  const t = String(texto ?? '').trim();
  const m = t.match(/^(\d+(?:[.,]\d+)?)?([½¼¾])?$/);
  if (!m || (!m[1] && !m[2])) return NaN;
  const entero = m[1] ? Number(m[1].replace(',', '.')) : 0;
  return entero + (m[2] ? FRACCIONES[m[2]] : 0);
}

const quitarMedidas = (palabras) => {
  const resto = [...palabras];
  while (resto.length > 1 && MEDIDAS.test(resto[0])) resto.shift();
  return resto;
};

/**
 * @param {string} texto
 * @returns {{ nombre: string, cantidad: number|null, gramos: number|null }}
 *   `nombre` es lo que se busca; `cantidad` (piezas o porciones) o `gramos` si se escribieron. Sin cantidad, el
 *   texto tal cual y ambos en null.
 */
export function separarCantidadYPlato(texto) {
  const original = String(texto ?? '').replace(/\s+/g, ' ').trim();
  const sinCantidad = { nombre: original, cantidad: null, gramos: null };
  if (!original) return sinCantidad;
  const palabras = original.split(' ');

  // «200 g pollo», «200g pollo», «200 gr de pollo»
  const gramosPegados = palabras[0].match(/^(\d+(?:[.,]\d+)?)(?:g|gr|grs|gramos?)$/i);
  const gramosSueltos =
    palabras.length > 2 && /^(?:g|gr|grs|gramos?)$/i.test(palabras[1]) ? leerCantidad(palabras[0]) : NaN;
  if (gramosPegados || Number.isFinite(gramosSueltos)) {
    const gramos = gramosPegados ? Number(gramosPegados[1].replace(',', '.')) : gramosSueltos;
    const resto = quitarMedidas(palabras.slice(gramosPegados ? 1 : 2));
    if (gramos > 0 && resto.length > 0) return { nombre: resto.join(' '), cantidad: null, gramos };
    return sinCantidad;
  }

  // «2 huevos», «x2 huevos», «½ taza arroz»
  const delante = leerCantidad(palabras[0].replace(/^x/i, ''));
  if (Number.isFinite(delante) && palabras.length > 1) {
    const resto = quitarMedidas(palabras.slice(1));
    return delante > 0 ? { nombre: resto.join(' '), cantidad: delante, gramos: null } : sinCantidad;
  }

  // «huevos x2», «huevos 2»
  const ultima = palabras[palabras.length - 1];
  const detras = /^x/i.test(ultima) ? leerCantidad(ultima.slice(1)) : NaN;
  if (Number.isFinite(detras) && palabras.length > 1 && detras > 0) {
    return { nombre: palabras.slice(0, -1).join(' '), cantidad: detras, gramos: null };
  }
  return sinCantidad;
}

/** Gramos de la porción de un plato («1 plato mediano, unos 350 g» → 350); null si no los dice. */
export function gramosDePorcion(porcion) {
  const m = String(porcion ?? '').match(/(\d+(?:[.,]\d+)?)\s*(?:g|gr|gramos)\b/i);
  const n = m ? Number(m[1].replace(',', '.')) : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Raíz de una palabra para compararla: minúsculas, sin tildes y sin «s» final («Huevos» → «huevo»). */
const raiz = (palabra) => normalizarBusqueda(palabra).replace(/s$/, '');

/**
 * Piezas que ya trae la porción del plato («2 huevos» → 2) cuando cuenta lo mismo que escribió la persona: la palabra
 * tras el número coincide con la primera del nombre separado («huevos») o es una medida casera («2 porciones»).
 * Si no, 1 (la cantidad escrita es el número de porciones).
 */
export function piezasDePorcion(porcion, nombre) {
  const m = String(porcion ?? '').match(/^\s*(\d+(?:[.,]\d+)?|½)\s+(\S+)/);
  if (!m) return 1;
  const piezas = m[1] === '½' ? 0.5 : Number(m[1].replace(',', '.'));
  if (!(piezas > 0)) return 1;
  const primera = String(nombre ?? '').trim().split(/\s+/)[0];
  const mismaPalabra = primera && raiz(m[2]) === raiz(primera);
  return mismaPalabra || (MEDIDAS.test(m[2]) && !/^de$/i.test(m[2])) ? piezas : 1;
}

/**
 * Factor de porción para `escalarPlato` a partir de lo separado. Cantidad: entre las piezas que ya trae la porción
 * (`piezasDePorcion`). Gramos: 200 / gramos de la porción. Ambos al ½ más cercano y solo si caen en ½, 1, 1½ o 2;
 * si no (o sin cantidad), 1, como hoy.
 */
export function factorParaPlato(separado, plato) {
  if (!separado) return 1;
  let factor = null;
  if (separado.cantidad !== null) {
    const piezas = piezasDePorcion(plato?.porcion, separado.nombre);
    factor = Math.round((separado.cantidad / piezas) * 2) / 2;
  } else if (separado.gramos !== null) {
    const porcion = gramosDePorcion(plato?.porcion);
    if (porcion) factor = Math.round((separado.gramos / porcion) * 2) / 2;
  }
  return FACTORES_PORCION.includes(factor) ? factor : 1;
}
