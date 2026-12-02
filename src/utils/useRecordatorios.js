/**
 * Reprograma el recordatorio diario (Spec 087) y los de los hábitos (Spec 118) al cargar los datos, al registrar
 * algo hoy, al cambiar la configuración (`version`), al cambiar el agua (o la meta, el check-in o el respaldo) y al
 * volver la app a primer plano. Solo dispara: la fecha, la hora, el agua, su meta, los check-ins y el último
 * respaldo se leen frescos cuando la reprogramación se ejecuta.
 * Spec 143: también en la web (avisos del navegador con la pestaña abierta); allí, además, cada hora, porque los
 * temporizadores solo cubren las próximas 24 h.
 */
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { cargarAgua } from '../services/storage';
import { cargarCheckins, hayCheckinRegistrado } from '../services/checkin';
import { reprogramarRecordatorios } from '../services/recordatorios';
import { cargarMetaAgua } from '../services/preferenciaMetaAgua';
import { cargarUltimoRespaldo } from '../services/ultimoRespaldo';
import { hechoHoy } from './hechoHoyHabitos';
import { resolverMetaAgua } from './metaNutricional';
import { perfilCompleto } from './useMetaNutricionActiva';
import { suscribirCambioHabitos } from './avisoHabitos';
import { obtenerFechaLocal } from './dateUtilsLocal';
import { horaEfectiva } from './recordatorios';

const ESPERA_MS = 400;
export const INTERVALO_WEB_MS = 60 * 60 * 1000;

const deHoy = (lista, hoy) => (Array.isArray(lista) ? lista.filter((r) => r?.fecha === hoy) : []);

export function useRecordatorios({ datosCargados, entrenamientos, comidas, sesionesEstudio, cambiosFisicos, perfil, version }) {
  const datosRef = useRef({ entrenamientos, comidas, sesionesEstudio, cambiosFisicos, perfil });
  useEffect(() => {
    datosRef.current = { entrenamientos, comidas, sesionesEstudio, cambiosFisicos, perfil };
  }, [entrenamientos, comidas, sesionesEstudio, cambiosFisicos, perfil]);

  const temporizadorRef = useRef(null);
  const programarRef = useRef(() => {});
  useEffect(() => {
    programarRef.current = () => {
      if (!datosCargados) return;
      clearTimeout(temporizadorRef.current);
      temporizadorRef.current = setTimeout(() => {
        reprogramarRecordatorios(async (pref) => {
          const hoy = obtenerFechaLocal();
          const { entrenamientos: e, comidas: c, sesionesEstudio: s, cambiosFisicos: f, perfil: p } = datosRef.current;
          const [agua, checkins, metaGuardada, ultimoRespaldo] = await Promise.all([
            cargarAgua(),
            cargarCheckins(),
            cargarMetaAgua(),
            cargarUltimoRespaldo(),
          ]);
          const estudio = deHoy(s, hoy).some((x) => Number(x?.minutos) > 0);
          const hayActividadHoy =
            deHoy(e, hoy).length > 0 || deHoy(c, hoy).length > 0 || estudio || (Number(agua?.[hoy]) || 0) > 0 || hayCheckinRegistrado(checkins?.[hoy]);
          const registros = [...(Array.isArray(e) ? e : []), ...(Array.isArray(c) ? c : [])];
          const hecho = hechoHoy({
            hoy,
            agua,
            // Como `useAguaHoy`: sin meta propia ni perfil completo no se inventa una meta (el agua nunca cuenta hecha).
            metaAgua: metaGuardada === null && !perfilCompleto(p) ? null : resolverMetaAgua(metaGuardada, p),
            cambiosFisicos: f,
            comidas: c,
            sesiones: s,
            checkins,
            entrenamientos: e,
            ultimoRespaldo,
          });
          return { hoy, ahora: new Date(), hora: horaEfectiva(pref.hora, registros, hoy), hayActividadHoy, hechoHoy: hecho, ultimoRespaldo };
        });
      }, ESPERA_MS);
    };
  }, [datosCargados]);

  // Disparos: datos o configuración.
  useEffect(() => {
    programarRef.current();
  }, [datosCargados, entrenamientos, comidas, sesionesEstudio, cambiosFisicos, version]);

  // Agua (y otros hábitos) y vuelta a primer plano, por si cambió el día.
  useEffect(() => {
    const quitarHabitos = suscribirCambioHabitos(() => programarRef.current());
    const sub = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') programarRef.current();
    });
    // Spec 143: en la web, una reprogramación cada hora (RNW ya avisa al volver a la pestaña).
    const intervalo = Platform.OS === 'web' ? setInterval(() => programarRef.current(), INTERVALO_WEB_MS) : null;
    return () => {
      quitarHabitos();
      sub?.remove?.();
      if (intervalo) clearInterval(intervalo);
      clearTimeout(temporizadorRef.current);
    };
  }, []);
}
