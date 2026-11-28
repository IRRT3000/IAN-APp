/**
 * Meta de nutrición activa para mostrar fuera de Nutrición (Spec 039, RF-8).
 * Lee la meta guardada una vez al montar y la resuelve con el perfil. Sin perfil válido y sin meta
 * manual devuelve null: no se inventa una meta a partir de valores por defecto (calcularMetaNutricional
 * cae a 182 cm y 74 kg). Una meta manual sí cuenta aunque falte el perfil: la eligió el usuario.
 */
import { useEffect, useMemo, useState } from 'react';
import { cargarMetaNutricion } from '../services/storage';
import { resolverMetaActiva } from './metaNutricional';

/**
 * Spec 049: un perfil cuenta como real solo si el usuario terminó el onboarding; `cargarPerfilUsuario`
 * devuelve un perfil por defecto (182 cm, 74 kg) cuando no hay ninguno guardado.
 */
export const perfilCompleto = (perfil) =>
  perfil?.onboardingCompletado === true &&
  Number(perfil?.alturaCm) > 0 &&
  Number(perfil?.pesoKgActual ?? perfil?.pesoKgBase) > 0;

export function resolverMetaParaMostrar(perfil, guardada) {
  if (guardada?.modo !== 'manual' && !perfilCompleto(perfil)) return null;
  return resolverMetaActiva(perfil, guardada);
}

export function useMetaNutricionActiva(perfil) {
  // null mientras carga: así no se ve un instante la meta automática antes de la manual.
  const [guardada, setGuardada] = useState(null);
  useEffect(() => {
    let activo = true;
    cargarMetaNutricion().then((meta) => {
      if (activo) setGuardada(meta);
    });
    return () => {
      activo = false;
    };
  }, []);
  return useMemo(() => (guardada ? resolverMetaParaMostrar(perfil, guardada) : null), [perfil, guardada]);
}
