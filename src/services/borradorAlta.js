/**
 * Spec 181: borrador del alta nueva (pasos Nombre a Objetivo) para no perder lo escrito al cerrar la app.
 * Va con el prefijo de la app («Borrar todos los datos» lo quita) y no viaja en el respaldo.
 * Las operaciones van en cadena: un guardado en vuelo nunca reaparece tras un borrado. Nunca lanzan.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { OBJETIVOS_PERFIL_VALIDOS, PREFERENCIAS_PROTEINA_VALIDAS, SEXOS_PERFIL_VALIDOS } from './storage';

export const CLAVE_BORRADOR_ALTA = '@fitness_tracker_borrador_alta_v1';

const NUMEROS = ['anioNac', 'mesNac', 'diaNac', 'estaturaCm', 'pesoInicialKg', 'pesoObjetivoKg', 'anioInicio', 'mesInicio', 'diaInicio', 'diasEntrenoSemana'];
const LARGO_MAX_NOMBRE = 40;

const numeroONull = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** Objeto saneado (lista cerrada de campos) o `null` si no sirve. */
export function limpiarBorradorAlta(crudo) {
  if (!crudo || typeof crudo !== 'object' || Array.isArray(crudo)) return null;
  if (!Number.isInteger(crudo.escena) || crudo.escena < 1 || crudo.escena > 6) return null;
  const limpio = {
    escena: crudo.escena,
    nombre: typeof crudo.nombre === 'string' ? crudo.nombre.slice(0, LARGO_MAX_NOMBRE) : '',
    sexo: SEXOS_PERFIL_VALIDOS.includes(crudo.sexo) ? crudo.sexo : null,
    objetivo: OBJETIVOS_PERFIL_VALIDOS.includes(crudo.objetivo) ? crudo.objetivo : null,
    sinEntreno: crudo.sinEntreno === true,
    diasElegidos: crudo.diasElegidos === true,
    preferenciaProteina: PREFERENCIAS_PROTEINA_VALIDAS.includes(crudo.preferenciaProteina) ? crudo.preferenciaProteina : 'auto',
  };
  NUMEROS.forEach((clave) => {
    limpio[clave] = numeroONull(crudo[clave]);
  });
  return limpio;
}

let cadena = Promise.resolve();
const enCadena = (tarea) => {
  const siguiente = cadena.then(tarea, tarea);
  cadena = siguiente.catch(() => {});
  return siguiente;
};

export const cargarBorradorAlta = () =>
  enCadena(async () => {
    try {
      const crudo = await AsyncStorage.getItem(CLAVE_BORRADOR_ALTA);
      return crudo === null ? null : limpiarBorradorAlta(JSON.parse(crudo));
    } catch {
      return null;
    }
  });

export const guardarBorradorAlta = (datos) =>
  enCadena(async () => {
    const limpio = limpiarBorradorAlta(datos);
    if (!limpio) return;
    try {
      await AsyncStorage.setItem(CLAVE_BORRADOR_ALTA, JSON.stringify(limpio));
    } catch {
      // Sin borrador no se rompe nada: el alta sigue como siempre.
    }
  });

export const borrarBorradorAlta = () =>
  enCadena(async () => {
    try {
      await AsyncStorage.removeItem(CLAVE_BORRADOR_ALTA);
    } catch {
      // Ídem.
    }
  });
