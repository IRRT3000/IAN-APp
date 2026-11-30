/**
 * Tiempo visible del cronómetro de estudio (Spec 114, B1). Lo comparten la barra de Estudio y la franja
 * de Inicio: cada consumidor visible tiene su intervalo de 1 s, que solo corre con el cronómetro en marcha
 * (y se refresca al volver a primer plano). Así el tick no re-renderiza la vista entera.
 */
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { estaEnPausa, transcurridoMs } from './cronometroEstudio';

const TICK_MS = 1000;

/** Milisegundos medidos «ahora». `marcaMs` (último cambio de estado) hace de mínimo hasta el primer tick. */
export function useAhoraCronometro(estado, marcaMs = 0) {
  const enMarcha = Boolean(estado) && !estaEnPausa(estado);
  const [ahoraLocal, setAhoraLocal] = useState(() => Date.now());

  useEffect(() => {
    if (!enMarcha) return undefined;
    // Spec 129 (RF-7): al arrancar (también al mostrarse una pestaña preparada antes) se toma la hora de ahora.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sincroniza con el reloj externo al arrancar
    setAhoraLocal(Date.now());
    const id = setInterval(() => {
      if (AppState.currentState !== 'active') return;
      setAhoraLocal(Date.now());
    }, TICK_MS);
    return () => clearInterval(id);
  }, [enMarcha]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (siguiente) => {
      if (siguiente === 'active') setAhoraLocal(Date.now());
    });
    return () => sub?.remove?.();
  }, []);

  // Nunca por detrás del último cambio de estado (p. ej. justo tras reanudar).
  return transcurridoMs(estado, Math.max(ahoraLocal, marcaMs));
}
