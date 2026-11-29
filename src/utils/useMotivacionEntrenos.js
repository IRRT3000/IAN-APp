/**
 * Semana de entrenos frente a la meta, compartido por Inicio y Entrenos (Spec 034, RF-4).
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { cargarMetaSemanal, guardarMetaSemanal, suscribirMetaSemanal } from '../services/preferenciaMetaSemanal';
import { mostrarAlerta } from './alertUtils';
import { resumenSemanaEntrenos } from './motivacionEntrenos';

export function useMotivacionEntrenos({ entrenamientos, fechaHoy }) {
  const [meta, setMeta] = useState(null);

  // Meta: suscripción antes de la carga; si llega un aviso primero, la carga (vieja) se descarta.
  useEffect(() => {
    let vigente = true;
    let avisada = false;
    const baja = suscribirMetaSemanal((nueva) => {
      avisada = true;
      if (vigente) setMeta(nueva);
    });
    cargarMetaSemanal().then((valor) => {
      if (vigente && !avisada) setMeta(valor);
    });
    return () => {
      vigente = false;
      baja();
    };
  }, []);

  const semana = useMemo(
    () => (meta === null ? null : resumenSemanaEntrenos(entrenamientos, fechaHoy, meta)),
    [entrenamientos, fechaHoy, meta]
  );

  const cambiarMeta = useCallback(async (nueva) => {
    setMeta(nueva);
    try {
      await guardarMetaSemanal(nueva);
    } catch (error) {
      console.error('Error al guardar la meta semanal:', error);
      mostrarAlerta('Error', 'No se pudo guardar la meta semanal. Se usará solo en esta sesión.');
    }
  }, []);

  return { semana, meta, cargado: meta !== null, cambiarMeta };
}
