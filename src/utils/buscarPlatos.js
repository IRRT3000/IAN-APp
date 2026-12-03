/**
 * Búsqueda de platos (Spec 122, RF-1). Lógica pura.
 * - Ignora mayúsculas y acentos; cada palabra debe aparecer en el nombre o en algún sinónimo.
 * - Orden: primero Mis comidas, después los que empiezan igual que el texto y por último el alfabético.
 * - Spec 140: con texto, entre Mis comidas y la lista común van hasta 5 platos «De tu historial».
 * - Como mucho `max` resultados (20).
 */
import { IDS_DESTACADOS, PLATOS_COMUNES } from '../data/platosComunes';

export const MAX_RESULTADOS = 20;
export const FACTORES_PORCION = Object.freeze([0.5, 1, 1.5, 2]);
export const DETALLES_APROXIMADO = 'Valor aproximado (lista de IXN)';

/** Sin acentos, en minúsculas y con los espacios colapsados (M11: propia, sin el catálogo de ejercicios). */
export const normalizarBusqueda = (texto) =>
  String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

const aResultado = (plato, origen) => ({
  id: String(plato.id),
  nombre: plato.nombre,
  porcion: plato.porcion ?? '',
  kcal: plato.kcal,
  proteinas: plato.proteinas,
  carbohidratos: plato.carbohidratos,
  grasas: plato.grasas,
  origen,
});

/** Plurales: una palabra de más de 3 letras sin coincidencia se reintenta sin «es» o sin «s» final. */
const variantesPalabra = (palabra) => {
  if (palabra.length <= 3) return [palabra];
  const singulares = [palabra.replace(/es$/, ''), palabra.replace(/s$/, '')].filter((v) => v !== palabra && v.length >= 3);
  return [palabra, ...singulares];
};

const coincide = (plato, palabras) => {
  const campos = [plato.nombre, ...(Array.isArray(plato.sinonimos) ? plato.sinonimos : [])].map(normalizarBusqueda);
  return palabras.every((palabra) =>
    variantesPalabra(palabra).some((v) => campos.some((campo) => campo.includes(v)))
  );
};

const ordenar = (lista, consulta) => {
  const conClave = lista.map((plato) => ({ plato, nombre: normalizarBusqueda(plato.nombre) }));
  conClave.sort((a, b) => {
    const empiezaA = consulta && a.nombre.startsWith(consulta) ? 0 : 1;
    const empiezaB = consulta && b.nombre.startsWith(consulta) ? 0 : 1;
    if (empiezaA !== empiezaB) return empiezaA - empiezaB;
    return a.nombre.localeCompare(b.nombre, 'es');
  });
  return conClave.map((x) => x.plato);
};

/** Los 8 platos frecuentes que salen sin texto. */
export const platosDestacados = () =>
  IDS_DESTACADOS.map((id) => PLATOS_COMUNES.find((p) => p.id === id))
    .filter(Boolean)
    .map((p) => aResultado(p, 'comun'));

/** Spec 140: como mucho estos platos del historial en una búsqueda. */
export const MAX_HISTORIAL = 5;

/**
 * Spec 140: platos del historial que coinciden, sin los que ya están en Mis comidas. Conserva la recencia
 * (ya vienen de la más reciente a la más antigua) y solo sube, de forma estable, los que empiezan por el texto.
 */
const buscarEnHistorial = (historial, mias, palabras, consulta) => {
  const nombresMias = new Set(mias.map((m) => normalizarBusqueda(m?.nombre)));
  const encontrados = historial.filter(
    (h) => h && normalizarBusqueda(h.nombre) && !nombresMias.has(normalizarBusqueda(h.nombre)) && coincide(h, palabras)
  );
  const empiezan = encontrados.filter((h) => normalizarBusqueda(h.nombre).startsWith(consulta));
  const resto = encontrados.filter((h) => !normalizarBusqueda(h.nombre).startsWith(consulta));
  return [...empiezan, ...resto].slice(0, MAX_HISTORIAL).map((h) =>
    aResultado(
      {
        id: `hist-${normalizarBusqueda(h.nombre)}`,
        nombre: h.nombre,
        porcion: '',
        kcal: h.calorias,
        proteinas: h.proteinas,
        carbohidratos: h.carbohidratos,
        grasas: h.grasas,
      },
      'historial'
    )
  );
};

/** Spec 276: como mucho estos platos de «Lo que más comes» sin texto. */
export const MAX_FRECUENTES = 3;

/**
 * Spec 276 (CA-6): platos del historial anotados 2 veces o más, sin los de Mis comidas, de más a menos veces
 * (empate, el orden de llegada).
 */
const frecuentesDelHistorial = (historial, mias) => {
  const nombresMias = new Set(mias.map((m) => normalizarBusqueda(m?.nombre)));
  return historial
    .filter((h) => h && Number(h.veces) >= 2 && normalizarBusqueda(h.nombre) && !nombresMias.has(normalizarBusqueda(h.nombre)))
    .map((h, i) => ({ h, i }))
    .sort((a, b) => b.h.veces - a.h.veces || a.i - b.i)
    .slice(0, MAX_FRECUENTES)
    .map(({ h }) =>
      aResultado(
        {
          id: `frec-${normalizarBusqueda(h.nombre)}`,
          nombre: h.nombre,
          porcion: '',
          kcal: h.calorias,
          proteinas: h.proteinas,
          carbohidratos: h.carbohidratos,
          grasas: h.grasas,
        },
        'frecuente'
      )
    );
};

/**
 * @param {string} texto
 * @param {{ misComidas?: Array<object>, historial?: Array<object>, max?: number, platos?: Array<object> }} [opciones]
 *   `historial` (Spec 140): `{ nombre, calorias, proteinas, carbohidratos, grasas }` de la más reciente a la más
 *   antigua. Con texto, «De tu historial»; sin texto (Spec 276), los que traen `veces >= 2` salen como «frecuente».
 * @returns {Array<{ id, nombre, porcion, kcal, proteinas, carbohidratos, grasas, origen: 'mias'|'historial'|'frecuente'|'comun' }>}
 */
export function buscarPlatos(
  texto,
  { misComidas = [], historial = [], max = MAX_RESULTADOS, platos = PLATOS_COMUNES } = {}
) {
  const consulta = normalizarBusqueda(texto);
  const mias = Array.isArray(misComidas) ? misComidas : [];
  const tope = Math.max(0, Number.isInteger(max) ? max : MAX_RESULTADOS);
  if (!consulta) {
    // Sin texto, Mis comidas en su orden guardado (la más nueva primero), lo que más comes (Spec 276) y después
    // los destacados, que siempre caben: Mis comidas se recorta para dejarles sitio.
    const destacados = platosDestacados();
    const frecuentes = frecuentesDelHistorial(Array.isArray(historial) ? historial : [], mias);
    const hueco = Math.max(0, tope - destacados.length - frecuentes.length);
    return [...mias.slice(0, hueco).map((m) => aResultado(m, 'mias')), ...frecuentes, ...destacados].slice(0, tope);
  }
  const palabras = consulta.split(' ');
  const miasEncontradas = ordenar(mias.filter((m) => coincide(m, palabras)), consulta).map((m) => aResultado(m, 'mias'));
  const delHistorial = buscarEnHistorial(Array.isArray(historial) ? historial : [], mias, palabras, consulta);
  const comunes = ordenar(platos.filter((p) => coincide(p, palabras)), consulta).map((p) => aResultado(p, 'comun'));
  return [...miasEncontradas, ...delHistorial, ...comunes].slice(0, tope);
}

const redondear1 = (n) => Math.round((Number(n) || 0) * 10) / 10;

/**
 * Multiplica un plato por la porción (½, 1, 1½ o 2; otro valor cuenta como 1). Kcal a entero y macros a
 * 1 decimal, como `normalizarComidaNueva` (M7).
 */
export function escalarPlato(plato, factor = 1) {
  const f = FACTORES_PORCION.includes(factor) ? factor : 1;
  return {
    nombre: String(plato?.nombre ?? '').trim(),
    calorias: Math.round((Number(plato?.kcal) || 0) * f),
    proteinas: redondear1(plato?.proteinas * f),
    carbohidratos: redondear1(plato?.carbohidratos * f),
    grasas: redondear1(plato?.grasas * f),
  };
}

/** «½», «1», «1½» o «2». */
export const textoFactor = (factor) => ({ 0.5: '½', 1: '1', 1.5: '1½', 2: '2' })[factor] ?? '1';
