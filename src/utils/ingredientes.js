/**
 * Ingredientes de una comida analizada y ajuste de gramos (Spec 084). Lógica pura.
 */
export const MAX_INGREDIENTES = 15;
export const GRAMOS_MIN = 1;
export const GRAMOS_MAX = 2000;
export const PASO_GRAMOS = 10;
export const LIMITE_NOMBRE_INGREDIENTE = 60;

const CAMPOS = ['calorias', 'proteinas', 'carbohidratos', 'grasas'];
const redondear1 = (n) => Math.round(n * 10) / 10;

/** Número desde número o texto con coma; NaN si no lo es. */
const aNumero = (v) => {
  if (typeof v === 'number') return v;
  if (typeof v === 'string' && v.trim() !== '') return Number(v.trim().replace(',', '.'));
  return NaN;
};

/** Spec 266 (CA-5): solo 'ml' (sin distinguir mayúsculas ni espacios) se conserva; lo demás es gramos. */
const unidadMl = (v) => String(v ?? '').trim().toLowerCase() === 'ml';

/**
 * Lista saneada: nombre de 1 a 60 caracteres, gramos 1–2000 y cifras ≥ 0; las entradas inválidas se descartan.
 * `base` son las cifras para `gramosBase`; `id` es el índice tras filtrar.
 */
export function sanearIngredientes(lista) {
  if (!Array.isArray(lista)) return [];
  const validos = [];
  lista.forEach((item) => {
    if (validos.length >= MAX_INGREDIENTES || !item || typeof item !== 'object') return;
    const nombre = Array.from(String(item.nombre ?? '').trim()).slice(0, LIMITE_NOMBRE_INGREDIENTE).join('');
    const gramos = aNumero(item.gramos);
    if (!nombre || !Number.isFinite(gramos) || gramos < GRAMOS_MIN || gramos > GRAMOS_MAX) return;
    const base = {};
    for (const campo of CAMPOS) {
      const v = aNumero(item[campo]);
      if (!Number.isFinite(v) || v < 0) return;
      base[campo] = v;
    }
    const g = Math.round(gramos);
    validos.push({ id: validos.length, nombre, gramos: g, gramosBase: g, base, ...(unidadMl(item.unidad) ? { unidad: 'ml' } : {}) });
  });
  return validos;
}

const acotar = (g) => Math.min(GRAMOS_MAX, Math.max(GRAMOS_MIN, Math.round(Number(g) || 0)));

/** Mismo ingrediente con otros gramos (acotados a 1–2000). */
export function escalarIngrediente(ing, gramos) {
  return { ...ing, gramos: acotar(gramos) };
}

/** Spec 266 (CA-6): abreviatura y nombre de la unidad del ingrediente. */
export function unidadDe(ing) {
  return ing?.unidad === 'ml' ? 'ml' : 'g';
}

export function nombreUnidad(ing) {
  return unidadDe(ing) === 'ml' ? 'mililitros' : 'gramos';
}

/** Cifras del ingrediente para sus gramos actuales. */
export function cifrasDe(ing) {
  const factor = ing.gramosBase > 0 ? ing.gramos / ing.gramosBase : 0;
  return Object.fromEntries(CAMPOS.map((c) => [c, (Number(ing.base?.[c]) || 0) * factor]));
}

/** Suma de la lista: calorías enteras y macros a 1 decimal. */
export function sumarIngredientes(lista) {
  const total = { calorias: 0, proteinas: 0, carbohidratos: 0, grasas: 0 };
  (Array.isArray(lista) ? lista : []).forEach((ing) => {
    const c = cifrasDe(ing);
    CAMPOS.forEach((campo) => {
      total[campo] += c[campo];
    });
  });
  return {
    calorias: Math.round(total.calorias),
    proteinas: redondear1(total.proteinas),
    carbohidratos: redondear1(total.carbohidratos),
    grasas: redondear1(total.grasas),
  };
}

/**
 * Totales tras cambiar la lista: total actual + (suma nueva − suma anterior), nunca negativo. Así se respetan los
 * totales que la lista no explica (aceite, salsas) y los que el usuario editó a mano.
 * @param {{calorias, proteinas, carbohidratos, grasas}} totalesActuales números o texto de los campos
 */
export function aplicarCambioIngredientes(totalesActuales, anterior, nueva) {
  const antes = sumarIngredientes(anterior);
  const despues = sumarIngredientes(nueva);
  const resultado = {};
  CAMPOS.forEach((campo) => {
    const actual = aNumero(totalesActuales?.[campo]);
    const base = Number.isFinite(actual) ? actual : 0;
    const valor = Math.max(0, base + (despues[campo] - antes[campo]));
    resultado[campo] = campo === 'calorias' ? Math.round(valor) : redondear1(valor);
  });
  return resultado;
}

/**
 * Spec 253 (CA-3, CA-5): lista guardada en una comida (`nombre`, `gramos`, `gramosBase`, `base`), máx. 15.
 * Devuelve copias limpias con `id` por índice; lo inválido se omite; si no es array, `[]`.
 */
export function ingredientesGuardados(lista) {
  if (!Array.isArray(lista)) return [];
  const validos = [];
  lista.forEach((item) => {
    if (validos.length >= MAX_INGREDIENTES || !item || typeof item !== 'object') return;
    const nombre = Array.from(String(item.nombre ?? '').trim()).slice(0, LIMITE_NOMBRE_INGREDIENTE).join('');
    const gramos = Number(item.gramos);
    const gramosBase = Number(item.gramosBase);
    const enRango = (g) => Number.isFinite(g) && g >= GRAMOS_MIN && g <= GRAMOS_MAX;
    if (!nombre || !enRango(gramos) || !enRango(gramosBase) || !item.base || typeof item.base !== 'object') return;
    const base = {};
    for (const campo of CAMPOS) {
      const v = Number(item.base[campo]);
      if (typeof item.base[campo] !== 'number' || !Number.isFinite(v) || v < 0) return;
      base[campo] = v;
    }
    validos.push({ id: validos.length, nombre, gramos, gramosBase, base, ...(unidadMl(item.unidad) ? { unidad: 'ml' } : {}) });
  });
  return validos;
}
