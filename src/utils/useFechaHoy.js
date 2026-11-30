/**
 * Spec 135 (D2): la fecha local de hoy que se actualiza sola al pasar la medianoche.
 *
 * - Un temporizador vence pasada la medianoche (00:00:01 del día siguiente, fecha local) y se vuelve a
 *   programar siempre en su propio callback (con un contador), aunque la fecha no haya cambiado todavía.
 *   Ninguna espera pasa de una hora: si el reloj cambia o el sistema retrasa el temporizador, se corrige pronto.
 * - Al volver la app a primer plano (`AppState` 'active') y, en la web, al volver a la pestaña
 *   (`visibilitychange`), se relee la fecha.
 *
 * `useFechaSeleccionadaDeHoy(fechaHoy)` guarda la fecha elegida de una vista: si estaba en el «hoy» de antes,
 * pasa al día nuevo; si se había elegido otro día a mano, se respeta. Usa el ajuste de estado en el render
 * (estado `hoyPrevio`), no un efecto.
 */
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { obtenerFechaLocal } from './dateUtilsLocal';

const ESPERA_MAXIMA_MS = 60 * 60 * 1000;
const ESPERA_MINIMA_MS = 1000;

/** Milisegundos desde `ahora` hasta las 00:00:01 del día siguiente (local), entre 1 s y 1 h. */
export function msHastaPasadaMedianoche(ahora = new Date()) {
  const manana = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 1, 0, 0, 1);
  const ms = manana.getTime() - ahora.getTime();
  return Math.min(ESPERA_MAXIMA_MS, Math.max(ESPERA_MINIMA_MS, ms));
}

export function useFechaHoy() {
  const [fecha, setFecha] = useState(obtenerFechaLocal);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setTimeout(() => {
      setFecha(obtenerFechaLocal());
      setTick((n) => n + 1);
    }, msHastaPasadaMedianoche());
    return () => clearTimeout(id);
  }, [fecha, tick]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') setFecha(obtenerFechaLocal());
    });
    let quitarVisibilidad = null;
    if (Platform.OS === 'web' && typeof document !== 'undefined' && document.addEventListener) {
      const alCambiarVisibilidad = () => {
        if (document.visibilityState === 'visible') setFecha(obtenerFechaLocal());
      };
      document.addEventListener('visibilitychange', alCambiarVisibilidad);
      quitarVisibilidad = () => document.removeEventListener('visibilitychange', alCambiarVisibilidad);
    }
    return () => {
      sub?.remove?.();
      quitarVisibilidad?.();
    };
  }, []);

  return fecha;
}

/**
 * Fecha elegida en una vista que sigue a `fechaHoy` solo si estaba en el «hoy» anterior.
 * @param {string} fechaHoy
 * @returns {[string, Function]}
 */
export function useFechaSeleccionadaDeHoy(fechaHoy) {
  const [fechaSeleccionada, setFechaSeleccionada] = useState(fechaHoy);
  const [hoyPrevio, setHoyPrevio] = useState(fechaHoy);
  if (hoyPrevio !== fechaHoy) {
    setHoyPrevio(fechaHoy);
    if (fechaSeleccionada === hoyPrevio) setFechaSeleccionada(fechaHoy);
  }
  return [fechaSeleccionada, setFechaSeleccionada];
}
