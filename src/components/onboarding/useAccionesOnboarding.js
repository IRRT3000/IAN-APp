/**
 * Ajustes de los selectores, validación por paso, avance, retroceso y guardado del perfil.
 * Extraído de OnboardingBienvenidaModal.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 * Spec 095: los campos se teclean (`cambiarCampo`) y los +/− parten de una referencia si están
 * vacíos; la validación usa los valores crudos (`utils/validacionAlta`).
 */
import { Keyboard, Platform } from 'react-native';
import { OBJETIVOS_PERFIL_VALIDOS, SEXOS_PERFIL_VALIDOS, calcularEdadExacta, calcularTiempoEntrenando, cargarCambiosFisicos, guardarCambioFisico, guardarPerfilCompletoUsuario } from '../../services/storage';
import { obtenerEstadoHoraInicial } from '../cambioFisico/base';
import { formatearHora24DeValores } from '../../utils/formatoHora';
import { guardarPesoObjetivo } from '../../services/preferenciaPesoObjetivo';
import { cargarMetaCuenta, guardarMetaSemanal } from '../../services/preferenciaMetaSemanal';
import { ESCENA_BIENVENIDA, ESCENA_CELEBRACION, PASO_ACTIVIDAD, PASO_DIAS, PASO_EXPERIENCIA, PASO_MEDIDAS, PASO_NACIMIENTO, PASO_OBJETIVO, PASO_RITMO, PASO_SEXO, SPRING_SNAPPY, obtenerMaxDiasMes, pasosDelFlujo } from './base';
import { AREAS_SALUD, TODAS_LAS_AREAS, cargarAreas, guardarAreas } from '../../services/preferenciaAreas';
import { mostrarAlerta } from '../../utils/alertUtils';
import { vibrarEjercicioCompletado, vibrarInicioPresionBorrado, vibrarSeleccionBascula, vibrarToqueComparacion } from '../../services/haptics';
import { withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { anunciarError } from '../../utils/accesibilidad';
import { PESO_MAX_KG, PESO_MIN_KG } from '../../utils/entradaNumerica';
import { obtenerFechaLocal } from '../../utils/dateUtilsLocal';
import { NIVEL_ACTIVIDAD_POR_DEFECTO } from '../../utils/metaNutricional';
import { validarEdadAlta, validarFechaAlta, validarMedidasAlta } from '../../utils/validacionAlta';

// Referencias de los +/− con el campo vacío (Spec 095, M5).
export const REFERENCIA_ESTATURA_CM = 170;
export const REFERENCIA_PESO_KG = 70;
// Spec 144: con el año vacío, el primer +/− pone el año de alguien de 40 años (antes 30).
export const EDAD_REFERENCIA = 40;

const MENSAJE_PESO_OBJETIVO = 'No se pudo guardar el peso objetivo. Inténtalo de nuevo o déjalo vacío.';
const MENSAJE_INICIO_TRAS_NACER = 'El inicio de entreno debe ser al menos 5 años después de nacer.';

// Orden de los campos de cada paso (para enfocar el primero con error).
const CAMPOS_POR_PASO = {
  [PASO_NACIMIENTO]: ['diaNac', 'mesNac', 'anioNac'],
  [PASO_MEDIDAS]: ['estaturaCm', 'pesoInicialKg', 'pesoObjetivoKg'],
  [PASO_EXPERIENCIA]: ['diaInicio', 'mesInicio', 'anioInicio'],
};

const conClaves = (errores, mapa) =>
  Object.keys(errores).reduce((acc, clave) => (errores[clave] ? { ...acc, [mapa[clave]]: true } : acc), {});

const sanitizarNombre = (nombre) =>
  String(nombre || '')
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, 40);

const esNumero = (n) => typeof n === 'number' && Number.isFinite(n);
const redondear1 = (kg) => (esNumero(kg) ? Number(kg.toFixed(1)) : null);
const redondearEntero = (n) => (esNumero(n) ? Math.round(n) : null);
const mesValido = (m) => (Number.isInteger(m) && m >= 1 && m <= 12 ? m : 1);

export function useAccionesOnboarding({ hayBorrador = false, reanudarBorrador, borrarBorrador, areasPreviasRef = { current: null }, diasPreviosRef = { current: null }, diasElegidos = false, sinEntreno = false, setSinEntreno, setPreferenciaProteina, setDiasEntrenoSemana, setDiasElegidos, altaNueva, metasPendientes = false, metasRespondidasPrevias, diasEntrenoSemana, diasPorDefecto, nivelActividad, asegurarRitmo, flujo, guardarMetas, modo, onCambioFisicoActualizado, onMetasGuardadas, restablecerPregunta, anioActual, anioInicio, anioInicioSeguro, anioNac, bioBannerSV, diaInicio, diaNac, escena, estaturaCm, fechaInicioEntrenoEfectiva, fechaNacimientoYYYYMMDD, guardandoRef, maxAnioInicioPermitido, maxAnioPermitido, mesInicio, mesInicioSeguro, mesNac, minAnioInicioPermitido, minAnioPermitido, modoEdicion, mostrarPesoObjetivo, nombre, objetivo, objetivoBannerSV, obtenerMaxDiaInicio, obtenerMaxMesInicio, onCerrar, onCerrarSinGuardar, onCompletado, onPerfilActualizado, onSaltar, perfilConsolidado, pesoInicialKg, pesoPerfilInicial, pesoObjetivoKg, refsCampos, setAnioInicio, setAnioNac, setDiaInicio, setDiaNac, setErrorValidacion, setErroresCampos, setEstaturaCm, setGuardando, setMesInicio, setMesNac, setObjetivo, setPerfilConsolidado, setPesoInicialKg, setPesoObjetivoKg, setSexo, sexo, timelinePulseSV, transicionarAEscena }) {
  const anioHoy = () => new Date().getFullYear();
  const anioReferenciaNac = () => (Number.isInteger(anioActual) ? anioActual : anioHoy()) - EDAD_REFERENCIA;

  // Spec 105 (RF-e3): corregir un campo quita también el aviso general rojo del paso.
  const limpiarAvisoPaso = () => setErrorValidacion('');

  // Spec 095 (RF-4): al escribir (o con un +/−) el campo deja de estar marcado como inválido.
  const limpiarError = (clave) => {
    limpiarAvisoPaso();
    setErroresCampos((prev) => {
      if (!prev || !prev[clave]) return prev;
      const { [clave]: _quitado, ...resto } = prev;
      return resto;
    });
  };

  const SETTERS = {
    diaNac: setDiaNac,
    mesNac: setMesNac,
    anioNac: setAnioNac,
    estaturaCm: setEstaturaCm,
    pesoInicialKg: setPesoInicialKg,
    pesoObjetivoKg: setPesoObjetivoKg,
    diaInicio: setDiaInicio,
    mesInicio: setMesInicio,
    anioInicio: setAnioInicio,
  };

  /** Valor tecleado en un campo (número o `null`); no se corrige en silencio. */
  // Spec 123: `areasPreviasRef` (de useEstadoOnboarding) guarda la promesa con las áreas de antes de «No entreno».
  const avisarErrorAreas = () =>
    mostrarAlerta('Error', 'No se pudieron guardar las áreas del día. Puedes cambiarlas en Configuración.');

  // Spec 123 (re-revisión): elegir una fecha tras «No entreno» deshace el atajo (vuelven las áreas de antes).
  const deshacerSinEntreno = () => {
    if (!sinEntreno || typeof setSinEntreno !== 'function') return;
    setSinEntreno(false);
    // Spec 126 (RF-6): vuelven los días y «elegidos» de antes de «No entreno» (en la primera alta, sin
    // preselección: Spec 105 RF-e2).
    const previos = diasPreviosRef.current;
    diasPreviosRef.current = null;
    if (previos) {
      setDiasEntrenoSemana?.(previos.dias);
      setDiasElegidos?.(previos.elegidos);
    }
    const previas = areasPreviasRef.current ?? Promise.resolve([...TODAS_LAS_AREAS]);
    areasPreviasRef.current = null;
    previas
      .catch(() => [...TODAS_LAS_AREAS])
      .then((lista) => guardarAreas(lista))
      .catch(avisarErrorAreas);
  };

  const cambiarCampo = (clave, valor) => {
    const setter = SETTERS[clave];
    if (typeof setter !== 'function') return;
    if (clave === 'diaInicio' || clave === 'mesInicio' || clave === 'anioInicio') deshacerSinEntreno();
    setter(valor);
    limpiarError(clave);
  };

  // ==========================================================================
  // MANEJADORES DE INTERACCIÓN Y CONTROLES TÁCTILES
  // ==========================================================================
  const seleccionarSexo = (nuevoSexo) => {
    vibrarToqueComparacion();
    setSexo(nuevoSexo);
    // Spec 303 (CA-4): elegir una opción quita el aviso «Elige tu sexo…».
    limpiarAvisoPaso();
    bioBannerSV.value = 0.88;
    bioBannerSV.value = withSpring(1, SPRING_SNAPPY);
  };

  // Ajustadores de la fecha de nacimiento: con el campo vacío, el primer toque pone la referencia.
  const ajustarDiaNacimiento = (delta) => {
    vibrarSeleccionBascula();
    const maxD = obtenerMaxDiasMes(Number.isInteger(anioNac) ? anioNac : anioReferenciaNac(), mesValido(mesNac));
    setDiaNac((prev) => {
      if (!Number.isInteger(prev)) return 1;
      let sig = prev + delta;
      if (sig > maxD) sig = 1;
      if (sig < 1) sig = maxD;
      return sig;
    });
    limpiarError('diaNac');
  };

  const ajustarMesNacimiento = (delta) => {
    vibrarSeleccionBascula();
    setMesNac((prevMes) => {
      if (!Number.isInteger(prevMes)) return 1;
      let nuevoMes = prevMes + delta;
      if (nuevoMes > 12) nuevoMes = 1;
      if (nuevoMes < 1) nuevoMes = 12;
      return nuevoMes;
    });
    limpiarError('mesNac');
  };

  const ajustarAnioNacimiento = (delta) => {
    vibrarSeleccionBascula();
    setAnioNac((prevAnio) => {
      if (!Number.isInteger(prevAnio)) return anioReferenciaNac();
      return Math.max(minAnioPermitido, Math.min(maxAnioPermitido, prevAnio + delta));
    });
    limpiarError('anioNac');
  };

  const ajustarEstatura = (delta) => {
    vibrarSeleccionBascula();
    setEstaturaCm((prev) => {
      if (!esNumero(prev)) return REFERENCIA_ESTATURA_CM;
      return Math.max(120, Math.min(230, Math.round(prev) + delta));
    });
    limpiarError('estaturaCm');
  };

  const ajustarPesoInicial = (delta) => {
    vibrarSeleccionBascula();
    setPesoInicialKg((prev) => {
      if (!esNumero(prev)) return REFERENCIA_PESO_KG;
      const sig = Number((prev + delta).toFixed(1));
      return Math.max(PESO_MIN_KG, Math.min(PESO_MAX_KG, sig));
    });
    limpiarError('pesoInicialKg');
  };

  const dispararPulsoTimeline = () => {
    timelinePulseSV.value = withSequence(
      withTiming(1.03, { duration: 95 }),
      withSpring(1, SPRING_SNAPPY)
    );
  };

  // Fecha local de hoy en los tres campos (getters locales, nunca UTC).
  const fijarInicioHoy = () => {
    const hoy = new Date();
    setAnioInicio(hoy.getFullYear());
    setMesInicio(hoy.getMonth() + 1);
    setDiaInicio(hoy.getDate());
    limpiarError('diaInicio');
    limpiarError('mesInicio');
    limpiarError('anioInicio');
  };

  const seleccionarEmpeceHoy = () => {
    vibrarToqueComparacion();
    deshacerSinEntreno();
    fijarInicioHoy();
    dispararPulsoTimeline();
  };

  /**
   * Spec 123 (RF-5, B1/B2): «No entreno: solo quiero cuidar mi salud». La fecha queda en hoy (como «Empecé
   * hoy», nunca `null`), se aplica el atajo de salud, la proteína queda automática y se avanza. El paso de
   * proteína sale del flujo, así el «Paso x de n» se calcula ya con n − 1.
   */
  const seleccionarNoEntreno = () => {
    vibrarToqueComparacion();
    fijarInicioHoy();
    if (typeof setSinEntreno === 'function') setSinEntreno(true);
    if (typeof setPreferenciaProteina === 'function') setPreferenciaProteina('auto');
    // Spec 126 (RF-6): sin entreno no se pregunta cuántos días; se guardan 0 (la meta semanal no se toca).
    // Lo de antes se guarda una sola vez (un segundo toque no pisaría los días de antes con el 0).
    if (!sinEntreno) diasPreviosRef.current = { dias: diasEntrenoSemana, elegidos: diasElegidos };
    setDiasEntrenoSemana?.(0);
    setDiasElegidos?.(false);
    // Primero se leen las áreas de antes (para poder deshacer) y luego se guarda el atajo, en ese orden.
    const previas = areasPreviasRef.current ?? cargarAreas();
    areasPreviasRef.current = previas;
    previas
      .catch(() => null)
      .then(() => guardarAreas([...AREAS_SALUD]))
      .catch(avisarErrorAreas);
    // Spec 126 (RF-6): el flujo sin entreno ya no tiene ni proteína ni días; el «Paso x de n» sale de él.
    const flujoSinEntreno = pasosDelFlujo({ modo, modoEdicion, objetivo, sinEntreno: true, conExperiencia: modo === 'metas' && metasPendientes });
    const siguiente = flujoSinEntreno[flujoSinEntreno.indexOf(escena) + 1];
    if (siguiente === undefined) return;
    vibrarInicioPresionBorrado();
    transicionarAEscena(siguiente, 1, `Paso ${flujoSinEntreno.indexOf(siguiente) + 1}`);
  };

  // Ajustadores del inicio de entreno: con el campo vacío, el primer toque pone el de hoy.
  const ajustarDiaInicio = (delta) => {
    vibrarSeleccionBascula();
    deshacerSinEntreno();
    const hoy = new Date();
    const maxD = obtenerMaxDiaInicio(anioInicioSeguro ?? hoy.getFullYear(), mesInicioSeguro ?? hoy.getMonth() + 1);
    setDiaInicio((prev) => {
      if (!Number.isInteger(prev)) return Math.min(hoy.getDate(), maxD);
      const baseDia = Math.min(prev, maxD);
      let sig = baseDia + delta;
      if (sig > maxD) sig = 1;
      if (sig < 1) sig = maxD;
      return sig;
    });
    limpiarError('diaInicio');
    dispararPulsoTimeline();
  };

  const ajustarMesInicio = (delta) => {
    vibrarSeleccionBascula();
    deshacerSinEntreno();
    const hoy = new Date();
    const anioBase = anioInicioSeguro ?? hoy.getFullYear();
    const maxM = obtenerMaxMesInicio(anioBase);
    setMesInicio((prevMes) => {
      if (!Number.isInteger(prevMes)) return Math.min(hoy.getMonth() + 1, maxM);
      const baseMes = Math.min(prevMes, maxM);
      let nuevoMes = baseMes + delta;
      if (nuevoMes > maxM) nuevoMes = 1;
      if (nuevoMes < 1) nuevoMes = maxM;
      const maxD = obtenerMaxDiaInicio(anioBase, nuevoMes);
      setDiaInicio((prevDia) => (Number.isInteger(prevDia) ? Math.min(prevDia, maxD) : prevDia));
      return nuevoMes;
    });
    limpiarError('mesInicio');
    dispararPulsoTimeline();
  };

  const ajustarAnioInicio = (delta) => {
    vibrarSeleccionBascula();
    deshacerSinEntreno();
    setAnioInicio((prevAnio) => {
      const nuevoAnio = Number.isInteger(prevAnio)
        ? Math.max(minAnioInicioPermitido, Math.min(maxAnioInicioPermitido, prevAnio + delta))
        : anioHoy();
      if (Number.isInteger(mesInicioSeguro)) {
        const mesAcotado = Math.min(mesInicioSeguro, obtenerMaxMesInicio(nuevoAnio));
        setMesInicio(mesAcotado);
        const maxD = obtenerMaxDiaInicio(nuevoAnio, mesAcotado);
        setDiaInicio((prevDia) => (Number.isInteger(prevDia) ? Math.min(prevDia, maxD) : prevDia));
      }
      return nuevoAnio;
    });
    limpiarError('anioInicio');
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
  /** En la web, el foco va al primer campo con error (Spec 095, M6). */
  const enfocarPrimerInvalido = (errores) => {
    if (Platform.OS !== 'web') return;
    const orden = CAMPOS_POR_PASO[escena] || [];
    const clave = orden.find((c) => errores[c]);
    const nodo = clave ? refsCampos?.current?.[clave] : null;
    if (nodo && typeof nodo.focus === 'function') nodo.focus();
  };

  /** Muestra el aviso, marca los campos y lo anuncia una sola vez (sin región viva). */
  const fallar = (mensaje, errores = {}) => {
    setErrorValidacion(mensaje);
    setErroresCampos(errores);
    anunciarError(mensaje);
    vibrarInicioPresionBorrado();
    enfocarPrimerInvalido(errores);
    return false;
  };

  // Spec 305 (CA-3): al salir de la estatura o de un peso con texto, su aviso de rango sale ya. Los otros
  // dos campos se validan con valores de referencia para que el mensaje sea solo el del campo dejado.
  const validarCampoMedidas = (campo) => {
    const valores = { estaturaCm, pesoInicialKg, pesoObjetivoKg };
    if (valores[campo] === null || valores[campo] === undefined) return;
    const medidas = validarMedidasAlta({
      estaturaCm: campo === 'estaturaCm' ? redondearEntero(estaturaCm) ?? estaturaCm : REFERENCIA_ESTATURA_CM,
      pesoKg: campo === 'pesoInicialKg' ? pesoInicialKg : REFERENCIA_PESO_KG,
      pesoObjetivoKg: campo === 'pesoObjetivoKg' ? pesoObjetivoKg : null,
    });
    if (!medidas.mensaje) return;
    setErrorValidacion(medidas.mensaje);
    setErroresCampos((prev) => ({ ...prev, [campo]: true }));
    anunciarError(medidas.mensaje);
  };

  const validarPasoActual = () => {
    const hoyISO = obtenerFechaLocal();
    if (escena === PASO_SEXO && !SEXOS_PERFIL_VALIDOS.includes(sexo)) {
      return fallar('Elige tu sexo para poder calcular tus calorías.');
    }
    if (escena === PASO_NACIMIENTO) {
      const campos = { dia: diaNac, mes: mesNac, anio: anioNac };
      const mapa = { dia: 'diaNac', mes: 'mesNac', anio: 'anioNac' };
      const fecha = validarFechaAlta(campos, { anioMin: minAnioPermitido, anioMax: maxAnioPermitido, hoyISO, nombre: 'nacimiento' });
      if (fecha.mensaje) return fallar(fecha.mensaje, conClaves(fecha.errores, mapa));
      const edad = validarEdadAlta(campos, hoyISO);
      if (edad.mensaje) return fallar(edad.mensaje, conClaves(edad.errores, mapa));
    }
    if (escena === PASO_MEDIDAS) {
      const medidas = validarMedidasAlta({
        // Spec 277 (CA-7): la estatura admite un decimal; se valida redondeada, como se guarda.
        estaturaCm: redondearEntero(estaturaCm) ?? estaturaCm,
        pesoKg: pesoInicialKg,
        pesoObjetivoKg: mostrarPesoObjetivo ? pesoObjetivoKg : null,
      });
      if (medidas.mensaje) {
        const mapa = { estaturaCm: 'estaturaCm', pesoKg: 'pesoInicialKg', pesoObjetivoKg: 'pesoObjetivoKg' };
        return fallar(medidas.mensaje, conClaves(medidas.errores, mapa));
      }
    }
    if (escena === PASO_EXPERIENCIA) {
      // Regla única (B1): ni futuro, ni antes de 1950, ni antes del año de nacimiento + 5.
      const limitaNacimiento = Number.isInteger(anioNac) && anioNac + 5 > 1950;
      const inicio = validarFechaAlta(
        { dia: diaInicio, mes: mesInicio, anio: anioInicio },
        {
          anioMin: minAnioInicioPermitido,
          anioMax: maxAnioInicioPermitido,
          hoyISO,
          nombre: 'inicio',
          mensajeAnioMin: limitaNacimiento ? MENSAJE_INICIO_TRAS_NACER : undefined,
        }
      );
      if (inicio.mensaje) {
        return fallar(inicio.mensaje, conClaves(inicio.errores, { dia: 'diaInicio', mes: 'mesInicio', anio: 'anioInicio' }));
      }
    }
    if (escena === PASO_OBJETIVO && !OBJETIVOS_PERFIL_VALIDOS.includes(objetivo)) {
      return fallar('Elige tu objetivo para calcular tu meta.');
    }
    // Spec 105 (RF-e2): en el primer alta actividad y días empiezan sin elegir y son obligatorios.
    if (escena === PASO_ACTIVIDAD && !nivelActividad) return fallar('Elige una opción para seguir.');
    if (escena === PASO_DIAS && !Number.isInteger(diasEntrenoSemana)) return fallar('Elige una opción para seguir.');
    setErrorValidacion('');
    setErroresCampos({});
    return true;
  };

  // Spec 069: el orden de los pasos sale de `flujo` (pasosDelFlujo), que depende del modo y del objetivo.
  const indiceActual = flujo.indexOf(escena);
  // Spec 172 (CA-2): sin el total, que cambia según las respuestas.
  const anuncioDe = (destino) => `Paso ${flujo.indexOf(destino) + 1}`;
  const irA = (destino, direccion) => transicionarAEscena(destino, direccion, anuncioDe(destino));
  const irAlSiguiente = () => {
    const siguiente = flujo[indiceActual + 1];
    if (siguiente === PASO_RITMO) asegurarRitmo();
    vibrarInicioPresionBorrado();
    irA(siguiente, 1);
  };

  /** Guarda los 6 datos del perfil (como antes de la Spec 069). Lanza si no se pudo. */
  // Spec 249: sin el paso de experiencia (alta corta), el inicio de entreno es hoy.
  const fechaInicioGuardada = flujo.includes(PASO_EXPERIENCIA) ? fechaInicioEntrenoEfectiva : obtenerFechaLocal();

  const guardarPerfilBase = async () => {
    // Spec 095 (revisión): nunca se guarda un perfil con datos vacíos; si no, el guardado rellenaría valores inventados.
    const faltaDato = [sexo, fechaNacimientoYYYYMMDD, estaturaCm, pesoInicialKg, fechaInicioGuardada, objetivo].some(
      (v) => v === null || v === undefined || v === ''
    );
    if (faltaDato) throw new Error('Faltan datos del perfil.');
    const nombreSanitizado = sanitizarNombre(nombre);
    const alturaRedondeada = redondearEntero(estaturaCm);
    const pesoRedondeado = redondear1(pesoInicialKg);
    // Spec 283 (CA-5): en «Editar perfil» el campo es «Peso de hoy»: el peso del alta no cambia, y sin tocar
    // el campo tampoco el actual.
    const enEdicion = modoEdicion && !altaNueva;
    const pesoSinTocar = enEdicion && redondear1(pesoPerfilInicial) === pesoRedondeado;

    // Spec 095 (RF-6, M1): primero el peso objetivo (si lo hay); si falla, no se guarda nada.
    if (mostrarPesoObjetivo && typeof pesoObjetivoKg === 'number') {
      try {
        await guardarPesoObjetivo(pesoObjetivoKg);
      } catch {
        const error = new Error(MENSAJE_PESO_OBJETIVO);
        error.mensajeUsuario = MENSAJE_PESO_OBJETIVO;
        throw error;
      }
    }

    const payloadPerfil = {
      nombre: nombreSanitizado,
      sexo,
      fechaNacimiento: fechaNacimientoYYYYMMDD,
      alturaCm: alturaRedondeada,
      estaturaCm: alturaRedondeada,
      ...(enEdicion
        ? (pesoSinTocar ? { actualizarPesoActual: false } : { pesoKgActual: pesoRedondeado })
        : { pesoKgBase: pesoRedondeado, pesoInicialKg: pesoRedondeado }),
      fechaInicioEntreno: fechaInicioGuardada,
      objetivo,
      onboardingCompletado: true,
      // Spec 105 (105e.2): este guardado ya marca el perfil como completo, antes de las preguntas de metas.
      // En un alta nueva no se deja `null` en actividad y días (la app calcularía con otro factor si el alta
      // se cierra aquí): se guardan los valores por defecto del asistente, y el resumen guarda lo elegido.
      // En edición se conserva lo guardado (no cambia el cálculo de un perfil existente).
      ...(altaNueva
        ? {
            nivelActividad: nivelActividad || NIVEL_ACTIVIDAD_POR_DEFECTO,
            diasEntrenoSemana: Number.isInteger(diasEntrenoSemana) ? diasEntrenoSemana : diasPorDefecto,
            // Spec 187: hasta guardar las metas, Inicio invita a terminarlas.
            metasPendientes: true,
          }
        : {}),
    };

    const perfilGuardado = await guardarPerfilCompletoUsuario(payloadPerfil);
    // guardarPerfilCompletoUsuario no lanza: ante un fallo devuelve el perfil por defecto (Spec 069).
    if (perfilGuardado?.onboardingCompletado !== true) throw new Error('No se pudo guardar el perfil.');
    setPerfilConsolidado(perfilGuardado);
    onPerfilActualizado?.(perfilGuardado);
    if (altaNueva) await registrarPesoDelAlta(perfilGuardado, pesoRedondeado);
  };

  /**
   * Spec 135 (D3): en el alta nueva, el peso del alta se anota como el peso de hoy (punto de partida de la
   * gráfica y de la revisión semanal), salvo que ya haya un peso de hoy. Nunca bloquea el alta.
   */
  const registrarPesoDelAlta = async (perfilGuardado, pesoKg) => {
    if (!Number.isFinite(pesoKg) || pesoKg < PESO_MIN_KG || pesoKg > PESO_MAX_KG) return;
    try {
      const hoy = obtenerFechaLocal();
      const registros = await cargarCambiosFisicos();
      const hayPesoDeHoy = (Array.isArray(registros) ? registros : []).some(
        (r) => r?.fecha === hoy && Number(r?.pesoKg) > 0
      );
      if (hayPesoDeHoy) return;
      const ahora = new Date();
      const estadoHora = obtenerEstadoHoraInicial(ahora);
      const edad = calcularEdadExacta(ahora, perfilGuardado.fechaNacimiento);
      const antiguedad = calcularTiempoEntrenando(ahora, perfilGuardado.fechaInicioEntreno);
      const alturaCm = Number(perfilGuardado.alturaCm ?? perfilGuardado.estaturaCm);
      const lista = await guardarCambioFisico({
        soloPeso: true,
        fecha: hoy,
        hora12h: formatearHora24DeValores(estadoHora.hora, estadoHora.minutos),
        // Spec 205: el alta no pregunta el momento; no se supone «En ayunas» por la hora.
        momentoDia: '',
        pesoKg,
        alturaCm: Number.isFinite(alturaCm) && alturaCm > 0 ? alturaCm : null,
        edadExacta: edad?.anios ?? null,
        fechaNacimiento: edad?.fechaNacimientoISO ?? null,
        fechaInicioEntreno: antiguedad?.fechaInicioISO ?? null,
        tiempoEntrenandoTexto: antiguedad?.texto ?? null,
        objetivo: perfilGuardado.objetivo ?? null,
        urisFotos: [],
        cantidadFotos: 0,
      });
      // Sin esperar: la app refresca su lista y el mapa mientras el alta sigue.
      Promise.resolve(onCambioFisicoActualizado?.(lista)).catch(() => {});
    } catch {
      // Sin el registro, el alta sigue igual: el peso queda en el perfil y se puede anotar en Físico.
    }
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
    } catch (error) {
      const mensaje = error?.mensajeUsuario || mensajeError;
      setErrorValidacion(mensaje);
      anunciarError(mensaje);
    } finally {
      // Tras la celebración no se vuelve a guardar: el candado solo se suelta si se sigue en el asistente.
      if (!terminado) guardandoRef.current = false;
      setGuardando(false);
    }
  };

  const handleAvanzarPaso = async () => {
    if (escena === ESCENA_BIENVENIDA) {
      vibrarToqueComparacion();
      // Spec 181: con borrador, «Seguir donde lo dejé» rellena los campos y va al paso donde se quedó.
      const pasoBorrador = hayBorrador && reanudarBorrador ? await reanudarBorrador() : null;
      // Spec 249: un borrador viejo guardado en un paso que ya no existe sigue en Objetivo.
      irA(pasoBorrador == null ? flujo[0] : flujo.includes(pasoBorrador) ? pasoBorrador : PASO_OBJETIVO, 1);
      return;
    }

    if (!validarPasoActual()) return;

    const esUltimo = indiceActual === flujo.length - 1;

    // El perfil se guarda al pasar «Objetivo», también en el primer onboarding:
    // salir a mitad de las preguntas de metas no pierde nada.
    if (escena === PASO_OBJETIVO && modo !== 'metas') {
      await conCandado(async () => {
        await guardarPerfilBase();
        // Spec 181: el perfil ya está guardado; el borrador sobra.
        borrarBorrador?.();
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

    // Spec 249: en «Terminar mis metas» tras el alta corta, la experiencia se guarda al seguir.
    if (modo === 'metas' && metasPendientes && escena === PASO_EXPERIENCIA) {
      await conCandado(async () => {
        // Spec 267 (CA-9): la experiencia queda respondida; al volver a entrar se recuerda.
        const previas = Array.isArray(metasRespondidasPrevias) ? metasRespondidasPrevias : [];
        const metasRespondidas = [...new Set([...previas, 'fechaInicioEntreno'])];
        const guardado = await guardarPerfilCompletoUsuario({
          fechaInicioEntreno: fechaInicioEntrenoEfectiva,
          metasRespondidas,
          actualizarPesoActual: false,
        });
        // guardarPerfilCompletoUsuario no lanza: ante un fallo devuelve el perfil por defecto.
        if (guardado?.fechaInicioEntreno !== fechaInicioEntrenoEfectiva) throw new Error('No se pudo guardar.');
        onPerfilActualizado?.(guardado);
        irAlSiguiente();
        return false;
      }, 'No se pudo guardar. Inténtalo de nuevo.');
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

    // Spec 189 (CA-1): en un alta nueva, la actividad y los días se guardan al seguir; recargar no los pierde.
    // Spec 230: también en «Terminar mis metas» (modo metas con metas pendientes), sumando a lo ya respondido.
    const guardaAlSeguir = (altaNueva && modo !== 'metas') || (modo === 'metas' && metasPendientes);
    if (guardaAlSeguir && (escena === PASO_ACTIVIDAD || escena === PASO_DIAS)) {
      const claves =
        escena === PASO_ACTIVIDAD && !sinEntreno ? ['nivelActividad'] : ['nivelActividad', 'diasEntrenoSemana'];
      const previas = modo === 'metas' && Array.isArray(metasRespondidasPrevias) ? metasRespondidasPrevias : [];
      const metasRespondidas = [...new Set([...previas, ...claves])];
      await conCandado(async () => {
        const guardado = await guardarPerfilCompletoUsuario(
          escena === PASO_ACTIVIDAD
            ? { nivelActividad, metasRespondidas, actualizarPesoActual: false }
            : { nivelActividad, diasEntrenoSemana, metasRespondidas, actualizarPesoActual: false }
        );
        // Sin abrir y cerrar la app, Inicio también ve la respuesta (no reinicia el asistente: Spec 069).
        if (guardado?.onboardingCompletado === true) {
          setPerfilConsolidado(guardado);
          onPerfilActualizado?.(guardado);
        }
        // Spec 277 (CA-5): los días elegidos pasan a ser la meta semanal al seguir (mismo bloque que «Guardar metas»).
        if (escena === PASO_DIAS && diasElegidos && Number.isInteger(diasEntrenoSemana) && (await cargarMetaCuenta()) === 'entreno') {
          try {
            await guardarMetaSemanal(Math.max(1, diasEntrenoSemana));
          } catch {
            anunciarError('No se pudo guardar la meta semanal.');
          }
        }
        irAlSiguiente();
        return false;
      }, 'No se pudo guardar tu respuesta. Inténtalo de nuevo.');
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
        // Spec 107 (RF-1): salir sin guardar pregunta si hay cambios.
        (onCerrarSinGuardar || onCerrar)();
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
    // Spec 244: el borrador se queda («Seguir donde lo dejé») y el nombre escrito llega al perfil.
    if (onSaltar) onSaltar(sanitizarNombre(nombre));
    else onCerrar();
  };

  const handleFinalizarCelebracion = () => {
    vibrarToqueComparacion();
    const nombreSanitizado = sanitizarNombre(nombre);
    const alturaRedondeada = redondearEntero(estaturaCm);
    const pesoRedondeado = redondear1(pesoInicialKg);

    const perfilFinal = perfilConsolidado || {
      nombre: nombreSanitizado,
      sexo,
      fechaNacimiento: fechaNacimientoYYYYMMDD,
      alturaCm: alturaRedondeada,
      estaturaCm: alturaRedondeada,
      pesoKgBase: pesoRedondeado,
      pesoInicialKg: pesoRedondeado,
      fechaInicioEntreno: fechaInicioGuardada,
      objetivo,
      onboardingCompletado: true,
    };
    onCompletado?.(perfilFinal);
  };

  return { cambiarCampo, validarCampoMedidas, seleccionarSexo, ajustarDiaNacimiento, ajustarMesNacimiento, ajustarAnioNacimiento, ajustarEstatura, ajustarPesoInicial, dispararPulsoTimeline, seleccionarEmpeceHoy, seleccionarNoEntreno, ajustarDiaInicio, ajustarMesInicio, ajustarAnioInicio, seleccionarObjetivo, validarPasoActual, handleAvanzarPaso, handleRetrocederPaso, saltarOnboarding, saltarPregunta, handleFinalizarCelebracion };
}
