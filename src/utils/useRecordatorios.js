/**
 * Reprograma el recordatorio diario (Spec 087) al cargar los datos, al registrar algo hoy, al cambiar la
 * configuración (`version`), al cambiar el agua y al volver la app a primer plano. Solo dispara: la fecha, la
 * hora y el agua se leen frescas cuando la reprogramación se ejecuta.
 */
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { cargarAgua } from '../services/storage';
import { cargarCheckins, hayCheckinRegistrado } from '../services/checkin';
import { reprogramarRecordatorios } from '../services/recordatorios';
import { suscribirCambioHabitos } from './avisoHabitos';
import { obtenerFechaLocal } from './dateUtilsLocal';
import { horaEfectiva } from './recordatorios';

const ESPERA_MS = 400;

const deHoy = (lista, hoy) => (Array.isArray(lista) ? lista.filter((r) => r?.fecha === hoy) : []);

export function useRecordatorios({ datosCargados, entrenamientos, comidas, sesionesEstudio, version }) {
  const datosRef = useRef({ entrenamientos, comidas, sesionesEstudio });
  useEffect(() => {
    datosRef.current = { entrenamientos, comidas, sesionesEstudio };
  }, [entrenamientos, comidas, sesionesEstudio]);

  const temporizadorRef = useRef(null);
  const programarRef = useRef(() => {});
  useEffect(() => {
    programarRef.current = () => {
      if (!datosCargados || Platform.OS === 'web') return;
      clearTimeout(temporizadorRef.current);
      temporizadorRef.current = setTimeout(() => {
        reprogramarRecordatorios(async (pref) => {
          const hoy = obtenerFechaLocal();
          const { entrenamientos: e, comidas: c, sesionesEstudio: s } = datosRef.current;
          const [agua, checkins] = await Promise.all([cargarAgua(), cargarCheckins()]);
          const estudio = deHoy(s, hoy).some((x) => Number(x?.minutos) > 0);
          const hayActividadHoy =
            deHoy(e, hoy).length > 0 || deHoy(c, hoy).length > 0 || estudio || (Number(agua?.[hoy]) || 0) > 0 || hayCheckinRegistrado(checkins?.[hoy]);
          const registros = [...(Array.isArray(e) ? e : []), ...(Array.isArray(c) ? c : [])];
          return { hoy, ahora: new Date(), hora: horaEfectiva(pref.hora, registros, hoy), hayActividadHoy };
        });
      }, ESPERA_MS);
    };
  }, [datosCargados]);

  // Disparos: datos o configuración.
  useEffect(() => {
    programarRef.current();
  }, [datosCargados, entrenamientos, comidas, sesionesEstudio, version]);

  // Agua (y otros hábitos) y vuelta a primer plano, por si cambió el día.
  useEffect(() => {
    const quitarHabitos = suscribirCambioHabitos(() => programarRef.current());
    const sub = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') programarRef.current();
    });
    return () => {
      quitarHabitos();
      sub?.remove?.();
      clearTimeout(temporizadorRef.current);
    };
  }, []);
}
