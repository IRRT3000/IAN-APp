/**
 * Spec 115 (RF-1): estado único «¿hay clave de Gemini?» para todos los botones de IA.
 * - Un estado de módulo compartido: la primera vista que lo necesita lee la clave; las demás reutilizan la lectura.
 * - Se relee al momento cuando alguien guarda o borra la clave (`eventoClaveIA`, emitido por `apiKeyStorage`).
 * - Contador de lecturas (B3): una lectura vieja que termina tarde no pisa el resultado de una más nueva.
 * - Solo se guarda el booleano; el valor de la clave nunca sale de `apiKeyStorage`.
 */
import { useEffect, useSyncExternalStore } from 'react';
import { cargarApiKeyGemini } from '../services/apiKeyStorage';
import { suscribirCambioClave } from './eventoClaveIA';

const INICIAL = Object.freeze({ disponible: false, cargando: true });

let estado = INICIAL;
let lecturas = 0;
let lecturaEnCurso = null;
const vistas = new Set();

const publicar = (nuevo) => {
  estado = nuevo;
  vistas.forEach((fn) => fn());
};

/** Vuelve a leer la clave y avisa a todas las vistas. Nunca lanza. */
export const releerClaveIA = () => {
  lecturas += 1;
  const id = lecturas;
  const promesa = Promise.resolve()
    .then(() => cargarApiKeyGemini())
    .then(
      (clave) => Boolean(clave),
      () => false
    )
    .then((hay) => {
      if (id !== lecturas) return; // una lectura más nueva manda
      if (!estado.cargando && estado.disponible === hay) return; // sin cambios: misma instantánea
      publicar(Object.freeze({ disponible: hay, cargando: false }));
    })
    .finally(() => {
      if (lecturaEnCurso === promesa) lecturaEnCurso = null;
    });
  lecturaEnCurso = promesa;
  return promesa;
};

suscribirCambioClave(() => {
  releerClaveIA();
});

/** Estado actual sin suscribirse (para lógica fuera de React). */
export const obtenerEstadoClaveIA = () => estado;

/** Spec 115: los tests empiezan sin saber si hay clave; una lectura pendiente del test anterior se descarta. */
export const __reiniciarClaveIAParaTests = () => {
  lecturas += 1;
  lecturaEnCurso = null;
  estado = INICIAL;
};

const suscribirVista = (fn) => {
  vistas.add(fn);
  return () => {
    vistas.delete(fn);
  };
};
const leerEstado = () => estado;

/** @returns {{ disponible: boolean, cargando: boolean }} */
export function useClaveIA() {
  const actual = useSyncExternalStore(suscribirVista, leerEstado, leerEstado);
  useEffect(() => {
    // Solo la primera vista lee; si ya hay una lectura en marcha, se espera a esa.
    if (estado.cargando && !lecturaEnCurso) releerClaveIA();
  }, []);
  // La misma instantánea congelada mientras no cambie (sirve de `extraData` estable para las listas).
  return actual;
}
