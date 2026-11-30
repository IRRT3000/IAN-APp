/**
 * Semana de entrenos frente a la meta, compartido por Inicio y Entrenos (Spec 034, RF-4).
 * Spec 123 (RF-4, B4): la meta puede contar entrenos, estudio o cualquier área marcada. La cuenta efectiva
 * se deriva de la guardada y de las áreas marcadas (`metaCuentaEfectiva`) y no se guarda.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  cargarMetaCuenta,
  cargarMetaSemanal,
  guardarMetaSemanal,
  suscribirMetaCuenta,
  suscribirMetaSemanal,
} from '../services/preferenciaMetaSemanal';
import { mostrarAlerta } from './alertUtils';
import { metaCuentaEfectiva, resumenSemanaEntrenos, resumenSemanaHabitos } from './motivacionEntrenos';
import { useAreasActivas } from './useAreasActivas';

// Suscripción antes de la carga; si llega un aviso primero, la carga (vieja) se descarta.
function usePreferenciaSuscrita(cargar, suscribir) {
  const [valor, setValor] = useState(null);
  useEffect(() => {
    let vigente = true;
    let avisada = false;
    const baja = suscribir((nuevo) => {
      avisada = true;
      if (vigente) setValor(nuevo);
    });
    cargar().then((leido) => {
      if (vigente && !avisada) setValor(leido);
    });
    return () => {
      vigente = false;
      baja();
    };
  }, [cargar, suscribir]);
  return valor;
}

/**
 * @param {{ entrenamientos: Array, fechaHoy: string, resumenHabitos?: Record<string, Object>|null }} p
 *   `resumenHabitos`: el resumen por fecha (en Inicio, `resumenReciente` de la 116, que en enero junta diciembre).
 */
export function useMotivacionEntrenos({ entrenamientos, fechaHoy, resumenHabitos = null }) {
  // `guardarMetaSemanal` avisa a los suscriptores antes de escribir, así la meta nueva se ve al momento.
  const meta = usePreferenciaSuscrita(cargarMetaSemanal, suscribirMetaSemanal);
  const cuentaGuardada = usePreferenciaSuscrita(cargarMetaCuenta, suscribirMetaCuenta);
  const { areas, cargado: areasCargadas } = useAreasActivas();
  const cuenta = cuentaGuardada === null ? null : metaCuentaEfectiva(cuentaGuardada, areas);

  const semana = useMemo(() => {
    if (meta === null || cuenta === null) return null;
    if (cuenta === 'entreno') return { ...resumenSemanaEntrenos(entrenamientos, fechaHoy, meta), cuenta };
    return resumenSemanaHabitos(resumenHabitos, { cuenta, areas, hoy: fechaHoy, meta });
  }, [entrenamientos, fechaHoy, meta, cuenta, resumenHabitos, areas]);

  const cambiarMeta = useCallback(async (nueva) => {
    try {
      await guardarMetaSemanal(nueva);
    } catch (error) {
      console.error('Error al guardar la meta semanal:', error);
      mostrarAlerta('Error', 'No se pudo guardar la meta semanal. Se usará solo en esta sesión.');
    }
  }, []);

  return {
    semana,
    meta,
    // Spec 123: la cuenta efectiva («entreno», «estudio» o «cualquiera») y la guardada.
    cuenta,
    cuentaGuardada,
    cargado: meta !== null && cuenta !== null && areasCargadas,
    cambiarMeta,
  };
}
