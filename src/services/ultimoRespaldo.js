/**
 * Fecha local del último respaldo exportado (Spec 118, B1). Va FUERA del respaldo a propósito: restaurar un
 * respaldo viejo no la hace retroceder. «Borrar todo» la quita por el prefijo de la app.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { esFechaValida, obtenerFechaLocal } from '../utils/dateUtilsLocal';
import { avisarCambioHabitos } from '../utils/avisoHabitos';

export const CLAVE_ULTIMO_RESPALDO = '@fitness_tracker_ultimo_respaldo_v1';

/** 'YYYY-MM-DD' o null. Nunca lanza. */
export const cargarUltimoRespaldo = async () => {
  try {
    const valor = JSON.parse((await AsyncStorage.getItem(CLAVE_ULTIMO_RESPALDO)) ?? 'null');
    return typeof valor === 'string' && esFechaValida(valor) ? valor : null;
  } catch {
    return null;
  }
};

/**
 * Anota hoy como día del último respaldo y avisa para reprogramar. Nunca lanza: un fallo aquí no debe
 * convertir un respaldo hecho en un error.
 * Límite aceptado: `Sharing.shareAsync` resuelve también si se cierra la hoja sin guardar, así que cancelar
 * cuenta como respaldo hecho.
 */
export const marcarRespaldoHecho = async () => {
  try {
    await AsyncStorage.setItem(CLAVE_ULTIMO_RESPALDO, JSON.stringify(obtenerFechaLocal()));
  } catch {
    return;
  }
  avisarCambioHabitos();
};
