/**
 * Cuenta atrás del descanso entre series (Spec 031, RF-4).
 * El restante sale de una marca de fin, así que no se desfasa si la app pasa a segundo plano.
 * Spec 120 (RF-4): al iniciar se programa un aviso local para el fin (pantalla bloqueada); «+15 s» lo reprograma
 * y saltar, terminar o desmontar lo cancelan. Solo se cancela si este temporizador programó uno.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { cancelarAvisoDescanso, programarAvisoDescanso } from '../services/avisoDescanso';

const TICK_MS = 250;
export const CIERRE_TRAS_TERMINAR_MS = 3000;

const restanteDesde = (fin) => Math.max(0, Math.ceil((fin - Date.now()) / 1000));

export function useTemporizadorDescanso({ onTerminar } = {}) {
  const [estado, setEstado] = useState({ activo: false, terminado: false, restante: 0 });
  const finRef = useRef(null);
  const intervaloRef = useRef(null);
  const cierreRef = useRef(null);
  const onTerminarRef = useRef(onTerminar);
  const saltarRef = useRef(null);
  const avisoRef = useRef(false);

  useEffect(() => {
    onTerminarRef.current = onTerminar;
  });

  const limpiar = useCallback(() => {
    if (intervaloRef.current) clearInterval(intervaloRef.current);
    if (cierreRef.current) clearTimeout(cierreRef.current);
    intervaloRef.current = null;
    cierreRef.current = null;
  }, []);

  const cancelarAviso = useCallback(() => {
    if (!avisoRef.current) return;
    avisoRef.current = false;
    cancelarAvisoDescanso();
  }, []);

  const saltar = useCallback(() => {
    limpiar();
    cancelarAviso();
    finRef.current = null;
    setEstado({ activo: false, terminado: false, restante: 0 });
  }, [limpiar, cancelarAviso]);

  useEffect(() => {
    saltarRef.current = saltar;
  }, [saltar]);

  const tick = useCallback(() => {
    if (finRef.current === null) return;
    // En segundo plano no se termina: lo decide el listener de AppState al volver.
    if (AppState.currentState === 'background') return;
    // Si el fin pasó hace rato (el intervalo llegó antes que el listener), se cierra en silencio.
    if (Date.now() - finRef.current > 2 * TICK_MS) {
      saltarRef.current?.();
      return;
    }
    const restante = restanteDesde(finRef.current);
    if (restante > 0) {
      setEstado((prev) => (prev.restante === restante ? prev : { ...prev, restante }));
      return;
    }
    limpiar();
    // Con la app abierta la notificación no se ve, pero se cancela igual por si acaso.
    cancelarAviso();
    finRef.current = null;
    setEstado({ activo: false, terminado: true, restante: 0 });
    onTerminarRef.current?.();
    cierreRef.current = setTimeout(() => {
      cierreRef.current = null;
      setEstado({ activo: false, terminado: false, restante: 0 });
    }, CIERRE_TRAS_TERMINAR_MS);
  }, [limpiar, cancelarAviso]);

  const iniciar = useCallback(
    (segundos) => {
      limpiar();
      const s = Math.floor(Number(segundos));
      if (!Number.isFinite(s) || s <= 0) {
        cancelarAviso();
        finRef.current = null;
        setEstado({ activo: false, terminado: false, restante: 0 });
        return;
      }
      finRef.current = Date.now() + s * 1000;
      setEstado({ activo: true, terminado: false, restante: s });
      intervaloRef.current = setInterval(tick, TICK_MS);
      avisoRef.current = true;
      programarAvisoDescanso(s);
    },
    [limpiar, tick, cancelarAviso]
  );

  const sumar = useCallback((segundos) => {
    if (finRef.current === null) return;
    finRef.current += Math.floor(Number(segundos) || 0) * 1000;
    const restante = restanteDesde(finRef.current);
    setEstado((prev) => ({ ...prev, restante }));
    avisoRef.current = true;
    programarAvisoDescanso(restante);
  }, []);

  // Al volver del segundo plano: recalcula; si el fin ya pasó, cierra en silencio.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (siguiente) => {
      if (siguiente !== 'active' || finRef.current === null) return;
      if (restanteDesde(finRef.current) <= 0) {
        saltar();
      } else {
        tick();
      }
    });
    return () => sub.remove();
  }, [saltar, tick]);

  useEffect(
    () => () => {
      limpiar();
      cancelarAviso();
    },
    [limpiar, cancelarAviso]
  );

  return { ...estado, iniciar, sumar, saltar };
}
