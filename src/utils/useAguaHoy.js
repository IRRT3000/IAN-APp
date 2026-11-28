/**
 * Agua de hoy y su meta para Inicio (Spec 073, RF-4).
 * Sin perfil completo y sin meta propia no se inventa una meta: `meta` es null.
 */
import { useEffect, useMemo, useState } from 'react';
import { cargarAgua } from '../services/storage';
import { cargarMetaAgua } from '../services/preferenciaMetaAgua';
import { resolverMetaAgua } from './metaNutricional';
import { perfilCompleto } from './useMetaNutricionActiva';

export function useAguaHoy(perfil, fechaHoy) {
  const [datos, setDatos] = useState({ ml: 0, guardada: null, cargado: false });

  useEffect(() => {
    let activo = true;
    Promise.all([cargarAgua(), cargarMetaAgua()])
      .then(([mapa, guardada]) => {
        if (activo) setDatos({ ml: mapa?.[fechaHoy] ?? 0, guardada, cargado: true });
      })
      .catch(() => {
        if (activo) setDatos((d) => ({ ...d, cargado: true }));
      });
    return () => {
      activo = false;
    };
  }, [fechaHoy]);

  const meta = useMemo(() => {
    if (datos.guardada === null && !perfilCompleto(perfil)) return null;
    return resolverMetaAgua(datos.guardada, perfil);
  }, [datos.guardada, perfil]);

  return { ml: datos.ml, meta, cargado: datos.cargado };
}
