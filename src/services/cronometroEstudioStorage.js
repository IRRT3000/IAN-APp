/**
 * Persistencia del cronómetro de estudio (Spec 100). No viaja en el respaldo.
 * Un estado con `registradoEn` ya se guardó como sesión: la carga lo borra (como uno inválido).
 * Lecturas y escrituras van en la misma cola: un montaje justo después de Pausar o Terminar lee el estado nuevo.
 * Las escrituras lanzan el error (INC-014); la lectura nunca lanza.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { leerEstadoCronometro } from '../utils/cronometroEstudio';

export const CLAVE_CRONOMETRO_ESTUDIO = '@fitness_tracker_cronometro_estudio_v1';

let cola = Promise.resolve();

function encolar(tarea) {
  const siguiente = cola.then(
    () => tarea(),
    () => tarea()
  );
  cola = siguiente;
  return siguiente;
}

/** Estado válido o null. Un estado inválido se borra. */
export function cargarCronometro({ hoy, ahora } = {}) {
  return encolar(async () => {
    let crudo;
    try {
      crudo = await AsyncStorage.getItem(CLAVE_CRONOMETRO_ESTUDIO);
    } catch {
      return null;
    }
    if (crudo === null || crudo === undefined) return null;
    const estado = leerEstadoCronometro(crudo, hoy, ahora ?? Date.now());
    if (!estado) {
      try {
        await AsyncStorage.removeItem(CLAVE_CRONOMETRO_ESTUDIO);
      } catch {
        // se volverá a intentar en la próxima carga
      }
      return null;
    }
    return estado;
  });
}

export function guardarCronometro(estado) {
  return encolar(() => AsyncStorage.setItem(CLAVE_CRONOMETRO_ESTUDIO, JSON.stringify(estado)));
}

/** Marca el cronómetro como ya registrado: la próxima carga lo borra sin mostrarlo. */
export function marcarCronometroRegistrado(estado) {
  return guardarCronometro({ ...estado, registradoEn: Date.now() });
}

export function borrarCronometro() {
  return encolar(() => AsyncStorage.removeItem(CLAVE_CRONOMETRO_ESTUDIO));
}
