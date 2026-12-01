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
 * Mientras los datos no cargan (`listo` falso) no se compara ni se guarda: el resultado es 'igual' y `valor` es el
 * último visto hoy (o el actual si no hay), para pintar lo de la visita anterior sin bajar a 0 y volver a subir.
 */
const enEspera = (clave, valor) => {
  const previo = leer(clave);
  return { clave, valor: previo === undefined ? valor : previo, previo, tipo: 'igual' };
};

/**
 * Compara `valor` con el último visto (al montar y cada vez que cambia) y lo guarda tras pintarse.
 * Mientras el valor no cambie, el resultado no se recalcula (aunque el efecto ya haya guardado el actual).
 * `listo` (por defecto true): sin datos cargados no compara ni guarda (ver `enEspera`); al cargar compara una vez,
 * así que la primera vista del día sigue siendo 'primera'.
 */
export function useUltimoValorVisto(clave, valor, listo = true) {
  const calcular = () => ({
    clave,
    entrada: valor,
    listo,
    vista: listo ? compararConVisto(clave, valor) : enEspera(clave, valor),
  });
  const [estado, setEstado] = useState(calcular);
  let actual = estado;
  if (estado.clave !== clave || !Object.is(estado.entrada, valor) || estado.listo !== listo) {
    actual = calcular();
    setEstado(actual);
  }
  useEffect(() => {
    if (listo) guardar(clave, valor);
  }, [clave, valor, listo]);
  return actual.vista;
}
