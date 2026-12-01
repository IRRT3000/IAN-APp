/**
 * Spec 156 (CA-2): último valor que se vio en pantalla, en memoria de la sesión (un `Map` de módulo).
 * Sobrevive a desmontar Inicio y se pierde al cerrar la app (no va a AsyncStorage). La clave lleva la
 * fecha local de hoy: al cambiar de día no hay valor previo y cuenta como la primera vista del día.
 * Regla «frecuencia de uso»: solo se anima cuando el valor cambió desde la última vez que se vio.
 */
import { useEffect, useState } from 'react';
import { obtenerFechaLocal } from './dateUtilsLocal';

const valores = new Map();

/** Clave con la fecha local (`YYYY-MM-DD|nombre`). */
export const claveDelDia = (nombre, hoy = obtenerFechaLocal()) => `${hoy}|${nombre}`;

/** Último valor visto para `clave`, o undefined si no se vio en esta sesión. */
export const leer = (clave) => (valores.has(clave) ? valores.get(clave) : undefined);

export const guardar = (clave, valor) => {
  valores.set(clave, valor);
};

/** Solo para tests. */
export const limpiarUltimosValores = () => valores.clear();

/**
 * 'primera' (sin valor previo hoy), 'cambio' (previo distinto) o 'igual'.
 * @returns {{ clave: string, valor: any, previo: any, tipo: 'primera'|'cambio'|'igual' }}
 */
export function compararConVisto(clave, valor) {
  const previo = leer(clave);
  const tipo = previo === undefined ? 'primera' : Object.is(previo, valor) ? 'igual' : 'cambio';
  return { clave, valor, previo, tipo };
}

/**
 * Compara `valor` con el último visto (al montar y cada vez que cambia) y lo guarda tras pintarse.
 * Mientras el valor no cambie, el resultado no se recalcula (aunque el efecto ya haya guardado el actual).
 */
export function useUltimoValorVisto(clave, valor) {
  const [estado, setEstado] = useState(() => compararConVisto(clave, valor));
  let actual = estado;
  if (estado.clave !== clave || !Object.is(estado.valor, valor)) {
    actual = compararConVisto(clave, valor);
    setEstado(actual);
  }
  useEffect(() => {
    guardar(clave, valor);
  }, [clave, valor]);
  return actual;
}
