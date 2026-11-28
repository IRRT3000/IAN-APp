/**
 * Racha de entrenos y semana frente a la meta, compartido por Inicio y Entrenos (Spec 034, RF-4).
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { cargarDiasDescanso } from '../services/storage';
import { cargarMetaSemanal, guardarMetaSemanal, suscribirMetaSemanal } from '../services/preferenciaMetaSemanal';
import { mostrarAlerta } from './alertUtils';
import { fechasEntreno, resumenSemanaEntrenos } from './motivacionEntrenos';
import { rachaDias } from './rachas';

const claveDe = (recarga) => (Array.isArray(recarga) ? recarga.join('|') : String(recarga ?? ''));

export function useMotivacionEntrenos({ entrenamientos, fechaHoy, recarga }) {
  const [meta, setMeta] = useState(null);
  const [descansos, setDescansos] = useState(null);
  // Clave de texto: un array nuevo con el mismo contenido no vuelve a cargar (evita bucles).
  const claveRecarga = claveDe(recarga);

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

  useEffect(() => {
    let vigente = true;
    cargarDiasDescanso().then((dias) => {
      if (vigente) setDescansos(dias);
    });
    return () => {
      vigente = false;
    };
  }, [claveRecarga]);

  const fechas = useMemo(() => fechasEntreno(entrenamientos), [entrenamientos]);
  const racha = useMemo(
    () => rachaDias(fechas, fechaHoy, { puentes: descansos ?? [], comodines: true }),
    [fechas, fechaHoy, descansos]
  );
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

  return { racha, semana, meta, cargado: meta !== null && descansos !== null, cambiarMeta };
}
