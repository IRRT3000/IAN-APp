/**
 * Valores derivados en tiempo real: fechas, edad, IMC, antigüedad y nivel.
 * Extraído de OnboardingBienvenidaModal.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 * Spec 095: cada dato puede ser `null` (sin responder). Las fechas se arman con los valores crudos
 * (B1) y valen `null` si falta alguno; los `*Seguro` solo acotan los +/−.
 */
import { CATALOGO_OBJETIVOS, PASO_MEDIDAS, PASO_NACIMIENTO, SPRING_SNAPPY, fechaEnRangoAlta, formatearFechaLegible, obtenerMaxDiasMes } from './base';
import { calcularEdadExacta, calcularTiempoEntrenando, obtenerFechaLocal } from '../../services/storage';
import { ESTATURA_MAX_CM, ESTATURA_MIN_CM, fechaISOoNull, partesFechaISO } from '../../utils/validacionAlta';
import { PESO_MAX_KG, PESO_MIN_KG } from '../../utils/entradaNumerica';
import { useCallback, useEffect, useMemo } from 'react';
import { withSequence, withSpring, withTiming } from 'react-native-reanimated';

export function useDerivadosOnboarding({ anioActual, anioInicio, anioNac, diaInicio, diaNac, edadPulseSV, escena, estaturaCm, imcProgressSV, maxAnioPermitido, mesInicio, mesNac, metricaPulseSV, minAnioPermitido, objetivo, pesoInicialKg }) {
  // ==========================================================================
  // CÁLCULOS DERIVADOS EN TIEMPO REAL
  // ==========================================================================
  // Tope del día para los +/− (sin año o mes, el de un año bisiesto y enero).
  const maxDiasMesActual = useMemo(
    () => obtenerMaxDiasMes(Number.isInteger(anioNac) ? anioNac : 2000, Number.isInteger(mesNac) && mesNac >= 1 && mesNac <= 12 ? mesNac : 1),
    [anioNac, mesNac]
  );

  const diaSeguro = Number.isInteger(diaNac) ? Math.min(diaNac, maxDiasMesActual) : null;

  // Sin recortar el día en silencio: un 31/04 se avisa al pulsar «Continuar».
  const fechaNacimientoYYYYMMDD = useMemo(
    () => fechaISOoNull({ dia: diaNac, mes: mesNac, anio: anioNac }),
    [anioNac, mesNac, diaNac]
  );

  // Spec 105 (RF-e4): la vista previa («FECHA ELEGIDA» y la edad) solo con una fecha dentro del rango del
  // paso; con 15/06/1800 o 15/06/2030, «--/--/----» y sin edad (antes 26/11/2010 · 16 AÑOS o 0 AÑOS).
  const rangoNacimiento = useMemo(
    () => ({ anioMin: minAnioPermitido, anioMax: maxAnioPermitido, hoyISO: obtenerFechaLocal() }),
    [minAnioPermitido, maxAnioPermitido]
  );
  const fechaNacimientoLegible = formatearFechaLegible(fechaNacimientoYYYYMMDD, rangoNacimiento);
  const edadCalculada = useMemo(
    () =>
      fechaEnRangoAlta(partesFechaISO(fechaNacimientoYYYYMMDD), rangoNacimiento)
        ? calcularEdadExacta(new Date(), fechaNacimientoYYYYMMDD)?.anios ?? null
        : null,
    [fechaNacimientoYYYYMMDD, rangoNacimiento]
  );

  // Pulso en vivo cuando cambia la edad calculada
  useEffect(() => {
    if (escena !== PASO_NACIMIENTO) return;
    // eslint-disable-next-line react-hooks/immutability -- valor animado de Reanimated (se modifica por diseño)
    edadPulseSV.value = withSequence(
      withTiming(1.08, { duration: 110 }),
      withSpring(1, SPRING_SNAPPY)
    );
  }, [edadCalculada, escena, edadPulseSV]);

  // Cálculo de IMC de referencia y barra proporcional en Paso 2
  const imcCalculado = useMemo(() => {
    if (typeof estaturaCm !== 'number' || typeof pesoInicialKg !== 'number') return null;
    // Spec 305 (CA-1): solo con estatura (redondeada, como se valida y guarda) y peso en rango.
    const estaturaRedondeada = Math.round(estaturaCm);
    if (estaturaRedondeada < ESTATURA_MIN_CM || estaturaRedondeada > ESTATURA_MAX_CM) return null;
    if (pesoInicialKg < PESO_MIN_KG || pesoInicialKg > PESO_MAX_KG) return null;
    const alturaM = estaturaCm / 100;
    if (!alturaM || alturaM <= 0 || !(pesoInicialKg > 0)) return null;
    const imc = Number((pesoInicialKg / (alturaM * alturaM)).toFixed(1));
    return Number.isFinite(imc) ? imc : null;
  }, [estaturaCm, pesoInicialKg]);

  // Spec 112 (D2): una sola línea neutra, sin niveles ni consejos; sin IMC no se pinta nada.
  const clasificacionImc = useMemo(
    () => (imcCalculado === null ? '' : 'Es una referencia general; no mide músculo ni grasa.'),
    [imcCalculado]
  );

  useEffect(() => {
    if (escena !== PASO_MEDIDAS) return;
    // Normalizamos entre IMC 15 y 35 para la barra viva
    const norm = imcCalculado === null ? 0.06 : Math.max(0.06, Math.min(1, (imcCalculado - 15) / 20));
    // eslint-disable-next-line react-hooks/immutability -- valor animado de Reanimated (se modifica por diseño)
    imcProgressSV.value = withSpring(norm, SPRING_SNAPPY);
    // eslint-disable-next-line react-hooks/immutability -- valor animado de Reanimated (se modifica por diseño)
    metricaPulseSV.value = withSequence(
      withTiming(1.03, { duration: 90 }),
      withSpring(1, SPRING_SNAPPY)
    );
  }, [imcCalculado, estaturaCm, pesoInicialKg, escena, imcProgressSV, metricaPulseSV]);

  // Regla única del inicio de entreno (Spec 095, B1): ni futuro, ni antes de 1950, ni antes de nacer + 5.
  const minAnioInicioPermitido = Math.max(1950, (Number.isInteger(anioNac) ? anioNac : anioActual - 90) + 5);

  const maxAnioInicioPermitido = anioActual;

  const obtenerMaxMesInicio = useCallback((anioEval) => {
    const hoy = new Date();
    const anioHoy = hoy.getFullYear();
    const mesHoy = hoy.getMonth() + 1;
    return anioEval >= anioHoy ? mesHoy : 12;
  }, []);

  const obtenerMaxDiaInicio = useCallback((anioEval, mesEval) => {
    const hoy = new Date();
    const anioHoy = hoy.getFullYear();
    const mesHoy = hoy.getMonth() + 1;
    const diaHoy = hoy.getDate();
    const maxCalendario = obtenerMaxDiasMes(anioEval, mesEval);
    if (anioEval >= anioHoy && mesEval >= mesHoy) {
      return Math.min(diaHoy, maxCalendario);
    }
    return maxCalendario;
  }, []);

  // Valores acotados solo para los +/− (`null` si el campo está vacío).
  const anioInicioSeguro = Number.isInteger(anioInicio)
    ? Math.max(minAnioInicioPermitido, Math.min(maxAnioInicioPermitido, anioInicio))
    : null;

  const maxMesInicioActual = obtenerMaxMesInicio(anioInicioSeguro ?? anioActual);

  const mesInicioSeguro = Number.isInteger(mesInicio) ? Math.max(1, Math.min(maxMesInicioActual, mesInicio)) : null;

  const maxDiaInicioActual = obtenerMaxDiaInicio(anioInicioSeguro ?? anioActual, mesInicioSeguro ?? 1);

  const diaInicioSeguro = Number.isInteger(diaInicio) ? Math.max(1, Math.min(maxDiaInicioActual, diaInicio)) : null;

  // Con los valores crudos (B1): lo que se valida y se guarda es lo escrito.
  const fechaInicioEntrenoEfectiva = useMemo(
    () => fechaISOoNull({ dia: diaInicio, mes: mesInicio, anio: anioInicio }),
    [anioInicio, mesInicio, diaInicio]
  );

  const esFechaInicioHoy = useMemo(() => {
    const hoy = new Date();
    return (
      anioInicio === hoy.getFullYear() &&
      mesInicio === hoy.getMonth() + 1 &&
      diaInicio === hoy.getDate()
    );
  }, [anioInicio, mesInicio, diaInicio]);

  const resumenTiempoEntreno = useMemo(
    () =>
      !partesFechaISO(fechaInicioEntrenoEfectiva)
        ? { anios: 0, meses: 0, dias: 0, mesesTotales: null, texto: '—' }
        : calcularTiempoEntrenando(new Date(), fechaInicioEntrenoEfectiva) || {
            anios: 0,
            meses: 0,
            dias: 0,
            mesesTotales: 0,
            texto: 'Recién iniciado',
          },
    [fechaInicioEntrenoEfectiva]
  );

  const nivelExperienciaIA = useMemo(() => {
    if (resumenTiempoEntreno.mesesTotales === null) return { nivel: '—', detalle: '' };
    const mesesTotales = resumenTiempoEntreno.mesesTotales ?? 0;
    if (mesesTotales < 6) {
      return {
        nivel: 'Principiante',
        detalle:
          'Al empezar, lo importante es la técnica y subir de forma gradual.',
      };
    }
    if (mesesTotales < 24) {
      return {
        nivel: 'Intermedio',
        detalle:
          'Ya tienes base: el volumen semanal y la proteína marcan la diferencia.',
      };
    }
    return {
      nivel: 'Avanzado',
      detalle:
        'Con experiencia, los avances vienen de planificar bien y ajustar los detalles.',
    };
  }, [resumenTiempoEntreno.mesesTotales]);

  const datosObjetivoActivo = useMemo(
    () => CATALOGO_OBJETIVOS.find((item) => item.id === objetivo) || null,
    [objetivo]
  );

  return { maxDiasMesActual, diaSeguro, fechaNacimientoYYYYMMDD, fechaNacimientoLegible, edadCalculada, imcCalculado, clasificacionImc, minAnioInicioPermitido, maxAnioInicioPermitido, obtenerMaxMesInicio, obtenerMaxDiaInicio, anioInicioSeguro, maxMesInicioActual, mesInicioSeguro, maxDiaInicioActual, diaInicioSeguro, fechaInicioEntrenoEfectiva, esFechaInicioHoy, resumenTiempoEntreno, nivelExperienciaIA, datosObjetivoActivo };
}
