/**
 * Platos recientes para añadir con un toque (Spec 041, RF-5). Lógica pura con fechas locales YYYY-MM-DD.
 */
import { esFechaValida, obtenerFechaLocal, parsearFechaLocal } from './dateUtilsLocal';
import { normalizarNombre } from './progresoEjercicio';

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
 * @returns {Array<{ nombre, calorias, proteinas, carbohidratos, grasas, fecha }>}
 */
export function comidasRecientes(comidas, hoy, { dias = 30, max = 8 } = {}) {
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

  const vistos = new Set();
  const resultado = [];
  for (const { item } of candidatas) {
    const nombre = String(item.nombre || item.descripcion).trim();
    const clave = normalizarNombre(nombre);
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    resultado.push({
      nombre,
      calorias: Math.round(Number(item.calorias)),
      proteinas: macro(item, 'proteinas'),
      carbohidratos: macro(item, 'carbohidratos'),
      grasas: macro(item, 'grasas'),
      fecha: item.fecha,
    });
    if (resultado.length >= max) break;
  }
  return resultado;
}
