/**
 * Spec 181: borrador del alta nueva. Al abrir solo se lee si hay uno; se aplica al pulsar «Seguir donde lo
 * dejé» (`reanudar`), así no compite con el reinicio de `useEstadoOnboarding`. Mientras se rellenan los pasos
 * Nombre a Objetivo se guarda con una espera corta; tras `borrar()` no se guarda nada hasta la próxima apertura.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { PASO_NOMBRE, PASO_OBJETIVO } from './base';
import { borrarBorradorAlta, cargarBorradorAlta, guardarBorradorAlta } from '../../services/borradorAlta';
import { pasoParaReanudar } from '../../utils/reanudarAlta';
import { obtenerFechaLocal } from '../../utils/dateUtilsLocal';

const ESPERA_MS = 400;

export function useBorradorAlta({ activo, escena, valores, setters, anioActual, mostrarPesoObjetivo }) {
  const [hayBorrador, setHayBorrador] = useState(false);
  const temporizadorRef = useRef(null);
  const pendienteRef = useRef(null);
  const borradoRef = useRef(false);

  // Cada apertura vuelve a leer y permite guardar de nuevo.
  useEffect(() => {
    if (!activo) return undefined;
    borradoRef.current = false;
    let cancelado = false;
    cargarBorradorAlta().then((b) => {
      if (!cancelado) setHayBorrador(Boolean(b));
    });
    return () => {
      cancelado = true;
    };
  }, [activo]);

  const enRango = escena >= PASO_NOMBRE && escena <= PASO_OBJETIVO;
  const texto = JSON.stringify(valores);
  useEffect(() => {
    if (!activo || !enRango || borradoRef.current) return;
    pendienteRef.current = { ...JSON.parse(texto), escena };
    if (temporizadorRef.current) clearTimeout(temporizadorRef.current);
    temporizadorRef.current = setTimeout(() => {
      temporizadorRef.current = null;
      const datos = pendienteRef.current;
      pendienteRef.current = null;
      if (datos && !borradoRef.current) guardarBorradorAlta(datos);
    }, ESPERA_MS);
  }, [activo, enRango, escena, texto]);

  // Al desmontar, el guardado pendiente no se pierde (salvo tras borrar).
  useEffect(
    () => () => {
      if (temporizadorRef.current) clearTimeout(temporizadorRef.current);
      const datos = pendienteRef.current;
      if (datos && !borradoRef.current) guardarBorradorAlta(datos);
    },
    []
  );

  const borrar = useCallback(() => {
    borradoRef.current = true;
    pendienteRef.current = null;
    if (temporizadorRef.current) {
      clearTimeout(temporizadorRef.current);
      temporizadorRef.current = null;
    }
    setHayBorrador(false);
    return borrarBorradorAlta();
  }, []);

  /** Aplica el borrador y devuelve el paso donde seguir, o `null` si ya no hay. */
  const reanudar = useCallback(async () => {
    const b = await cargarBorradorAlta();
    if (!b) {
      setHayBorrador(false);
      return null;
    }
    setters.setNombre(b.nombre);
    setters.setSexo(b.sexo);
    setters.setAnioNac(b.anioNac);
    setters.setMesNac(b.mesNac);
    setters.setDiaNac(b.diaNac);
    setters.setEstaturaCm(b.estaturaCm);
    setters.setPesoInicialKg(b.pesoInicialKg);
    setters.setPesoObjetivoKg(b.pesoObjetivoKg);
    setters.setAnioInicio(b.anioInicio);
    setters.setMesInicio(b.mesInicio);
    setters.setDiaInicio(b.diaInicio);
    setters.setObjetivo(b.objetivo);
    if (b.sinEntreno) {
      // «No entreno»: las áreas ya quedaron guardadas al elegirlo; aquí vuelven el atajo y sus 0 días.
      setters.setSinEntreno(true);
      setters.setDiasEntrenoSemana(0);
      setters.setDiasElegidos(false);
      setters.setPreferenciaProteina('auto');
    } else {
      if (Number.isInteger(b.diasEntrenoSemana)) setters.setDiasEntrenoSemana(b.diasEntrenoSemana);
      setters.setDiasElegidos(b.diasElegidos);
      setters.setPreferenciaProteina(b.preferenciaProteina);
    }
    return pasoParaReanudar(b, { anioActual, hoyISO: obtenerFechaLocal(), mostrarPesoObjetivo });
  }, [setters, anioActual, mostrarPesoObjetivo]);

  return { hayBorrador, reanudar, borrar };
}
