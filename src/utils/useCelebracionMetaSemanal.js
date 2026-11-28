/**
 * Microcelebración al cumplir la meta semanal de entrenos (Spec 053, RF-1 y RF-2).
 * Recibe la `semana` de useMotivacionEntrenos (null hasta que carga la meta) y `cargado` (Spec 055, RF-1):
 * mientras los entrenos no han cargado no se fija el punto de partida, para no celebrar en falso al llegar la lista.
 * Celebra solo cuando la semana pasa de «no cumplida» a «cumplida» porque subieron los días entrenados
 * (un registro), nunca al montar ni al bajar la meta. Una vez por semana: el lunes celebrado se guarda
 * en AsyncStorage. Esta clave no viaja en el respaldo (es un recuerdo de interfaz).
 * `silenciarSi` (Spec 059, RF-3) es opcional: si devuelve verdadero justo antes de celebrar, se salta la
 * vibración y el sonido (ya sonaron con el guardado de Live Mode), pero se mantienen el anuncio y la franja.
 */
import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { vibrarExito } from '../services/haptics';
import { reproducirSonido } from '../services/sonidos';
import { anunciar } from './accesibilidad';

export const CLAVE_CELEBRACIONES = '@fitness_tracker_celebraciones_v1';
export const MENSAJE_META_CUMPLIDA = 'Meta de la semana cumplida';

const leerCelebraciones = async () => {
  try {
    const texto = await AsyncStorage.getItem(CLAVE_CELEBRACIONES);
    const valor = texto ? JSON.parse(texto) : null;
    return valor && typeof valor === 'object' && !Array.isArray(valor) ? valor : {};
  } catch {
    return {};
  }
};

export function useCelebracionMetaSemanal({ semana, cargado, silenciarSi } = {}) {
  const [celebrando, setCelebrando] = useState(false);
  // La última función recibida, sin volver a lanzar el efecto de la semana cuando cambia.
  const silenciarRef = useRef(silenciarSi);
  useEffect(() => {
    silenciarRef.current = silenciarSi;
  });
  // Último estado visto de la semana: null hasta que `semana` existe (no se celebra al montar).
  const previoRef = useRef(null);
  const montadoRef = useRef(true);
  const enCursoRef = useRef(false);

  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
    };
  }, []);

  useEffect(() => {
    const lunes = semana?.dias?.[0]?.fecha;
    if (cargado !== true || !semana || !lunes) return;
    const previo = previoRef.current;
    previoRef.current = { lunes, cumplida: Boolean(semana.cumplida), diasEntrenados: semana.diasEntrenados };

    // Primera lectura o semana nueva: se toma como punto de partida, sin celebrar.
    if (!previo || previo.lunes !== lunes) {
      if (previo && previo.lunes !== lunes) setCelebrando(false);
      return;
    }
    const subio = semana.diasEntrenados > previo.diasEntrenados;
    if (previo.cumplida || !semana.cumplida || !subio || enCursoRef.current) return;

    enCursoRef.current = true;
    (async () => {
      try {
        const guardado = await leerCelebraciones();
        if (guardado.metaSemanal === lunes) return;
        // Si el usuario ya salió de Entrenos, no se marca la semana: así no se pierde la celebración.
        if (!montadoRef.current) return;
        try {
          await AsyncStorage.setItem(CLAVE_CELEBRACIONES, JSON.stringify({ ...guardado, metaSemanal: lunes }));
        } catch (error) {
          console.error('Error al guardar la celebración de la meta semanal:', error);
        }
        if (!montadoRef.current) return;
        const silenciar = typeof silenciarRef.current === 'function' && silenciarRef.current() === true;
        if (!silenciar) {
          vibrarExito();
          reproducirSonido('exito').catch(() => {});
        }
        anunciar(MENSAJE_META_CUMPLIDA);
        setCelebrando(true);
      } finally {
        enCursoRef.current = false;
      }
    })();
  }, [semana, cargado]);

  return { celebrando };
}
