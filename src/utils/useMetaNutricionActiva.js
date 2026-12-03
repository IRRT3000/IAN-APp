/**
 * Meta de nutrición activa para mostrar fuera de Nutrición (Spec 039, RF-8).
 * Lee la meta guardada una vez al montar y la resuelve con el perfil. Sin perfil válido y sin meta
 * manual devuelve null: no se inventa una meta a partir de valores por defecto (calcularMetaNutricional
 * cae a 182 cm y 74 kg). Una meta manual sí cuenta aunque falte el perfil: la eligió el usuario.
 */
import { useEffect, useMemo, useState } from 'react';
import { cargarMetaNutricion } from '../services/storage';
import { suscribirCambioHabitos } from './avisoHabitos';
import { calcularMetaAgua, resolverMetaActiva } from './metaNutricional';
import { METAS_AGUA_ML, META_AGUA_POR_DEFECTO } from './metaAgua';

/**
 * Spec 049: un perfil cuenta como real solo si el usuario terminó el onboarding; `cargarPerfilUsuario`
 * devuelve un perfil por defecto (182 cm, 74 kg) cuando no hay ninguno guardado.
 */
export const perfilCompleto = (perfil) =>
  perfil?.onboardingCompletado === true &&
  Number(perfil?.alturaCm) > 0 &&
  Number(perfil?.pesoKgActual ?? perfil?.pesoKgBase) > 0;

/** Spec 093 (RF-3): la bienvenida se abre al arrancar solo si el alta no se completó ni se saltó. */
export const debeAbrirBienvenida = (perfil) =>
  perfil?.onboardingCompletado !== true && perfil?.onboardingSaltado !== true;

/**
 * Spec 093 (RF-4): meta automática de agua que se muestra. Sin perfil completo, 2000 ml fijos
 * (no la calculada con el perfil por defecto). El onboarding usa `calcularMetaAgua` con su borrador.
 */
export const metaAguaAutomaticaParaMostrar = (perfil) =>
  perfilCompleto(perfil) ? calcularMetaAgua(perfil) : META_AGUA_POR_DEFECTO;

/** Spec 093: la meta de agua propia si es válida; si no, la automática para mostrar. */
export const metaAguaParaMostrar = (guardada, perfil) =>
  METAS_AGUA_ML.includes(guardada) ? guardada : metaAguaAutomaticaParaMostrar(perfil);

export function resolverMetaParaMostrar(perfil, guardada) {
  if (guardada?.modo !== 'manual' && !perfilCompleto(perfil)) return null;
  return resolverMetaActiva(perfil, guardada);
}

// Spec 274 (CA-6): por debajo de este cambio de kcal es ruido del pesaje diario y no se avisa.
export const UMBRAL_AVISO_META_KCAL = 50;

/** Spec 267 (CA-5): aviso si un pesaje cambió la meta automática de calorías; con meta manual, null. */
export function avisoMetaPorPeso(antes, despues, guardada) {
  if (guardada?.modo === 'manual') return null;
  const a = resolverMetaParaMostrar(antes, guardada);
  const d = resolverMetaParaMostrar(despues, guardada);
  if (!a || !d || Math.abs(a.calorias - d.calorias) < UMBRAL_AVISO_META_KCAL) return null;
  return `Tu meta se ajustó a ${d.calorias} kcal por tu nuevo peso`;
}

export function useMetaNutricionActiva(perfil) {
  // null mientras carga: así no se ve un instante la meta automática antes de la manual.
  const [guardada, setGuardada] = useState(null);
  useEffect(() => {
    let activo = true;
    // Descarta lecturas viejas si llegan dos avisos seguidos.
    let lectura = 0;
    const leer = () => {
      lectura += 1;
      const esta = lectura;
      cargarMetaNutricion().then((meta) => {
        if (activo && esta === lectura) setGuardada(meta);
      });
    };
    leer();
    // Spec 102: guardar la meta avisa (`avisarCambioHabitos`); así Inicio refleja un «Deshacer» hecho en otra pestaña.
    const quitar = suscribirCambioHabitos(leer);
    return () => {
      activo = false;
      quitar();
    };
  }, []);
  return useMemo(() => (guardada ? resolverMetaParaMostrar(perfil, guardada) : null), [perfil, guardada]);
}
