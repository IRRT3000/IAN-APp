/**
 * Rutinas propias (Spec 101). `@fitness_tracker_rutinas_v1` guarda un arreglo de 20 rutinas como mucho,
 * de la más nueva a la más antigua. Viaja en el respaldo con validador estricto y saneado.
 * Las escrituras van en una cola (como `encolarClave` de storage, Spec 094) y nunca se tragan el
 * error de escritura (INC-014). Si la lectura falla, no se escribe (se borrarían las demás).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  MAX_RUTINAS,
  MENSAJES_RUTINA,
  copiarEjercicioRutina,
  esRutinaValida,
  sanearListaRutinas,
  validarNombreRutina,
} from '../utils/rutinas';

export const STORAGE_KEY_RUTINAS = '@fitness_tracker_rutinas_v1';

const clonar = (r) => ({ ...r, ejercicios: r.ejercicios.map((e) => ({ ...e })) });
const clonarLista = (lista) => lista.map(clonar);

/** Mismo patrón de ids que storage.js. */
const nuevoId = () => `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

/** Lee y sanea; un fallo de lectura se propaga, un JSON roto da []. */
const leer = async () => {
  const crudo = await AsyncStorage.getItem(STORAGE_KEY_RUTINAS);
  if (!crudo) return [];
  let datos;
  try {
    datos = JSON.parse(crudo);
  } catch {
    return [];
  }
  return sanearListaRutinas(datos);
};

const escribir = async (lista) => {
  await AsyncStorage.setItem(STORAGE_KEY_RUTINAS, JSON.stringify(lista));
  return clonarLista(lista);
};

const insertarEnIndice = (lista, item, indice) => {
  const n = Number.isInteger(indice) && indice >= 0 ? indice : lista.length;
  const posicion = Math.min(n, lista.length);
  return [...lista.slice(0, posicion), clonar(item), ...lista.slice(posicion)];
};

let cola = Promise.resolve();
const encolar = (tarea) => {
  const siguiente = cola.then(tarea, tarea);
  cola = siguiente.catch(() => {});
  return siguiente;
};

const ejerciciosLimpios = (lista) => (Array.isArray(lista) ? lista.map(copiarEjercicioRutina) : []);

/** Rutinas válidas guardadas; `[]` si falla la lectura. */
export const cargarRutinas = async () => {
  try {
    return clonarLista(await leer());
  } catch {
    return [];
  }
};

/**
 * Guarda una rutina nueva al principio. Lanza si ya hay 20, si el nombre o los ejercicios no son
 * válidos o si falla la escritura.
 * @param {{ nombre: string, ejercicios: Array<Object> }} datos
 * @returns {Promise<Array<Object>>} la lista nueva
 */
export const guardarRutina = ({ nombre, ejercicios } = {}) =>
  encolar(async () => {
    const actuales = await leer();
    if (actuales.length >= MAX_RUTINAS) throw new Error(MENSAJES_RUTINA.maximoRutinas);
    const v = validarNombreRutina(nombre, actuales);
    if (!v.valido) throw new Error(v.error);
    const lista = ejerciciosLimpios(ejercicios);
    if (lista.length === 0) throw new Error(MENSAJES_RUTINA.sinEjercicios);
    const ahora = Date.now();
    const nueva = { id: nuevoId(), nombre: v.nombre, ejercicios: lista, creadoEn: ahora, actualizadoEn: ahora };
    if (!esRutinaValida(nueva)) throw new Error(MENSAJES_RUTINA.noValida);
    return escribir([nueva, ...actuales]);
  });

/**
 * Cambia el nombre y los ejercicios de una rutina; conserva `id`, `creadoEn` y su posición.
 * Lanza si no existe, si no es válida o si falla la escritura.
 */
export const actualizarRutina = (id, cambios = {}) =>
  encolar(async () => {
    const actuales = await leer();
    const indice = actuales.findIndex((r) => r.id === String(id));
    if (indice < 0) throw new Error(MENSAJES_RUTINA.noExiste);
    const actual = actuales[indice];
    const v = validarNombreRutina(cambios.nombre ?? actual.nombre, actuales, actual.id);
    if (!v.valido) throw new Error(v.error);
    const ejercicios = cambios.ejercicios === undefined ? ejerciciosLimpios(actual.ejercicios) : ejerciciosLimpios(cambios.ejercicios);
    if (ejercicios.length === 0) throw new Error(MENSAJES_RUTINA.sinEjercicios);
    const actualizada = {
      ...actual,
      nombre: v.nombre,
      ejercicios,
      id: actual.id,
      creadoEn: actual.creadoEn,
      actualizadoEn: Date.now(),
    };
    if (!esRutinaValida(actualizada)) throw new Error(MENSAJES_RUTINA.noValida);
    return escribir(actuales.map((r, i) => (i === indice ? actualizada : r)));
  });

/**
 * Borra una rutina. `alBorrar` recibe `{ item, indice }` tras escribir, para «Deshacer» (Spec 094).
 */
export const eliminarRutina = (id, opciones = {}) =>
  encolar(async () => {
    const actuales = await leer();
    const indice = actuales.findIndex((r) => r.id === String(id));
    const nueva = actuales.filter((r) => r.id !== String(id));
    const resultado = await escribir(nueva);
    if (indice >= 0 && typeof opciones.alBorrar === 'function') {
      opciones.alBorrar({ item: clonar(actuales[indice]), indice });
    }
    return resultado;
  });

/** Vuelve a poner una rutina borrada en su índice, sin duplicarla. Lanza si ya hay 20. */
export const restaurarRutina = (item, indice) =>
  encolar(async () => {
    const actuales = await leer();
    if (actuales.some((r) => r.id === item?.id)) return clonarLista(actuales);
    if (actuales.length >= MAX_RUTINAS) throw new Error(MENSAJES_RUTINA.restaurarLleno);
    if (!esRutinaValida(item)) throw new Error(MENSAJES_RUTINA.noValida);
    return escribir(insertarEnIndice(actuales, item, indice));
  });
