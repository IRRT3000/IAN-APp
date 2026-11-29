/**
 * Guardado de una respuesta de IA por día (Spec 117: «Resumen con IA» y «Plan de repaso»).
 * - Una clave por día con prefijo (`<prefijo><YYYY-MM-DD>`); al guardar se podan los más antiguos (tope).
 * - Las escrituras van en una cola por clave (M3) y solo si la generación de datos no cambió (Spec 103).
 * - Una sola llamada en curso por día: un segundo toque reutiliza la misma promesa.
 * - Lo leído se valida con `esValida(entrada, clave)`: una entrada dañada se lee como ausente.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { esFechaValida } from '../utils/dateUtilsLocal';
import { esGeneracionActual, obtenerGeneracionDatos } from '../utils/generacionDatos';

/**
 * @param {{ prefijo: string, maximo: number, esValida: (entrada: Object, clave: string) => boolean }} opciones
 */
export function crearGuardadoPorDia({ prefijo, maximo, esValida }) {
  const enCurso = new Map();
  const colas = new Map();
  const clave = (fecha) => `${prefijo}${fecha}`;

  const encolar = (c, tarea) => {
    const anterior = colas.get(c) || Promise.resolve();
    const siguiente = anterior.then(tarea, tarea);
    colas.set(c, siguiente.catch(() => {}));
    return siguiente;
  };

  /** Lo guardado de `fecha`, o `null` (ausente, dañado o ilegible). Nunca lanza. */
  const leer = async (fecha) => {
    if (!esFechaValida(fecha)) return null;
    try {
      const crudo = await AsyncStorage.getItem(clave(fecha));
      if (!crudo) return null;
      const entrada = JSON.parse(crudo);
      return esValida(entrada, clave(fecha)) ? entrada : null;
    } catch {
      return null;
    }
  };

  const podar = async (recienGuardada) => {
    try {
      const otras = (await AsyncStorage.getAllKeys())
        .filter((k) => typeof k === 'string' && k.startsWith(prefijo) && k !== recienGuardada)
        .sort();
      const sobran = otras.length + 1 - maximo;
      if (sobran > 0) await AsyncStorage.multiRemove(otras.slice(0, sobran));
    } catch {
      // Si no se puede podar, se intenta en el siguiente guardado.
    }
  };

  /** Guarda en la cola de la clave; no escribe si la generación cambió. Devuelve si se guardó. */
  const guardar = (fecha, entrada, generacion = obtenerGeneracionDatos()) => {
    const c = clave(fecha);
    return encolar(c, async () => {
      if (!esGeneracionActual(generacion)) return false;
      await AsyncStorage.setItem(c, JSON.stringify(entrada));
      await podar(c);
      return true;
    });
  };

  /**
   * Pide la respuesta con `pedir()` (que devuelve la entrada ya armada) y la guarda. Lanza el error de Gemini.
   * Devuelve `null` si los datos se borraron durante la llamada.
   */
  const pedirYGuardar = (fecha, pedir) => {
    const existente = enCurso.get(fecha);
    if (existente) return existente;
    const generacion = obtenerGeneracionDatos();
    const promesa = (async () => {
      const entrada = await pedir();
      if (!esGeneracionActual(generacion)) return null;
      if (!esValida(entrada, clave(fecha))) throw new Error('Gemini devolvió una respuesta incompleta. Inténtalo de nuevo.');
      const guardado = await guardar(fecha, entrada, generacion);
      return guardado && esGeneracionActual(generacion) ? entrada : null;
    })().finally(() => {
      if (enCurso.get(fecha) === promesa) enCurso.delete(fecha);
    });
    enCurso.set(fecha, promesa);
    return promesa;
  };

  const olvidarEnCurso = () => {
    enCurso.clear();
  };

  const reiniciarParaTests = () => {
    enCurso.clear();
    colas.clear();
  };

  return { clave, leer, guardar, pedirYGuardar, olvidarEnCurso, reiniciarParaTests };
}
