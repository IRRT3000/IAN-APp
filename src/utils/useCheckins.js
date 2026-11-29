/**
 * Check-ins de ánimo y sueño para Inicio (Spec 088): una sola fuente para la tarjeta y los descubrimientos.
 */
import { useCallback, useEffect, useState } from 'react';
import { cargarCheckins, guardarCheckin } from '../services/checkin';
import { obtenerFechaLocal } from './dateUtilsLocal';

export function useCheckins(fechaHoy) {
  const [estado, setEstado] = useState({ checkins: {}, cargado: false, fechaGuardado: null });

  useEffect(() => {
    let vigente = true;
    cargarCheckins().then((checkins) => {
      if (vigente) setEstado((e) => ({ ...e, checkins, cargado: true }));
    });
    return () => {
      vigente = false;
    };
  }, [fechaHoy]);

  /** Guarda en la fecha del momento del toque; lanza si falla (el estado no cambia). */
  const guardar = useCallback(async (cambios) => {
    const fecha = obtenerFechaLocal();
    const nuevo = await guardarCheckin(fecha, cambios);
    setEstado({ checkins: nuevo, cargado: true, fechaGuardado: fecha });
    return nuevo;
  }, []);

  // Tras la medianoche con la app abierta, `fechaHoy` de App puede seguir en ayer: se muestra el día más
  // reciente entre ese y el del último guardado.
  const hoy = estado.fechaGuardado && estado.fechaGuardado > fechaHoy ? estado.fechaGuardado : fechaHoy;
  return { checkins: estado.checkins, cargado: estado.cargado, hoy, guardar };
}
