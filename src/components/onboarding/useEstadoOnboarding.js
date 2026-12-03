/**
 * Estado del formulario, valores animados, efectos de entrada y transición entre escenas.
 * Extraído sin cambios de OnboardingBienvenidaModal.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 */
import { EASE_OUT_STRONG, ESCENA_BIENVENIDA, ESCENA_CELEBRACION, PASO_EXPERIENCIA, PRIMER_PASO, PRIMER_PASO_METAS, SPRING_ELASTIC, SPRING_SCENE, SPRING_SNAPPY, ULTIMO_PASO, obtenerMaxDiasMes } from './base';
import { cargarMetaSemanal } from '../../services/preferenciaMetaSemanal';
import { cargarMetaAgua } from '../../services/preferenciaMetaAgua';
import { DIAS_ENTRENO_POR_DEFECTO, NIVEL_ACTIVIDAD_POR_DEFECTO } from '../../utils/metaNutricional';
import { anunciar, vaciarAnuncios } from '../../utils/accesibilidad';
import { Keyboard } from 'react-native';
import { OBJETIVOS_PERFIL_VALIDOS, PERFIL_USUARIO_BASE, SEXOS_PERFIL_VALIDOS, cargarMetaNutricion } from '../../services/storage';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { cancelAnimation, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { usePreferenciaMovimiento } from '../../utils/movimiento';
import { partesFechaISO } from '../../utils/validacionAlta';
import { PESO_MAX_KG, PESO_MIN_KG } from '../../utils/entradaNumerica';
import { useFocoTituloPaso } from './useFocoTituloPaso';

export function useEstadoOnboarding({ modo = 'completo', modoEdicion, perfilInicial, visible }) {
  const insets = useSafeInsets();

  const anioActual = useMemo(() => new Date().getFullYear(), []);

  // Spec 095 (M4): el año de nacimiento va del actual − 100 al actual − 10.
  const minAnioPermitido = anioActual - 100;

  const maxAnioPermitido = anioActual - 10;

  // Escena actual:
  // 0 = Bienvenida (solo si !modoEdicion)
  // 1 = Nombre, 2 = Sexo, 3 = Fecha de nacimiento (Spec 050: una pregunta por pantalla)
  // 4 = Estatura y peso, 5 = Experiencia, 6 = Objetivo
  // 7–11 = Preguntas de metas, 12 = Resumen (Spec 069), 13 = Celebración
  // Spec 249: con metas pendientes (alta corta), «Terminar mis metas» empieza por la experiencia.
  const escenaDeEntrada =
    modo === 'metas'
      ? perfilInicial?.metasPendientes === true
        ? PASO_EXPERIENCIA
        : PRIMER_PASO_METAS
      : modoEdicion
        ? PRIMER_PASO
        : ESCENA_BIENVENIDA;
  const [escena, setEscena] = useState(escenaDeEntrada);

  // Estados del formulario biométrico
  const [nombre, setNombre] = useState('');

  const [focoNombre, setFocoNombre] = useState(false);

  // Spec 095 (RF-5): nada elegido por defecto; `null` = sin responder.
  const [sexo, setSexo] = useState(null);

  const [anioNac, setAnioNac] = useState(null);

  const [mesNac, setMesNac] = useState(null);

  const [diaNac, setDiaNac] = useState(null);

  const [estaturaCm, setEstaturaCm] = useState(null);

  const [pesoInicialKg, setPesoInicialKg] = useState(null);
  // Spec 283 (CA-5): peso con que se rellenó el campo, para saber al guardar si se tocó.
  const [pesoPerfilInicial, setPesoPerfilInicial] = useState(null);

  const [anioInicio, setAnioInicio] = useState(null);

  const [mesInicio, setMesInicio] = useState(null);

  const [diaInicio, setDiaInicio] = useState(null);

  const [objetivo, setObjetivo] = useState(null);

  // Spec 095 (RF-6): peso objetivo opcional del alta completa.
  const [pesoObjetivoKg, setPesoObjetivoKg] = useState(null);

  // Spec 095 (RF-4): campos con `aria-invalid` tras pulsar «Continuar» ({ anioNac: true, … }).
  const [erroresCampos, setErroresCampos] = useState({});

  // Spec 095 (M6): entradas por clave para enfocar en la web el primer campo inválido.
  const refsCampos = useRef({});

  const registrarCampo = useCallback((clave, nodo) => {
    refsCampos.current[clave] = nodo;
  }, []);

  // Spec 095 (RF-7): en la web, el foco va al título del paso nuevo. Los renders reciben la
  // función de ref, no el objeto ref.
  const refTituloPaso = useRef(null);
  const ponerTituloPaso = useCallback((nodo) => {
    refTituloPaso.current = nodo;
  }, []);
  useFocoTituloPaso({ escena, visible, refTitulo: refTituloPaso });

  // Spec 069: datos para las metas y ajustes del resumen.
  const [nivelActividad, setNivelActividad] = useState(NIVEL_ACTIVIDAD_POR_DEFECTO);

  const [diasEntrenoSemana, setDiasEntrenoSemana] = useState(DIAS_ENTRENO_POR_DEFECTO);

  const [ritmoKgSemana, setRitmoKgSemana] = useState(null);

  const [preferenciaProteina, setPreferenciaProteina] = useState('auto');

  const [porcentajeGrasa, setPorcentajeGrasa] = useState(null);

  const [ajusteKcal, setAjusteKcal] = useState(0);

  const [aguaElegidaMl, setAguaElegidaMl] = useState(null);

  const [metaPropiaPrevia, setMetaPropiaPrevia] = useState(null);

  // Días por defecto cuando el perfil no los tiene: la meta semanal de entrenos (Spec 034).
  const [diasPorDefecto, setDiasPorDefecto] = useState(DIAS_ENTRENO_POR_DEFECTO);
  // Spec 105 (RF-e1): ¿eligió un número de días en esta apertura? Solo entonces pasa a ser la meta semanal.
  const [diasElegidos, setDiasElegidos] = useState(false);
  // Spec 123 (RF-5): el usuario tocó «No entreno: solo quiero cuidar mi salud» en este alta.
  const [sinEntreno, setSinEntreno] = useState(false);
  // Spec 123 (revisión): promesa con las áreas de antes de «No entreno», para deshacer el atajo.
  const areasPreviasRef = useRef(null);
  // Spec 126 (RF-6): días y «elegidos» de antes de «No entreno», para devolverlos tal cual al deshacer.
  const diasPreviosRef = useRef(null);

  const [errorValidacion, setErrorValidacion] = useState('');

  const [guardando, setGuardando] = useState(false);

  const [perfilConsolidado, setPerfilConsolidado] = useState(null);

  // Defensa 8: candado síncrono contra doble toque al guardar
  const guardandoRef = useRef(false);

  // Spec 107 (RF-1, B1): foto de los campos editables al abrir, para preguntar antes de descartar en
  // «Editar perfil» y en las metas. `null` = cerrado o sin tomar (entonces no hay cambios).
  const [instantanea, setInstantanea] = useState(null);
  const instantaneaRef = useRef(null);
  // Valores actuales para las cargas asíncronas del inicio (sus `.then` no ven el render).
  const camposActualesRef = useRef(null);

  // ==========================================================================
  // VALORES COMPARTIDOS REANIMATED (UI THREAD)
  // ==========================================================================
  // Escena 0: Emblema con pulso continuo y cascada de entrada
  const heroRingPulse = useSharedValue(1);

  const heroBadgeSV = useSharedValue(0);

  const heroTitleSV = useSharedValue(0);

  const heroPilar1SV = useSharedValue(0);

  const heroPilar2SV = useSharedValue(0);

  const heroPilar3SV = useSharedValue(0);

  const heroCtaSV = useSharedValue(0);

  // Transición de escena completa y cascada de 3 bloques internos (Pasos 1-6)
  const sceneTranslateX = useSharedValue(0);

  const sceneScale = useSharedValue(1);

  const sceneOpacity = useSharedValue(1);

  const bloque1SV = useSharedValue(1);

  const bloque2SV = useSharedValue(1);

  const bloque3SV = useSharedValue(1);

  // Paso 1: Pulso reactivo de Edad Viva y despliegue de tarjeta biológica
  const edadPulseSV = useSharedValue(1);

  const bioBannerSV = useSharedValue(1);

  // Paso 2: Barra viva de proporción IMC y pulso de métricas
  const imcProgressSV = useSharedValue(0.45);

  const metricaPulseSV = useSharedValue(1);

  // Paso 3: Pulso de línea de tiempo viva
  const timelinePulseSV = useSharedValue(1);

  // Paso 4: Confirmación de calibración Gemini IA
  const objetivoBannerSV = useSharedValue(1);

  // Escena 5: Celebración Pasaporte Biométrico
  const celebCheckScale = useSharedValue(0);

  const celebRingScale = useSharedValue(0.6);

  const celebHeaderSV = useSharedValue(0);

  const celebFlashBorder = useSharedValue(0);

  const pasaporteItem1 = useSharedValue(0);

  const pasaporteItem2 = useSharedValue(0);

  const pasaporteItem3 = useSharedValue(0);

  const pasaporteItem4 = useSharedValue(0);

  const pasaporteItem5 = useSharedValue(0);

  const pasaporteItem6 = useSharedValue(0);

  const celebCtaSV = useSharedValue(0);

  // Spec 107 (RF-1): solo lo que se puede cambiar en «Editar perfil» y en las metas.
  const camposEditables = {
    nombre,
    sexo,
    anioNac,
    mesNac,
    diaNac,
    estaturaCm,
    pesoInicialKg,
    anioInicio,
    mesInicio,
    diaInicio,
    objetivo,
    nivelActividad,
    diasEntrenoSemana,
    ritmoKgSemana,
    preferenciaProteina,
    porcentajeGrasa,
    ajusteKcal,
    aguaElegidaMl,
  };
  const hayCambios = instantanea !== null && JSON.stringify(camposEditables) !== instantanea;
  // Spec 107 (B1): un valor que pone la app sola (p. ej. el ritmo por defecto) mueve la foto solo si el
  // usuario aún no tocó nada.
  const rebasarSiSinTocar = useCallback((cambios) => {
    const actuales = camposActualesRef.current;
    if (instantaneaRef.current === null || !actuales) return;
    if (JSON.stringify(actuales) !== instantaneaRef.current) return;
    const nuevos = { ...actuales, ...cambios };
    const texto = JSON.stringify(nuevos);
    instantaneaRef.current = texto;
    camposActualesRef.current = nuevos;
    setInstantanea(texto);
  }, []);
  // Va antes del efecto de inicio: en el commit de apertura, el inicio pisa estos valores viejos.
  useEffect(() => {
    if (instantaneaRef.current !== null) camposActualesRef.current = camposEditables;
  });

  // ==========================================================================
  // INICIALIZACIÓN DEL ESTADO AL ABRIR EL MODAL
  // ==========================================================================
  // Spec 069: solo al abrir. Guardar el perfil a mitad del asistente actualiza `perfilInicial`
  // (App guarda el perfil nuevo) y eso no debe devolver el asistente a su primer paso.
  const inicializadoRef = useRef(false);
  /* eslint-disable react-hooks/set-state-in-effect -- inicialización del formulario al abrir el modal (Spec 022) */
  useEffect(() => {
    if (!visible) {
      inicializadoRef.current = false;
      instantaneaRef.current = null;
      camposActualesRef.current = null;
      setInstantanea(null);
      return;
    }
    if (inicializadoRef.current) return;
    inicializadoRef.current = true;

    guardandoRef.current = false;
    setGuardando(false);
    setErrorValidacion('');
    setPerfilConsolidado(null);

    setErroresCampos({});
    setPesoObjetivoKg(null);
    setDiasElegidos(false);
    setSinEntreno(false);
    areasPreviasRef.current = null;
    diasPreviosRef.current = null;

    const base = perfilInicial || PERFIL_USUARIO_BASE;
    // Spec 095 (RF-5): sin un perfil completo (alta nueva o «Completar perfil» tras saltar) no se
    // carga ningún dato: el perfil por defecto no es del usuario.
    const perfilCompleto = perfilInicial?.onboardingCompletado === true;
    // Spec 107 (B1): lo que se pone en los campos de fecha y medidas, para la foto de abajo.
    let inicialFechaNac = { anio: null, mes: null, dia: null };
    let inicialFechaIni = { anio: null, mes: null, dia: null };
    let inicialEstatura = null;
    let inicialPeso = null;

    if (!perfilCompleto) {
      setNombre('');
      setSexo(null);
      setAnioNac(null);
      setMesNac(null);
      setDiaNac(null);
      setEstaturaCm(null);
      setPesoInicialKg(null);
      setAnioInicio(null);
      setMesInicio(null);
      setDiaInicio(null);
      setObjetivo(null);
    } else {
      setNombre(typeof base.nombre === 'string' ? base.nombre : '');
      setSexo(SEXOS_PERFIL_VALIDOS.includes(base.sexo) ? base.sexo : null);

      const fechaNacParsed = partesFechaISO(base.fechaNacimiento);
      let yNacResuelto = null;
      if (fechaNacParsed) {
        const y = Math.max(
          minAnioPermitido,
          Math.min(maxAnioPermitido, fechaNacParsed.anio)
        );
        const m = fechaNacParsed.mes;
        const maxD = obtenerMaxDiasMes(y, m);
        const d = Math.min(fechaNacParsed.dia, maxD);
        yNacResuelto = y;
        inicialFechaNac = { anio: y, mes: m, dia: d };
        setAnioNac(y);
        setMesNac(m);
        setDiaNac(d);
      } else {
        setAnioNac(null);
        setMesNac(null);
        setDiaNac(null);
      }

      const est = Number(base.alturaCm ?? base.estaturaCm);
      inicialEstatura = Number.isFinite(est) && est >= 120 && est <= 230 ? Math.round(est) : null;
      setEstaturaCm(inicialEstatura);

      // Spec 283 (CA-5): en «Editar perfil» el campo es «Peso de hoy» (el peso actual del perfil).
      const peso = Number(modoEdicion ? (base.pesoKgActual ?? base.pesoKgBase ?? base.pesoInicialKg) : (base.pesoKgBase ?? base.pesoKgActual ?? base.pesoInicialKg));
      inicialPeso =
        Number.isFinite(peso) && peso >= PESO_MIN_KG && peso <= PESO_MAX_KG ? Number(peso.toFixed(1)) : null;
      setPesoInicialKg(inicialPeso);

      const hoyLocal = new Date();
      const anioHoy = hoyLocal.getFullYear();
      const mesHoy = hoyLocal.getMonth() + 1;
      const diaHoy = hoyLocal.getDate();

      // Regla única del inicio de entreno (Spec 095, B1): ni futuro, ni antes de 1950, ni antes de nacer + 5.
      const minAnioIni = Math.max(1950, (yNacResuelto ?? anioHoy - 90) + 5);
      // Spec 267 (CA-9): en «Terminar mis metas», sin responder la experiencia la fecha empieza vacía.
      const inicioSinResponder =
        modo === 'metas' &&
        base.metasPendientes === true &&
        !(Array.isArray(base.metasRespondidas) && base.metasRespondidas.includes('fechaInicioEntreno'));
      const fechaIniParsed = inicioSinResponder ? null : partesFechaISO(base.fechaInicioEntreno);
      if (fechaIniParsed) {
        const yIni = Math.max(minAnioIni, Math.min(anioHoy, fechaIniParsed.anio));
        const maxMIni = yIni >= anioHoy ? mesHoy : 12;
        const mIni = Math.max(1, Math.min(maxMIni, fechaIniParsed.mes));
        const maxCalendarioIni = obtenerMaxDiasMes(yIni, mIni);
        const maxDIni =
          yIni >= anioHoy && mIni >= mesHoy
            ? Math.min(diaHoy, maxCalendarioIni)
            : maxCalendarioIni;
        const dIni = Math.max(1, Math.min(maxDIni, fechaIniParsed.dia));
        inicialFechaIni = { anio: yIni, mes: mIni, dia: dIni };
        setAnioInicio(yIni);
        setMesInicio(mIni);
        setDiaInicio(dIni);
      } else {
        setAnioInicio(null);
        setMesInicio(null);
        setDiaInicio(null);
      }

      setObjetivo(OBJETIVOS_PERFIL_VALIDOS.includes(base.objetivo) ? base.objetivo : null);
    }

    // Spec 105 (RF-e2): en el primer alta (sin perfil completo) actividad y días empiezan sin elegir, como
    // los pasos 2–6; en edición y «Recalcular» muestran lo guardado (o el valor por defecto, como antes).
    // Spec 189 (CA-2): al terminar un alta a medias, solo sale marcado lo que el usuario respondió.
    const sinResponder = (clave) =>
      modo === 'metas' &&
      base.metasPendientes === true &&
      !(Array.isArray(base.metasRespondidas) && base.metasRespondidas.includes(clave));
    const actividadInicial = sinResponder('nivelActividad') ? null : base.nivelActividad || NIVEL_ACTIVIDAD_POR_DEFECTO;
    const diasIniciales = sinResponder('diasEntrenoSemana')
      ? null
      : Number.isInteger(base.diasEntrenoSemana)
        ? base.diasEntrenoSemana
        : DIAS_ENTRENO_POR_DEFECTO;
    if (perfilCompleto) {
      setNivelActividad(actividadInicial);
      setDiasEntrenoSemana(diasIniciales);
    } else {
      setNivelActividad(null);
      setDiasEntrenoSemana(null);
    }
    setRitmoKgSemana(Number(base.ritmoKgSemana) > 0 ? Number(base.ritmoKgSemana) : null);
    setPreferenciaProteina(base.preferenciaProteina || 'auto');
    setPorcentajeGrasa(Number(base.porcentajeGrasa) > 0 ? Number(base.porcentajeGrasa) : null);
    setAjusteKcal(0);
    setAguaElegidaMl(null);
    setMetaPropiaPrevia(null);

    // Spec 107 (B1): la foto se arma con los mismos valores que se acaban de poner.
    const inicial = {
      nombre: perfilCompleto && typeof base.nombre === 'string' ? base.nombre : '',
      sexo: perfilCompleto && SEXOS_PERFIL_VALIDOS.includes(base.sexo) ? base.sexo : null,
      anioNac: inicialFechaNac.anio,
      mesNac: inicialFechaNac.mes,
      diaNac: inicialFechaNac.dia,
      estaturaCm: inicialEstatura,
      pesoInicialKg: inicialPeso,
      anioInicio: inicialFechaIni.anio,
      mesInicio: inicialFechaIni.mes,
      diaInicio: inicialFechaIni.dia,
      objetivo: perfilCompleto && OBJETIVOS_PERFIL_VALIDOS.includes(base.objetivo) ? base.objetivo : null,
      nivelActividad: perfilCompleto ? actividadInicial : null,
      diasEntrenoSemana: perfilCompleto ? diasIniciales : null,
      ritmoKgSemana: Number(base.ritmoKgSemana) > 0 ? Number(base.ritmoKgSemana) : null,
      preferenciaProteina: base.preferenciaProteina || 'auto',
      porcentajeGrasa: Number(base.porcentajeGrasa) > 0 ? Number(base.porcentajeGrasa) : null,
      ajusteKcal: 0,
      aguaElegidaMl: null,
    };
    const fijarInstantanea = (valores) => {
      const texto = JSON.stringify(valores);
      instantaneaRef.current = texto;
      camposActualesRef.current = valores;
      setInstantanea(texto);
    };
    fijarInstantanea(inicial);
    setPesoPerfilInicial(inicialPeso);
    // Una carga que llega tarde solo mueve la foto si el usuario aún no tocó nada.
    const actualizarSiSinTocar = (cambios) => {
      const actuales = camposActualesRef.current;
      if (!actuales || JSON.stringify(actuales) !== instantaneaRef.current) return;
      fijarInstantanea({ ...actuales, ...cambios });
    };

    let cancelado = false;
    // Meta propia previa (para el aviso del resumen) y meta semanal como días por defecto.
    cargarMetaNutricion()
      .then((meta) => {
        if (!cancelado && meta?.modo === 'manual') setMetaPropiaPrevia(meta);
      })
      .catch(() => {});
    // Spec 073: al recalcular no se pierde una meta propia de agua.
    if (modo === 'metas') {
      cargarMetaAgua()
        .then((ml) => {
          if (cancelado || ml === null) return;
          setAguaElegidaMl(ml);
          actualizarSiSinTocar({ aguaElegidaMl: ml });
        })
        .catch(() => {});
    }
    if (!Number.isInteger(base.diasEntrenoSemana)) {
      cargarMetaSemanal()
        .then((dias) => {
          if (cancelado || !Number.isInteger(dias)) return;
          setDiasPorDefecto(dias);
          // En el primer alta la meta semanal no se preselecciona (RF-e2): solo es el valor de «Saltar».
          if (perfilCompleto) {
            setDiasEntrenoSemana(dias);
            actualizarSiSinTocar({ diasEntrenoSemana: dias });
          }
        })
        .catch(() => {});
    }

    setEscena(escenaDeEntrada);
    return () => {
      cancelado = true;
    };
  }, [visible, modoEdicion, modo, escenaDeEntrada, perfilInicial, minAnioPermitido, maxAnioPermitido]);
  /* eslint-enable react-hooks/set-state-in-effect */


  // ==========================================================================
  // COREOGRAFÍA DE ANIMACIONES POR ESCENA
  // ==========================================================================
  const dispararCascadaBloques = useCallback(() => {
    // eslint-disable-next-line react-hooks/immutability -- spec futura
    bloque1SV.value = 0;
    // eslint-disable-next-line react-hooks/immutability -- spec futura
    bloque2SV.value = 0;
    // eslint-disable-next-line react-hooks/immutability -- spec futura
    bloque3SV.value = 0;

    bloque1SV.value = withDelay(40, withSpring(1, SPRING_SCENE));
    bloque2SV.value = withDelay(110, withSpring(1, SPRING_SCENE));
    bloque3SV.value = withDelay(180, withSpring(1, SPRING_SCENE));
  }, [bloque1SV, bloque2SV, bloque3SV]);

  // Spec 024 (RF-1): el pulso infinito del anillo no se inicia con «reducir movimiento» y se cancela si se activa.
  const { reducir } = usePreferenciaMovimiento();
  const reducirRef = useRef(reducir);
  useEffect(() => {
    reducirRef.current = reducir;
    if (reducir) {
      cancelAnimation(heroRingPulse);
      heroRingPulse.value = 1;
    }
  }, [reducir, heroRingPulse]);

  // Spec 128 (RF-4): con el onboarding cerrado el anillo no se ve; su pulso infinito se detiene. Al volver a
  // abrir, el efecto de la escena de bienvenida lo arranca como siempre.
  useEffect(() => {
    if (!visible) cancelAnimation(heroRingPulse);
  }, [visible, heroRingPulse]);

  useEffect(() => {
    if (!visible) return;

    if (escena === ESCENA_BIENVENIDA) {
      // eslint-disable-next-line react-hooks/immutability -- valor animado de Reanimated (se modifica por diseño)
      heroRingPulse.value = 1;
      if (!reducirRef.current) {
        heroRingPulse.value = withRepeat(
          withSequence(
            withTiming(1.06, { duration: 1600, easing: EASE_OUT_STRONG }),
            withTiming(1, { duration: 1600, easing: EASE_OUT_STRONG })
          ),
          -1,
          true
        );
      }

      heroBadgeSV.value = 0;
      heroTitleSV.value = 0;
      heroPilar1SV.value = 0;
      heroPilar2SV.value = 0;
      heroPilar3SV.value = 0;
      heroCtaSV.value = 0;

      heroBadgeSV.value = withDelay(60, withSpring(1, SPRING_SCENE));
      heroTitleSV.value = withDelay(130, withSpring(1, SPRING_SCENE));
      heroPilar1SV.value = withDelay(210, withSpring(1, SPRING_SCENE));
      heroPilar2SV.value = withDelay(280, withSpring(1, SPRING_SCENE));
      heroPilar3SV.value = withDelay(350, withSpring(1, SPRING_SCENE));
      heroCtaSV.value = withDelay(420, withSpring(1, SPRING_SCENE));
    }

    if (escena >= PRIMER_PASO && escena <= ULTIMO_PASO) {
      dispararCascadaBloques();
    }

    if (escena === ESCENA_CELEBRACION) {
      celebCheckScale.value = 0;
      celebRingScale.value = 0.6;
      celebHeaderSV.value = 0;
      celebFlashBorder.value = 1;
      pasaporteItem1.value = 0;
      pasaporteItem2.value = 0;
      pasaporteItem3.value = 0;
      pasaporteItem4.value = 0;
      pasaporteItem5.value = 0;
      pasaporteItem6.value = 0;
      celebCtaSV.value = 0;

      celebRingScale.value = withSpring(1, SPRING_ELASTIC);
      celebCheckScale.value = withDelay(90, withSpring(1, SPRING_ELASTIC));
      celebHeaderSV.value = withDelay(150, withSpring(1, SPRING_SCENE));
      celebFlashBorder.value = withDelay(
        220,
        withSequence(
          withTiming(1, { duration: 180 }),
          withTiming(0.22, { duration: 750, easing: EASE_OUT_STRONG })
        )
      );

      pasaporteItem1.value = withDelay(220, withSpring(1, SPRING_SNAPPY));
      pasaporteItem2.value = withDelay(280, withSpring(1, SPRING_SNAPPY));
      pasaporteItem3.value = withDelay(340, withSpring(1, SPRING_SNAPPY));
      pasaporteItem4.value = withDelay(400, withSpring(1, SPRING_SNAPPY));
      pasaporteItem5.value = withDelay(460, withSpring(1, SPRING_SNAPPY));
      pasaporteItem6.value = withDelay(520, withSpring(1, SPRING_SNAPPY));
      celebCtaSV.value = withDelay(590, withSpring(1, SPRING_SCENE));
    }
  }, [
    visible,
    escena,
    heroRingPulse,
    heroBadgeSV,
    heroTitleSV,
    heroPilar1SV,
    heroPilar2SV,
    heroPilar3SV,
    heroCtaSV,
    dispararCascadaBloques,
    celebCheckScale,
    celebRingScale,
    celebHeaderSV,
    celebFlashBorder,
    pasaporteItem1,
    pasaporteItem2,
    pasaporteItem3,
    pasaporteItem4,
    pasaporteItem5,
    pasaporteItem6,
    celebCtaSV,
  ]);

  const transicionarAEscena = useCallback(
    (nuevaEscena, direccion = 1, anuncio = '') => {
      // Defensa 10: Ocultar teclado inmediatamente al cambiar de paso
      Keyboard.dismiss();
      setErrorValidacion('');
      setErroresCampos({});
      // Spec 050: el lector de pantalla oye en qué paso está (el foco no se mueve solo al cambiar).
      // Spec 069: el texto («Paso 3 de 11») lo calcula quien conoce el flujo.
      if (anuncio && nuevaEscena >= PRIMER_PASO && nuevaEscena <= ULTIMO_PASO) {
        anunciar(anuncio);
      }
      // Spec 267 (CA-10): en la celebración no queda «Paso N» en la región de anuncios de la web.
      if (nuevaEscena > ULTIMO_PASO) vaciarAnuncios();

      // eslint-disable-next-line react-hooks/immutability -- spec futura
      sceneTranslateX.value = direccion * 28;
      // eslint-disable-next-line react-hooks/immutability -- spec futura
      sceneScale.value = 0.985;
      // eslint-disable-next-line react-hooks/immutability -- spec futura
      sceneOpacity.value = 0.15;

      setEscena(nuevaEscena);

      sceneTranslateX.value = withSpring(0, SPRING_SCENE);
      sceneScale.value = withSpring(1, SPRING_SCENE);
      sceneOpacity.value = withTiming(1, { duration: 220, easing: EASE_OUT_STRONG });
    },
    [sceneTranslateX, sceneScale, sceneOpacity]
  );

  return { areasPreviasRef, diasPreviosRef, sinEntreno, setSinEntreno, hayCambios, rebasarSiSinTocar, insets, anioActual, minAnioPermitido, maxAnioPermitido, escena, setEscena, nombre, setNombre, focoNombre, setFocoNombre, sexo, setSexo, anioNac, setAnioNac, mesNac, setMesNac, diaNac, setDiaNac, estaturaCm, setEstaturaCm, pesoInicialKg, setPesoInicialKg, pesoPerfilInicial, anioInicio, setAnioInicio, mesInicio, setMesInicio, diaInicio, setDiaInicio, objetivo, setObjetivo, pesoObjetivoKg, setPesoObjetivoKg, erroresCampos, setErroresCampos, refsCampos, registrarCampo, ponerTituloPaso, nivelActividad, setNivelActividad, diasEntrenoSemana, setDiasEntrenoSemana, diasPorDefecto, diasElegidos, setDiasElegidos, ritmoKgSemana, setRitmoKgSemana, preferenciaProteina, setPreferenciaProteina, porcentajeGrasa, setPorcentajeGrasa, ajusteKcal, setAjusteKcal, aguaElegidaMl, setAguaElegidaMl, metaPropiaPrevia, errorValidacion, setErrorValidacion, guardando, setGuardando, perfilConsolidado, setPerfilConsolidado, guardandoRef, heroRingPulse, heroBadgeSV, heroTitleSV, heroPilar1SV, heroPilar2SV, heroPilar3SV, heroCtaSV, sceneTranslateX, sceneScale, sceneOpacity, bloque1SV, bloque2SV, bloque3SV, edadPulseSV, bioBannerSV, imcProgressSV, metricaPulseSV, timelinePulseSV, objetivoBannerSV, celebCheckScale, celebRingScale, celebHeaderSV, celebFlashBorder, pasaporteItem1, pasaporteItem2, pasaporteItem3, pasaporteItem4, pasaporteItem5, pasaporteItem6, celebCtaSV, dispararCascadaBloques, transicionarAEscena };
}
