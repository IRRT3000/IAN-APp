/**
 * Ajustes de los selectores, validación por paso, avance, retroceso y guardado del perfil.
 * Extraído sin cambios de OnboardingBienvenidaModal.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 */
import { Keyboard } from 'react-native';
import { SEXOS_PERFIL_VALIDOS, guardarPerfilCompletoUsuario, parsearFechaLocalYYYYMMDD } from '../../services/storage';
import { ESCENA_BIENVENIDA, ESCENA_CELEBRACION, PASO_EXPERIENCIA, PASO_NACIMIENTO, PASO_OBJETIVO, PASO_RITMO, PASO_SEXO, SPRING_SNAPPY, obtenerMaxDiasMes } from './base';
import { vibrarEjercicioCompletado, vibrarInicioPresionBorrado, vibrarSeleccionBascula, vibrarToqueComparacion } from '../../services/haptics';
import { withSequence, withSpring, withTiming } from 'react-native-reanimated';

export function useAccionesOnboarding({ asegurarRitmo, flujo, guardarMetas, modo, onMetasGuardadas, restablecerPregunta, anioInicioSeguro, anioNac, bioBannerSV, edadCalculada, escena, estaturaCm, fechaInicioEntrenoEfectiva, fechaNacimientoYYYYMMDD, guardandoRef, maxAnioInicioPermitido, maxAnioPermitido, mesInicioSeguro, mesNac, minAnioInicioPermitido, minAnioPermitido, modoEdicion, nombre, objetivo, objetivoBannerSV, obtenerMaxDiaInicio, obtenerMaxMesInicio, onCerrar, onCompletado, onPerfilActualizado, onSaltar, perfilConsolidado, pesoInicialKg, setAnioInicio, setAnioNac, setDiaInicio, setDiaNac, setErrorValidacion, setEstaturaCm, setGuardando, setMesInicio, setMesNac, setObjetivo, setPerfilConsolidado, setPesoInicialKg, setSexo, sexo, timelinePulseSV, transicionarAEscena }) {
  // ==========================================================================
  // MANEJADORES DE INTERACCIÓN Y CONTROLES TÁCTILES
  // ==========================================================================
  const seleccionarSexo = (nuevoSexo) => {
    vibrarToqueComparacion();
    setSexo(nuevoSexo);
    bioBannerSV.value = 0.88;
    bioBannerSV.value = withSpring(1, SPRING_SNAPPY);
  };

  // Defensa 2: Ajustadores de Fecha de Nacimiento con acotación sincrónica de días del mes
  const ajustarDiaNacimiento = (delta) => {
    vibrarSeleccionBascula();
    const maxD = obtenerMaxDiasMes(anioNac, mesNac);
    setDiaNac((prev) => {
      let sig = prev + delta;
      if (sig > maxD) sig = 1;
      if (sig < 1) sig = maxD;
      return sig;
    });
  };

  const ajustarMesNacimiento = (delta) => {
    vibrarSeleccionBascula();
    setMesNac((prevMes) => {
      let nuevoMes = prevMes + delta;
      if (nuevoMes > 12) nuevoMes = 1;
      if (nuevoMes < 1) nuevoMes = 12;
      const maxD = obtenerMaxDiasMes(anioNac, nuevoMes);
      setDiaNac((prevDia) => Math.min(prevDia, maxD));
      return nuevoMes;
    });
  };

  const ajustarAnioNacimiento = (delta) => {
    vibrarSeleccionBascula();
    setAnioNac((prevAnio) => {
      const nuevoAnio = Math.max(
        minAnioPermitido,
        Math.min(maxAnioPermitido, prevAnio + delta)
      );
      const maxD = obtenerMaxDiasMes(nuevoAnio, mesNac);
      setDiaNac((prevDia) => Math.min(prevDia, maxD));
      return nuevoAnio;
    });
  };

  const ajustarEstatura = (delta) => {
    vibrarSeleccionBascula();
    setEstaturaCm((prev) => Math.max(120, Math.min(230, prev + delta)));
  };

  const ajustarPesoInicial = (delta) => {
    vibrarSeleccionBascula();
    setPesoInicialKg((prev) => {
      const sig = Number((prev + delta).toFixed(1));
      return Math.max(30.0, Math.min(250.0, sig));
    });
  };

  const dispararPulsoTimeline = () => {
    timelinePulseSV.value = withSequence(
      withTiming(1.03, { duration: 95 }),
      withSpring(1, SPRING_SNAPPY)
    );
  };

  const seleccionarEmpeceHoy = () => {
    vibrarToqueComparacion();
    const hoy = new Date();
    setAnioInicio(hoy.getFullYear());
    setMesInicio(hoy.getMonth() + 1);
    setDiaInicio(hoy.getDate());
    dispararPulsoTimeline();
  };

  const ajustarDiaInicio = (delta) => {
    vibrarSeleccionBascula();
    const maxD = obtenerMaxDiaInicio(anioInicioSeguro, mesInicioSeguro);
    setDiaInicio((prev) => {
      const baseDia = Math.min(prev, maxD);
      let sig = baseDia + delta;
      if (sig > maxD) sig = 1;
      if (sig < 1) sig = maxD;
      return sig;
    });
    dispararPulsoTimeline();
  };

  const ajustarMesInicio = (delta) => {
    vibrarSeleccionBascula();
    const maxM = obtenerMaxMesInicio(anioInicioSeguro);
    setMesInicio((prevMes) => {
      const baseMes = Math.min(prevMes, maxM);
      let nuevoMes = baseMes + delta;
      if (nuevoMes > maxM) nuevoMes = 1;
      if (nuevoMes < 1) nuevoMes = maxM;
      const maxD = obtenerMaxDiaInicio(anioInicioSeguro, nuevoMes);
      setDiaInicio((prevDia) => Math.min(prevDia, maxD));
      return nuevoMes;
    });
    dispararPulsoTimeline();
  };

  const ajustarAnioInicio = (delta) => {
    vibrarSeleccionBascula();
    setAnioInicio((prevAnio) => {
      const nuevoAnio = Math.max(
        minAnioInicioPermitido,
        Math.min(maxAnioInicioPermitido, prevAnio + delta)
      );
      const maxM = obtenerMaxMesInicio(nuevoAnio);
      const mesAcotado = Math.min(mesInicioSeguro, maxM);
      setMesInicio(mesAcotado);
      const maxD = obtenerMaxDiaInicio(nuevoAnio, mesAcotado);
      setDiaInicio((prevDia) => Math.min(prevDia, maxD));
      return nuevoAnio;
    });
    dispararPulsoTimeline();
  };

  const seleccionarObjetivo = (nuevoObj) => {
    vibrarToqueComparacion();
    setObjetivo(nuevoObj);
    objetivoBannerSV.value = 0.9;
    objetivoBannerSV.value = withSpring(1, SPRING_SNAPPY);
  };

  // ==========================================================================
  // NAVEGACIÓN ENTRE PASOS Y GUARDADO CONSOLIDADO
  // ==========================================================================
  const validarPasoActual = () => {
    if (escena === PASO_SEXO) {
      if (!SEXOS_PERFIL_VALIDOS.includes(sexo)) {
        setErrorValidacion('Elige tu sexo para poder calcular tus calorías.');
        vibrarInicioPresionBorrado();
        return false;
      }
    }
    if (escena === PASO_NACIMIENTO) {
      if (edadCalculada === null || edadCalculada < 10 || edadCalculada > 100) {
        setErrorValidacion('Revisa tu fecha de nacimiento (debes tener entre 10 y 100 años).');
        vibrarInicioPresionBorrado();
        return false;
      }
    }
    if (escena === PASO_EXPERIENCIA) {
      const hoy = new Date();
      const hoyISO = `${String(hoy.getFullYear()).padStart(4, '0')}-${String(
        hoy.getMonth() + 1
      ).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
      const parsedIni = parsearFechaLocalYYYYMMDD(fechaInicioEntrenoEfectiva);
      if (!parsedIni || parsedIni.iso > hoyISO) {
        setErrorValidacion(
          'La fecha de inicio de entrenamiento no puede ser posterior al día de hoy.'
        );
        vibrarInicioPresionBorrado();
        return false;
      }
    }
    setErrorValidacion('');
    return true;
  };

  // Spec 069: el orden de los pasos sale de `flujo` (pasosDelFlujo), que depende del modo y del objetivo.
  const indiceActual = flujo.indexOf(escena);
  const anuncioDe = (destino) => `Paso ${flujo.indexOf(destino) + 1} de ${flujo.length}`;
  const irA = (destino, direccion) => transicionarAEscena(destino, direccion, anuncioDe(destino));
  const irAlSiguiente = () => {
    const siguiente = flujo[indiceActual + 1];
    if (siguiente === PASO_RITMO) asegurarRitmo();
    vibrarInicioPresionBorrado();
    irA(siguiente, 1);
  };

  /** Guarda los 6 datos del perfil (como antes de la Spec 069). Lanza si no se pudo. */
  const guardarPerfilBase = async () => {
    const nombreSanitizado = String(nombre || '')
      .replace(/[\r\n]+/g, ' ')
      .trim()
      .slice(0, 40);
    const alturaRedondeada = Math.round(estaturaCm);
    const pesoRedondeado = Number(pesoInicialKg.toFixed(1));

    const payloadPerfil = {
      nombre: nombreSanitizado,
      sexo,
      fechaNacimiento: fechaNacimientoYYYYMMDD,
      alturaCm: alturaRedondeada,
      estaturaCm: alturaRedondeada,
      pesoKgBase: pesoRedondeado,
      pesoInicialKg: pesoRedondeado,
      fechaInicioEntreno: fechaInicioEntrenoEfectiva,
      objetivo,
      onboardingCompletado: true,
    };

    const perfilGuardado = await guardarPerfilCompletoUsuario(payloadPerfil);
    // guardarPerfilCompletoUsuario no lanza: ante un fallo devuelve el perfil por defecto (Spec 069).
    if (perfilGuardado?.onboardingCompletado !== true) throw new Error('No se pudo guardar el perfil.');
    setPerfilConsolidado(perfilGuardado);
    onPerfilActualizado?.(perfilGuardado);
  };

  const conCandado = async (accion, mensajeError) => {
    // Defensa 8: bloqueo síncrono contra doble tap
    if (guardandoRef.current) return;
    guardandoRef.current = true;
    setGuardando(true);
    setErrorValidacion('');
    Keyboard.dismiss();
    let terminado = false;
    try {
      terminado = await accion();
    } catch {
      setErrorValidacion(mensajeError);
    } finally {
      // Tras la celebración no se vuelve a guardar: el candado solo se suelta si se sigue en el asistente.
      if (!terminado) guardandoRef.current = false;
      setGuardando(false);
    }
  };

  const handleAvanzarPaso = async () => {
    if (escena === ESCENA_BIENVENIDA) {
      vibrarToqueComparacion();
      irA(flujo[0], 1);
      return;
    }

    if (!validarPasoActual()) return;

    const esUltimo = indiceActual === flujo.length - 1;

    // El perfil se guarda al pasar «Objetivo», también en el primer onboarding:
    // salir a mitad de las preguntas de metas no pierde nada.
    if (escena === PASO_OBJETIVO && modo !== 'metas') {
      await conCandado(async () => {
        await guardarPerfilBase();
        if (esUltimo) {
          await vibrarEjercicioCompletado();
          transicionarAEscena(ESCENA_CELEBRACION, 1);
          return true;
        }
        irAlSiguiente();
        return false;
      }, 'No se pudo guardar el perfil. Inténtalo de nuevo.');
      return;
    }

    if (esUltimo) {
      await conCandado(async () => {
        const perfil = await guardarMetas((guardado) => {
          setPerfilConsolidado(guardado);
          onPerfilActualizado?.(guardado);
        });
        onMetasGuardadas?.();
        await vibrarEjercicioCompletado();
        if (modo === 'metas') {
          onCompletado?.(perfil);
        } else {
          transicionarAEscena(ESCENA_CELEBRACION, 1);
        }
        return true;
      }, 'No se pudieron guardar tus metas. Inténtalo de nuevo.');
      return;
    }

    irAlSiguiente();
  };

  /** «Saltar» en una pregunta de metas: se queda el valor por defecto y se pasa a la siguiente. */
  const saltarPregunta = () => {
    vibrarSeleccionBascula();
    restablecerPregunta(escena);
    irAlSiguiente();
  };

  const handleRetrocederPaso = () => {
    if (indiceActual <= 0) {
      if (!modoEdicion && modo !== 'metas') {
        vibrarInicioPresionBorrado();
        transicionarAEscena(ESCENA_BIENVENIDA, -1);
      } else if (onCerrar) {
        vibrarInicioPresionBorrado();
        Keyboard.dismiss();
        onCerrar();
      }
      return;
    }
    vibrarInicioPresionBorrado();
    irA(flujo[indiceActual - 1], -1);
  };

  // Spec 050 (RF-3): cierra el onboarding sin completar el perfil. Spec 093: con `onSaltar`, App
  // guarda la marca «saltado» (sin datos inventados) para no volver a abrir la bienvenida.
  const saltarOnboarding = () => {
    if (modoEdicion || !onCerrar) return;
    vibrarSeleccionBascula();
    Keyboard.dismiss();
    if (onSaltar) onSaltar();
    else onCerrar();
  };

  const handleFinalizarCelebracion = () => {
    vibrarToqueComparacion();
    const nombreSanitizado = String(nombre || '')
      .replace(/[\r\n]+/g, ' ')
      .trim()
      .slice(0, 40);
    const alturaRedondeada = Math.round(estaturaCm);
    const pesoRedondeado = Number(pesoInicialKg.toFixed(1));

    const perfilFinal = perfilConsolidado || {
      nombre: nombreSanitizado,
      sexo,
      fechaNacimiento: fechaNacimientoYYYYMMDD,
      alturaCm: alturaRedondeada,
      estaturaCm: alturaRedondeada,
      pesoKgBase: pesoRedondeado,
      pesoInicialKg: pesoRedondeado,
      fechaInicioEntreno: fechaInicioEntrenoEfectiva,
      objetivo,
      onboardingCompletado: true,
    };
    onCompletado?.(perfilFinal);
  };

  return { seleccionarSexo, ajustarDiaNacimiento, ajustarMesNacimiento, ajustarAnioNacimiento, ajustarEstatura, ajustarPesoInicial, dispararPulsoTimeline, seleccionarEmpeceHoy, ajustarDiaInicio, ajustarMesInicio, ajustarAnioInicio, seleccionarObjetivo, validarPasoActual, handleAvanzarPaso, handleRetrocederPaso, saltarOnboarding, saltarPregunta, handleFinalizarCelebracion };
}
