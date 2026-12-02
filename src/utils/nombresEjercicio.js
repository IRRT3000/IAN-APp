/**
 * Nombre canónico de un ejercicio (Spec 112, B1). Módulo hoja: solo importa el catálogo (nunca
 * `progresoEjercicio`, que lo importa a él), para no crear un ciclo.
 *
 * Los registros guardan el nombre del ejercicio, no su id, y el historial agrupa por nombre. Cuando un
 * ejercicio del catálogo cambia de nombre, su nombre viejo sigue en `nombresAnteriores` y aquí se traduce
 * al actual: así un registro viejo y uno nuevo cuentan como el mismo ejercicio. Nada guardado se reescribe.
 */
import { CATALOGO_EJERCICIOS_BASE } from '../constants/catalogoEjercicios';

/** Sin acentos, sin mayúsculas y sin espacios dobles (la misma regla que `normalizarNombre`). */
export function normalizarTextoEjercicio(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Nombre viejo normalizado → nombre actual del catálogo. Sale de `nombresAnteriores`; los `sinonimos`
 * sueltos («Pec Deck») no entran, porque un ejercicio propio con ese nombre no es del catálogo.
 */
export const MAPA_NOMBRES_ANTERIORES = new Map(
  CATALOGO_EJERCICIOS_BASE.flatMap((ejercicio) =>
    (Array.isArray(ejercicio.nombresAnteriores) ? ejercicio.nombresAnteriores : []).map((viejo) => [
      normalizarTextoEjercicio(viejo),
      ejercicio.nombre,
    ])
  )
);

/** «Flexiones de pecho (Push-ups)» → «Flexiones de pecho». Cualquier otro nombre se devuelve igual. */
export function nombreCanonicoEjercicio(nombre) {
  const actual = MAPA_NOMBRES_ANTERIORES.get(normalizarTextoEjercicio(nombre));
  return actual ?? nombre;
}

/** Claves normalizadas viejas que hoy son este ejercicio (para leer notas guardadas con el nombre viejo). */
export function clavesAnterioresEjercicio(nombre) {
  const clave = normalizarTextoEjercicio(nombreCanonicoEjercicio(nombre));
  if (!clave) return [];
  return [...MAPA_NOMBRES_ANTERIORES.entries()]
    .filter(([, actual]) => normalizarTextoEjercicio(actual) === clave)
    .map(([viejo]) => viejo);
}

/**
 * Nota de un ejercicio en el mapa guardado (Spec 062): primero la clave actual y, si no existe, la que
 * se guardó con un nombre viejo. Si existen las dos, gana la actual. Devuelve la entrada o null.
 */
export function notaDeEjercicio(notas, nombre) {
  if (!notas || typeof notas !== 'object') return null;
  const clave = normalizarTextoEjercicio(nombreCanonicoEjercicio(nombre));
  if (!clave) return null;
  const claves = [clave, ...clavesAnterioresEjercicio(nombre)];
  const encontrada = claves.find((k) => Object.hasOwn(notas, k));
  return encontrada ? notas[encontrada] : null;
}

/**
 * Filtro del catálogo (Spec 112, I6): sin acentos ni mayúsculas, en el nombre, el implemento, los
 * `sinonimos` y los `nombresAnteriores`. Un ejercicio propio no tiene sinónimos.
 */
export function coincideBusquedaEjercicio(item, busqueda) {
  const texto = normalizarTextoEjercicio(busqueda);
  if (!texto) return true;
  // Spec 191 (CA-1): «press banca» encuentra «Press de banca»: sin «de/del/con», todas las palabras en un mismo campo.
  const utiles = texto.split(' ').filter((p) => !['de', 'del', 'con'].includes(p));
  const palabras = utiles.length > 0 ? utiles : [texto];
  const campos = [
    item?.nombre,
    item?.implemento,
    ...(Array.isArray(item?.sinonimos) ? item.sinonimos : []),
    ...(Array.isArray(item?.nombresAnteriores) ? item.nombresAnteriores : []),
  ];
  return campos.some((campo) => {
    const normal = normalizarTextoEjercicio(campo);
    return palabras.every((p) => normal.includes(p));
  });
}
