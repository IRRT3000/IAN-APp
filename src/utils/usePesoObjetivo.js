/**
 * Spec 290 (CA-8): la meta de peso se lee en un solo sitio, que comparten la gráfica y la fila «Meta de peso».
 * Lógica movida tal cual desde `GraficaPeso` (Spec 081): si el usuario guarda antes de que termine la carga,
 * la carga tardía no pisa la meta nueva.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { cargarPesoObjetivo } from '../services/preferenciaPesoObjetivo';

export function usePesoObjetivo() {
  const [pesoObjetivo, setPesoObjetivoEstado] = useState(null);
  const metaTocadaRef = useRef(false);
  useEffect(() => {
    let activo = true;
    cargarPesoObjetivo().then((kg) => {
      if (activo && !metaTocadaRef.current) setPesoObjetivoEstado(kg);
    });
    return () => {
      activo = false;
    };
  }, []);
  const setPesoObjetivo = useCallback((kg) => {
    metaTocadaRef.current = true;
    setPesoObjetivoEstado(kg);
  }, []);
  return { pesoObjetivo, setPesoObjetivo };
}
