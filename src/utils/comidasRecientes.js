/**
 * Platos recientes para añadir con un toque (Spec 041, RF-5). Lógica pura con fechas locales YYYY-MM-DD.
 */
import { esFechaValida, obtenerFechaLocal, parsearFechaLocal } from './dateUtilsLocal';
import { normalizarNombre } from './progresoEjercicio';
import { TIPOS_COMIDA } from './momentoComida';

const macro = (item, clave) => {
  const v = Number(item?.[clave] ?? item?.macros?.[clave] ?? 0);
  return Number.isFinite(v) && v > 0 ? Math.round(v) : 0;
};

/** Primer día incluido: `hoy` menos `dias` días, como cadena local. */
const inicioVentana = (hoy, dias) => {
  const { anio, monthIndex, dia } = parsearFechaLocal(hoy);
  return obtenerFechaLocal(new Date(anio, monthIndex, dia - dias));
};

/**
 * Hasta `max` platos distintos (por nombre normalizado) de los últimos `dias` días, sin contar `hoy`,
 * del más reciente al más antiguo. Ignora nombres vacíos y calorías no válidas.
 * Spec 140: con `macrosExactas`, los macros van con 1 decimal (como se guardan) en vez de redondeados a entero.
 * Spec 203: `tipo` (momento del día) solo si es uno válido.
 * Spec 276: con `contarVeces`, cada plato lleva `veces` (cuántas comidas con ese nombre hay en la ventana).
 * @returns {Array<{ nombre, calorias, proteinas, carbohidratos, grasas, fecha, tipo?, veces? }>}
 */
export function comidasRecientes(comidas, hoy, { dias = 30, max = 8, macrosExactas = false, contarVeces = false } = {}) {
  if (!Array.isArray(comidas) || !esFechaValida(hoy)) return [];
  const desde = inicioVentana(hoy, dias);
  const candidatas = comidas
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => {
      const f = item?.fecha;
      const kcal = Number(item?.calorias);
      const nombre = String(item?.nombre || item?.descripcion || '').trim();
      return esFechaValida(f) && f < hoy && f >= desde && nombre && Number.isFinite(kcal) && kcal > 0;
    })
    // Más reciente primero; en el mismo día, el registrado después (creadoEn o posición) primero.
    .sort((a, b) => {
      if (a.item.fecha !== b.item.fecha) return a.item.fecha < b.item.fecha ? 1 : -1;
      const ta = Number(a.item.creadoEn) || 0;
      const tb = Number(b.item.creadoEn) || 0;
      return tb - ta || b.idx - a.idx;
    });

  const veces = new Map();
  if (contarVeces) {
    for (const { item } of candidatas) {
      const clave = normalizarNombre(String(item.nombre || item.descripcion).trim());
      veces.set(clave, (veces.get(clave) ?? 0) + 1);
    }
  }
  const vistos = new Set();
  const resultado = [];
  for (const { item } of candidatas) {
    const nombre = String(item.nombre || item.descripcion).trim();
    const clave = normalizarNombre(nombre);
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    const leerMacro = macrosExactas ? macroExacta : macro;
    resultado.push({
      nombre,
      calorias: Math.round(Number(item.calorias)),
      proteinas: leerMacro(item, 'proteinas'),
      carbohidratos: leerMacro(item, 'carbohidratos'),
      grasas: leerMacro(item, 'grasas'),
      fecha: item.fecha,
      ...(TIPOS_COMIDA.includes(item.tipo) ? { tipo: item.tipo } : {}),
      ...(contarVeces ? { veces: veces.get(clave) } : {}),
    });
    if (resultado.length >= max) break;
  }
  return resultado;
}

/** Macro con un decimal (como se guarda), para copiar sin perder precisión. */
const macroExacta = (item, clave) => {
  const v = Number(item?.[clave] ?? item?.macros?.[clave] ?? 0);
  return Number.isFinite(v) && v > 0 ? Math.round(v * 10) / 10 : 0;
};

/** Día anterior a `fecha` (aritmética local). '' si la fecha no es válida. */
export function diaAnterior(fecha) {
  if (!esFechaValida(fecha)) return '';
  const { anio, monthIndex, dia } = parsearFechaLocal(fecha);
  return obtenerFechaLocal(new Date(anio, monthIndex, dia - 1));
}

/**
 * Spec 052, RF-1: comidas del día anterior a `fecha`, en el orden en que se registraron
 * (la primera, la más antigua). La lista guardada va de más nueva a más antigua, así que se invierte.
 * No deduplica. Ignora nombres vacíos y calorías no válidas.
 * @returns {Array<{ nombre, tipo, calorias, proteinas, carbohidratos, grasas }>}
 */
export function comidasDelDiaAnterior(comidas, fecha) {
  const anterior = diaAnterior(fecha);
  if (!Array.isArray(comidas) || !anterior) return [];
  return comidas
    .filter((item) => {
      const kcal = Number(item?.calorias);
      const nombre = String(item?.nombre || item?.descripcion || '').trim();
      return item?.fecha === anterior && nombre && Number.isFinite(kcal) && kcal > 0;
    })
    .reverse()
    .map((item) => ({
      nombre: String(item.nombre || item.descripcion).trim(),
      tipo: String(item.tipo || 'Comida').trim() || 'Comida',
      calorias: Math.round(Number(item.calorias)),
      proteinas: macroExacta(item, 'proteinas'),
      carbohidratos: macroExacta(item, 'carbohidratos'),
      grasas: macroExacta(item, 'grasas'),
    }));
}
