/**
 * Estado de la clave de constancia para Inicio (Spec 116): «Gracias», «Saltar» y las explicaciones por semana.
 * Se lee al montar y cada vez que cambia `version` (App la sube tras «Restaurar respaldo» y «Borrar todo»).
 * Los cambios se ven al momento; si no se pueden guardar, se avisa con `mostrarAlerta` y valen solo para esta sesión.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { cargarConstancia, cerrarRegreso, saltarSemana } from '../services/constancia';
import { CONSTANCIA_VACIA } from './constancia';
import { mostrarAlerta } from './alertUtils';

export function useConstancia(version = 0) {
  const [estado, setEstado] = useState({ cargado: false, ...CONSTANCIA_VACIA });
  // Cuenta los toques del usuario: una lectura que empezó antes de un toque no lo pisa.
  const toquesRef = useRef(0);
  useEffect(() => {
    let vigente = true;
    const toques = toquesRef.current;
    cargarConstancia().then((leido) => {
      if (vigente && toquesRef.current === toques) setEstado({ ...leido, cargado: true });
    });
    return () => {
      vigente = false;
    };
  }, [version]);

  const aplicar = useCallback((cambio, guardar) => {
    toquesRef.current += 1;
    setEstado((previo) => ({ ...previo, ...cambio, cargado: true }));
    guardar().catch(() => {
      mostrarAlerta('No se pudo guardar', 'Se recordará solo mientras la app siga abierta.');
    });
  }, []);

  const gracias = useCallback(
    (ultimaActividad) => aplicar({ regresoCerradoTrasActividad: ultimaActividad }, () => cerrarRegreso(ultimaActividad)),
    [aplicar]
  );
  const saltar = useCallback((lunes) => aplicar({ semanaSaltada: lunes }, () => saltarSemana(lunes)), [aplicar]);
  /** La explicación ya la guardó `explicarSemana`: aquí solo se refleja. */
  const fijarExplicacion = useCallback((lunes, entrada) => {
    toquesRef.current += 1;
    setEstado((previo) => ({ ...previo, explicaciones: { ...previo.explicaciones, [lunes]: entrada } }));
  }, []);

  return { ...estado, gracias, saltar, fijarExplicacion };
}
