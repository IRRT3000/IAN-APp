// @refresh reset
import React, { Activity, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { BackHandler, Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import BarraNavegacionInferior from './src/components/BarraNavegacionInferior';
import CambioFisicoView from './src/components/CambioFisicoView';
import EntrenamientosView from './src/components/EntrenamientosView';
import EstudioView from './src/components/EstudioView';
import HeatmapView from './src/components/HeatmapView';
import MenuBienvenida from './src/components/MenuBienvenida';
import NutricionView from './src/components/NutricionView';
import OnboardingBienvenidaModal from './src/components/OnboardingBienvenidaModal';
import PanelConfiguracionLateral from './src/components/PanelConfiguracionLateral';
import RegionAnuncios from './src/components/base/RegionAnuncios';
import { inicializarSonidos } from './src/services/sonidos';
import { cargarHapticos } from './src/services/preferenciaHapticos';
import { cargarPreferenciasPantalla } from './src/services/preferenciasPantalla';
import ConfirmacionGuardado from './src/components/base/ConfirmacionGuardado';
import AvisoDeshacer from './src/components/base/AvisoDeshacer';
import DialogoApp from './src/components/base/DialogoApp';
import { ConfigMovimientoReducido } from './src/utils/movimiento';
import {
  PERFIL_USUARIO_BASE,
  alternarDiaDescanso,
  cargarCambiosFisicos,
  cargarComidas,
  cargarEntrenamientos,
  cargarAgua,
  cargarMetaEstudio,
  cargarPerfilUsuario,
  guardarMetaEstudio,
  marcarOnboardingSaltado,
  obtenerDiasConActividad,
  obtenerFechaLocal,
  obtenerResumenAnualHabitos,
} from './src/services/storage';
import {
  cargarMaterias,
  cargarSesionesEstudio,
} from './src/services/estudioStorage';
import { cargarMetasMapaCalor } from './src/services/metasMapaCalor';
import { cargarAreas } from './src/services/preferenciaAreas';
import { useAreasActivas } from './src/utils/useAreasActivas';
import { useRefrescoHabitos } from './src/utils/useRefrescoHabitos';
import { useRecordatorios } from './src/utils/useRecordatorios';
import { horaHabitual } from './src/utils/recordatorios';
import { calcularContextoHabitos } from './src/utils/waterGlassEngine';
import { cargarCheckins } from './src/services/checkin';
import { ESTADO_NAVEGACION_INICIAL, destinoDeRegistro, navegarA, registrarRapido } from './src/utils/registroRapido';
import {
  ORDEN_PESTANAS,
  RETRASO_RENOVACION_MS,
  alNavegar,
  estadoInicial as estadoInicialPreparadas,
  pestanasMontadas,
  renovarSiUsada,
} from './src/utils/pestanasPreparadas';
import { ContextoPestanaVisible } from './src/utils/contextoPestana';
import FundidoPestana from './src/components/base/FundidoPestana';
import PestanaCongelable from './src/components/base/PestanaCongelable';
import { TOKENS } from './src/theme/tokens';
import { debeAbrirBienvenida } from './src/utils/useMetaNutricionActiva';
import { useSafeInsets } from './src/utils/useSafeInsets';
import { instalarTecladoGrupos } from './src/utils/tecladoGrupos';
import { useCronometroEstudio } from './src/utils/useCronometroEstudio';
import { META_ESTUDIO_POR_DEFECTO } from './src/utils/metaEstudio';
import { contarDiasConActividadTotal, necesitaAnioAnterior } from './src/utils/constancia';

function AppPrincipal() {
  const insets = useSafeInsets();
  const [entrenamientos, setEntrenamientos] = useState([]);
  const [diasConActividad, setDiasConActividad] = useState([]);
  const [comidas, setComidas] = useState([]);
  const [cambiosFisicos, setCambiosFisicos] = useState([]);
  const [sesionesEstudio, setSesionesEstudio] = useState([]);
  const [materiasEstudio, setMateriasEstudio] = useState([]);
  const [datosEstudioCargados, setDatosEstudioCargados] = useState(false);
  const [perfilUsuario, setPerfilUsuario] = useState(PERFIL_USUARIO_BASE);
  // Spec 114 (RF-1): meta diaria de estudio (Inicio y Estudio la leen de aquí).
  const [metaEstudioMin, setMetaEstudioMin] = useState(META_ESTUDIO_POR_DEFECTO);
  // Spec 114 (B1): instancia única del cronómetro de estudio, compartida por Estudio (barra) e Inicio
  // (franja). Así el tope de 12 h se revisa y avisa aunque se esté en otra pestaña.
  const crono = useCronometroEstudio();
  const recargarCrono = crono.recargar;
  // Spec 078: navegación en un solo estado; `formulario` es lo que el «+» deja para abrir al llegar.
  const [navegacion, setNavegacion] = useState(ESTADO_NAVEGACION_INICIAL);
  const vistaActiva = navegacion.vista;
  const registroPendiente = navegacion.formulario;
  // Spec 129: pestañas visitadas preparadas de antemano (`<Activity mode="hidden">`). La que se deja queda usada y se
  // renueva al poco; la de destino se renueva si su instancia no sirve (fecha, hora, 5 min o ya usada).
  const [preparadas, setPreparadas] = useState(() =>
    estadoInicialPreparadas(ESTADO_NAVEGACION_INICIAL.vista, new Date()),
  );
  const vistaActivaRef = useRef(ESTADO_NAVEGACION_INICIAL.vista);
  const renovacionesRef = useRef({});
  useEffect(
    () => () => {
      Object.values(renovacionesRef.current).forEach(clearTimeout);
      renovacionesRef.current = {};
    },
    [],
  );
  const cambiarPestana = useCallback((hacia, { forzarDestino = false } = {}) => {
    const desde = vistaActivaRef.current;
    if (hacia === desde) return;
    vistaActivaRef.current = hacia;
    setPreparadas((p) => alNavegar(p, desde, hacia, new Date(), { forzarDestino }));
    clearTimeout(renovacionesRef.current[desde]);
    renovacionesRef.current[desde] = setTimeout(() => {
      delete renovacionesRef.current[desde];
      setPreparadas((p) => renovarSiUsada(p, desde, vistaActivaRef.current, new Date()));
    }, RETRASO_RENOVACION_MS);
  }, []);
  const navegar = useCallback(
    (vista) => {
      cambiarPestana(vista);
      setNavegacion((n) => navegarA(n, vista));
    },
    [cambiarPestana],
  );
  // Spec 129: «ir a» estables por pestaña, para que una pestaña preparada no se vuelva a renderizar sin motivo.
  const irA = useMemo(() => Object.fromEntries(ORDEN_PESTANAS.map((v) => [v, () => navegar(v)])), [navegar]);
  const registrarDesdeInicio = useCallback(
    (tipo) => {
      const destino = destinoDeRegistro(tipo);
      if (destino) cambiarPestana(destino.vista, { forzarDestino: true });
      setNavegacion((n) => registrarRapido(n, tipo));
    },
    [cambiarPestana],
  );
  const [enLiveMode, setEnLiveMode] = useState(false);
  const [panelConfiguracionVisible, setPanelConfiguracionVisible] = useState(false);
  const [onboardingVisible, setOnboardingVisible] = useState(false);
  const [modoEdicionPerfil, setModoEdicionPerfil] = useState(false);
  // Spec 069: asistente solo con las preguntas de metas («Recalcular») y versión para releer las metas.
  const [modoMetas, setModoMetas] = useState(false);
  const [versionMetas, setVersionMetas] = useState(0);
  // Spec 087: sube al cambiar el recordatorio diario para reprogramarlo.
  const [versionRecordatorios, setVersionRecordatorios] = useState(0);
  const avisarCambioRecordatorios = useCallback(() => setVersionRecordatorios((v) => v + 1), []);
  const timerTransicionModalRef = useRef(null);

  // Funciones memoizadas para controlar el drawer de configuracion
  // Spec 103: `seccion` ('gemini') abre esa sección desplegada. El engranaje pasa un evento: solo
  // cuenta un texto.
  const [seccionConfiguracion, setSeccionConfiguracion] = useState(null);
  const abrirConfiguracion = useCallback((seccion) => {
    setSeccionConfiguracion(typeof seccion === 'string' ? seccion : null);
    setPanelConfiguracionVisible(true);
  }, []);
  const abrirConfiguracionGemini = useCallback(() => abrirConfiguracion('gemini'), [abrirConfiguracion]);
  const cerrarConfiguracion = useCallback(() => {
    setPanelConfiguracionVisible(false);
    setSeccionConfiguracion(null);
  }, []);
  // Spec 103: sube tras «Borrar todos los datos» para remontar el árbol de vistas sin estado viejo.
  const [versionDatos, setVersionDatos] = useState(0);
  // Spec 102: sube cada vez que Configuración se cierra (por cualquier camino) para que Nutrición relea la clave.
  const [versionConfiguracion, setVersionConfiguracion] = useState(0);
  const configuracionAbiertaRef = useRef(false);
  useEffect(() => {
    if (configuracionAbiertaRef.current && !panelConfiguracionVisible) {
      setVersionConfiguracion((v) => v + 1);
    }
    configuracionAbiertaRef.current = panelConfiguracionVisible;
  }, [panelConfiguracionVisible]);

  // Defensa 9: Transición limpia si el Drawer de Configuración estaba abierto para evitar conflicto de doble <Modal>
  const abrirEdicionPerfil = useCallback(() => {
    if (timerTransicionModalRef.current) {
      clearTimeout(timerTransicionModalRef.current);
    }
    if (panelConfiguracionVisible) {
      setPanelConfiguracionVisible(false);
      timerTransicionModalRef.current = setTimeout(() => {
        setModoMetas(false);
        setModoEdicionPerfil(true);
        setOnboardingVisible(true);
      }, 220);
    } else {
      setModoMetas(false);
      setModoEdicionPerfil(true);
      setOnboardingVisible(true);
    }
  }, [panelConfiguracionVisible]);

  // Spec 069: mismo patrón (Defensa 9) para el asistente de metas.
  const abrirRecalculoMetas = useCallback(() => {
    if (timerTransicionModalRef.current) {
      clearTimeout(timerTransicionModalRef.current);
    }
    // Sin perfil completo («Saltar por ahora»), se abre el onboarding completo en lugar del de metas.
    const perfilListo = perfilUsuario?.onboardingCompletado === true;
    const abrir = () => {
      setModoEdicionPerfil(false);
      setModoMetas(perfilListo);
      setOnboardingVisible(true);
    };
    if (panelConfiguracionVisible) {
      setPanelConfiguracionVisible(false);
      timerTransicionModalRef.current = setTimeout(abrir, 220);
    } else {
      abrir();
    }
  }, [panelConfiguracionVisible, perfilUsuario]);

  const cerrarOnboarding = useCallback(() => {
    setOnboardingVisible(false);
    setModoEdicionPerfil(false);
    setModoMetas(false);
  }, []);
  // Spec 128 (RF-2): callbacks estables para que el onboarding (con memo) no se redibuje en cada cambio de pestaña.
  const avisarMetasGuardadas = useCallback(() => setVersionMetas((v) => v + 1), []);
  const completarOnboarding = useCallback(
    (nuevoPerfil) => {
      if (nuevoPerfil) setPerfilUsuario(nuevoPerfil);
      cerrarOnboarding();
    },
    [cerrarOnboarding]
  );

  // Spec 093 (RF-4): «Completar perfil» abre siempre el alta completa (ni edición ni metas).
  const abrirAltaCompleta = useCallback(() => {
    if (timerTransicionModalRef.current) {
      clearTimeout(timerTransicionModalRef.current);
    }
    const abrir = () => {
      setModoEdicionPerfil(false);
      setModoMetas(false);
      setOnboardingVisible(true);
    };
    if (panelConfiguracionVisible) {
      setPanelConfiguracionVisible(false);
      timerTransicionModalRef.current = setTimeout(abrir, 220);
    } else {
      abrir();
    }
  }, [panelConfiguracionVisible]);

  // Spec 093 (RF-3): «Saltar por ahora» guarda la marca para no volver a abrir la bienvenida.
  // Si el guardado falla, se cierra igual y no se persiste nada.
  const saltarOnboarding = useCallback(async () => {
    try {
      const perfil = await marcarOnboardingSaltado();
      if (perfil) setPerfilUsuario(perfil);
    } catch (error) {
      console.error('No se pudo guardar «Saltar por ahora»:', error);
    } finally {
      cerrarOnboarding();
    }
  }, [cerrarOnboarding]);

  useEffect(() => {
    return () => {
      if (timerTransicionModalRef.current) {
        clearTimeout(timerTransicionModalRef.current);
      }
    };
  }, []);

  // Estados separados para el año del widget de Inicio y el año del Heatmap (RF-1, RF-4)
  const fechaHoy = obtenerFechaLocal();
  const anioActual = Number(fechaHoy.slice(0, 4));
  const [anioHeatmap, setAnioHeatmap] = useState(anioActual);
  const [resumenAnioActual, setResumenAnioActual] = useState({});
  // Spec 116: el año actual y, en los primeros 21 días de enero, también el anterior; y el total de días activos.
  const [resumenReciente, setResumenReciente] = useState(null);
  const [actividadTotal, setActividadTotal] = useState(null);
  // Spec 116: Inicio no se remonta al restaurar un respaldo; este contador le pide releer la clave de constancia.
  const [versionConstancia, setVersionConstancia] = useState(0);
  const [resumenAnual, setResumenAnual] = useState({});
  // Spec 077: corte de RF-2 y metas, para que el resumen de un día vacío diga lo mismo que el mapa.
  const [contextoHabitos, setContextoHabitos] = useState(null);
  // Spec 123: áreas de «Qué cuenta en tu día» (las seis hasta cargar).
  const { areas: areasActivas, cargado: areasCargadas } = useAreasActivas();

  // Spec 077: el año del heatmap se lee desde un ref para que el aviso de hábitos no use uno viejo,
  // y un contador descarta los refrescos que terminan después de uno más nuevo.
  const anioHeatmapRef = useRef(anioHeatmap);
  const peticionHabitosRef = useRef(0);
  useEffect(() => {
    anioHeatmapRef.current = anioHeatmap;
  }, [anioHeatmap]);

  // Recálculo reactivo y concurrente de los resúmenes de hábitos
  const refrescarHabitosConcurrentes = useCallback(
    async (nuevoAnioHeatmap) => {
      const anio = nuevoAnioHeatmap ?? anioHeatmapRef.current;
      const esMismoAnio = anio === anioActual;
      peticionHabitosRef.current += 1;
      const peticion = peticionHabitosRef.current;

      // Metas, agua y estudio se leen una vez y se comparten entre los dos años (Spec 077).
      // Spec 123: las áreas marcadas se leen frescas en cada refresco (al cambiarlas, `guardarAreas` avisa).
      const [metas, agua, sesiones, checkins, entrenos, comidasTodas, areasActivas] = await Promise.all([
        cargarMetasMapaCalor(),
        cargarAgua(),
        cargarSesionesEstudio(),
        cargarCheckins(),
        cargarEntrenamientos(),
        cargarComidas(),
        cargarAreas(),
      ]);
      // Spec 090: los check-ins entran en el resumen y en el corte de `calcularContextoHabitos`.
      const opciones = {
        ...metas,
        agua,
        sesionesEstudio: sesiones,
        checkins,
        entrenamientos: entrenos,
        comidas: comidasTodas,
        areasActivas,
      };
      // Spec 116 (B1): en los primeros 21 días de enero también hace falta diciembre (ventana, semana pasada, regreso).
      const hoyRefresco = obtenerFechaLocal();
      const anioRefresco = Number(hoyRefresco.slice(0, 4));
      const conAnioAnterior = necesitaAnioAnterior(hoyRefresco);
      const anioAnterior = anioRefresco - 1;

      const [delAnioActual, delAnioSeleccionado, delAnioAnterior] = await Promise.all([
        obtenerResumenAnualHabitos(anioActual, opciones),
        esMismoAnio
          ? Promise.resolve(null)
          : obtenerResumenAnualHabitos(anio, opciones),
        conAnioAnterior && anio !== anioAnterior
          ? obtenerResumenAnualHabitos(anioAnterior, opciones)
          : Promise.resolve(null),
      ]);

      if (peticion !== peticionHabitosRef.current) return;
      setResumenAnioActual(delAnioActual);
      setResumenReciente(
        conAnioAnterior
          ? { ...(delAnioAnterior ?? delAnioSeleccionado ?? {}), ...delAnioActual }
          : delAnioActual
      );
      // Spec 116 (B2): días con actividad de todo el historial, en un solo pase.
      setActividadTotal(
        contarDiasConActividadTotal(
          { entrenamientos: entrenos, comidas: comidasTodas, agua, sesionesEstudio: sesiones, checkins },
          { hoy: hoyRefresco }
        )
      );
      setResumenAnual(esMismoAnio ? delAnioActual : delAnioSeleccionado);
      setContextoHabitos(calcularContextoHabitos(opciones));
    },
    [anioActual]
  );

  // Spec 077 (RF-7): agua, metas y perfil avisan al guardar; el mapa se recalcula al momento.
  useRefrescoHabitos(refrescarHabitosConcurrentes);

  const sincronizarDatos = useCallback(async () => {
    // Spec 054: el finally marca la carga como terminada aunque falle la lectura,
    // así las vistas no se quedan sin estado vacío para siempre.
    try {
      const [
        listaGuardada,
        diasActivos,
        comidasGuardadas,
        cambiosGuardados,
        perfilCargado,
        sesionesCargadas,
        materiasCargadas,
        metaEstudioCargada,
      ] = await Promise.all([
        cargarEntrenamientos(),
        obtenerDiasConActividad(),
        cargarComidas(),
        cargarCambiosFisicos(),
        cargarPerfilUsuario(),
        cargarSesionesEstudio(),
        cargarMaterias(),
        cargarMetaEstudio(),
        refrescarHabitosConcurrentes(),

      ]);
      setEntrenamientos(listaGuardada);
      setDiasConActividad(diasActivos);
      setComidas(comidasGuardadas);
      setCambiosFisicos(cambiosGuardados);
      setPerfilUsuario(perfilCargado);
      setSesionesEstudio(sesionesCargadas);
      setMateriasEstudio(materiasCargadas);
      setMetaEstudioMin(metaEstudioCargada);

      // Defensa 7: Activar onboarding únicamente tras resolver la carga asíncrona si no se ha completado
      // Spec 093: tampoco si el usuario eligió «Saltar por ahora».
      if (debeAbrirBienvenida(perfilCargado)) {
        setModoEdicionPerfil(false);
        setOnboardingVisible(true);
      }
    } finally {
      setDatosEstudioCargados(true);
    }
  }, [refrescarHabitosConcurrentes]);

  // Spec 116: tras «Restaurar respaldo», además de releer los datos, Inicio relee la clave de constancia.
  const manejarDatosRestaurados = useCallback(async () => {
    setVersionConstancia((v) => v + 1);
    return sincronizarDatos();
  }, [sincronizarDatos]);

  useEffect(() => {
    // Spec 064: un fallo inesperado se registra en lugar de quedar como rechazo sin manejar.
    sincronizarDatos().catch((error) => console.error('Error al sincronizar datos:', error));
  }, [sincronizarDatos]);

  // Spec 103 (RF-6): tras «Borrar todos los datos» (con éxito o no) se vacía lo que hay en memoria,
  // se remonta el árbol de vistas (un análisis en curso se descarta al desmontar), se vuelve a Inicio
  // y se relee todo. Sin perfil, `sincronizarDatos` abre la bienvenida.
  const manejarDatosBorrados = useCallback(() => {
    // Las vistas muestran su estado de carga hasta que `sincronizarDatos` termine (lo marca su finally).
    setDatosEstudioCargados(false);
    // Una petición de hábitos en curso se descarta (su resultado sería de antes del borrado).
    peticionHabitosRef.current += 1;
    setResumenAnioActual({});
    setResumenReciente(null);
    setActividadTotal(null);
    setResumenAnual({});
    setContextoHabitos(null);
    setPanelConfiguracionVisible(false);
    setSeccionConfiguracion(null);
    setEntrenamientos([]);
    setDiasConActividad([]);
    setComidas([]);
    setCambiosFisicos([]);
    setSesionesEstudio([]);
    setMateriasEstudio([]);
    setMetaEstudioMin(META_ESTUDIO_POR_DEFECTO);
    // El cronómetro vive en App (no se remonta con las vistas): se relee tras el borrado.
    recargarCrono();
    setPerfilUsuario(PERFIL_USUARIO_BASE);
    setEnLiveMode(false);
    navegar('bienvenida');
    setVersionDatos((v) => v + 1);
    setVersionConstancia((v) => v + 1);
    // Defensa 9: la bienvenida (otro Modal) se abre cuando Configuración ya se cerró.
    if (timerTransicionModalRef.current) clearTimeout(timerTransicionModalRef.current);
    timerTransicionModalRef.current = setTimeout(() => {
      timerTransicionModalRef.current = null;
      sincronizarDatos().catch((error) => console.error('Error al sincronizar datos:', error));
    }, 220);
  }, [navegar, sincronizarDatos, recargarCrono]);

  // Spec 114 (RF-1): Estudio cambia la meta; se guarda y llega a Inicio al momento.
  const cambiarMetaEstudio = useCallback(async (minutos) => {
    const guardada = await guardarMetaEstudio(minutos);
    setMetaEstudioMin(guardada);
  }, []);

  // Soporte Android-First: BackHandler retorna a bienvenida antes de salir de la app (RF-4, Spec 010)
  useEffect(() => {
    const onBackPress = () => {
      if (onboardingVisible) {
        // Spec 107 (RF-1, I6): en «Editar perfil» y en las metas el Atrás lo atiende el
        // `onRequestClose` del modal (retrocede un paso o pregunta antes de descartar); aquí no se cierra.
        // En el alta nueva bloquea la salida accidental durante la calibración inicial.
        return true;
      }
      if (panelConfiguracionVisible) {
        setPanelConfiguracionVisible(false);
        return true;
      }
      if (enLiveMode) {
        return false; // LiveModeModal intercepta su propio BackHandler
      }
      if (vistaActiva !== 'bienvenida') {
        navegar('bienvenida');
        return true; // Intercepta el botón Atrás y regresa al dashboard de inicio
      }
      return false; // Permite el comportamiento nativo de salida en 'bienvenida'
    };

    const suscripcion = BackHandler.addEventListener(
      'hardwareBackPress',
      onBackPress
    );
    return () => suscripcion.remove();
  }, [
    vistaActiva,
    enLiveMode,
    panelConfiguracionVisible,
    onboardingVisible,
    navegar,
  ]);

  const manejarCambiarAnioHeatmap = useCallback(
    async (nuevoAnio) => {
      setAnioHeatmap(nuevoAnio);
      anioHeatmapRef.current = nuevoAnio;
      await refrescarHabitosConcurrentes(nuevoAnio);
    },
    [refrescarHabitosConcurrentes]
  );

  const manejarAlternarDescanso = useCallback(
    async (fecha) => {
      await alternarDiaDescanso(fecha);
      const [diasActualizados] = await Promise.all([
        obtenerDiasConActividad(),
        refrescarHabitosConcurrentes(),

      ]);
      setDiasConActividad(diasActualizados);
    },
    [refrescarHabitosConcurrentes]
  );

  const entrenamientosDeHoy = useMemo(
    () => entrenamientos.filter((item) => item.fecha === fechaHoy),
    [entrenamientos, fechaHoy]
  );

  const comidasDeHoy = useMemo(
    () => comidas.filter((item) => item.fecha === fechaHoy),
    [comidas, fechaHoy]
  );

  const sesionesEstudioDeHoy = useMemo(
    () => sesionesEstudio.filter((item) => item.fecha === fechaHoy),
    [sesionesEstudio, fechaHoy]
  );

  const cambiosFisicosDeHoy = useMemo(
    () => cambiosFisicos.filter((item) => item.fecha === fechaHoy),
    [cambiosFisicos, fechaHoy]
  );

  const minutosEstudioHoy = useMemo(
    () =>
      sesionesEstudioDeHoy.reduce((total, s) => {
        const m = Number(s?.minutos);
        return Number.isFinite(m) && m > 0 ? total + m : total;
      }, 0),
    [sesionesEstudioDeHoy]
  );

  // Spec 076: proteína de hoy para la «Siguiente acción» de Inicio.
  const proteinasHoy = useMemo(
    () => comidasDeHoy.reduce((acumulado, item) => acumulado + (Number(item.proteinas) || 0), 0),
    [comidasDeHoy]
  );

  // Spec 087: recordatorio diario (solo dispara; los datos se leen frescos al reprogramar).
  useRecordatorios({
    datosCargados: datosEstudioCargados,
    entrenamientos,
    comidas,
    sesionesEstudio,
    // Spec 118: «Pesarme» mira los cambios físicos de hoy y «Agua» la meta (que sale del perfil si no hay propia).
    cambiosFisicos,
    perfil: perfilUsuario,
    version: versionRecordatorios,
  });
  const horaRecordatorioAutomatica = useMemo(
    () => horaHabitual([...entrenamientos, ...comidas], fechaHoy),
    [entrenamientos, comidas, fechaHoy]
  );

  const caloriasHoy = useMemo(
    () =>
      comidasDeHoy.reduce(
        (acumulado, item) => acumulado + (Number(item.calorias) || 0),
        0
      ),
    [comidasDeHoy]
  );

  // Reactividad inmediata: al actualizar entrenamientos, recalcula los días activos y el resumen del heatmap (RF-1)
  const manejarEntrenamientosActualizados = useCallback(
    async (nuevaLista) => {
      setEntrenamientos(nuevaLista);
      const [diasActualizados] = await Promise.all([
        obtenerDiasConActividad(),
        refrescarHabitosConcurrentes(),

      ]);
      setDiasConActividad(diasActualizados);
    },
    [refrescarHabitosConcurrentes]
  );

  // Reactividad inmediata: al registrar o borrar comida, recalcula los días activos y el resumen del heatmap (RF-1)
  const manejarCambioComidas = useCallback(
    async (nuevaListaComidas) => {
      setComidas(nuevaListaComidas);
      const [diasActualizados] = await Promise.all([
        obtenerDiasConActividad(),
        refrescarHabitosConcurrentes(),

      ]);
      setDiasConActividad(diasActualizados);
    },
    [refrescarHabitosConcurrentes]
  );

  // Reactividad inmediata: al registrar cambio físico, actualiza resumen anual
  const manejarCambioFisico = useCallback(
    async (nuevaListaCambios) => {
      setCambiosFisicos(nuevaListaCambios);
      const [diasActualizados] = await Promise.all([
        obtenerDiasConActividad(),
        refrescarHabitosConcurrentes(),

      ]);
      setDiasConActividad(diasActualizados);
    },
    [refrescarHabitosConcurrentes]
  );

  // Spec 077: guardar, editar o borrar una sesión de estudio también recalcula el mapa.
  const manejarSesionesEstudioActualizadas = useCallback(
    (siguiente) => {
      setSesionesEstudio(siguiente);
      refrescarHabitosConcurrentes().catch((error) =>
        console.error('Error al refrescar el mapa de calor:', error)
      );
    },
    [refrescarHabitosConcurrentes]
  );

  const renderizarVista = (vista) => {
    if (vista === 'estudio') {
      return (
        <EstudioView
          sesionesExternas={sesionesEstudio}
          materiasExternas={materiasEstudio}
          datosCargados={datosEstudioCargados}
          onSesionesActualizadas={manejarSesionesEstudioActualizadas}
          onMateriasActualizadas={setMateriasEstudio}
          abrirAlEntrar={vista === vistaActiva && registroPendiente === 'estudio'}
          crono={crono}
          metaEstudioMin={metaEstudioMin}
          onCambiarMetaEstudio={cambiarMetaEstudio}
          onAbrirConfiguracion={abrirConfiguracionGemini}
        />
      );
    }

    if (vista === 'heatmap') {
      return (
        <HeatmapView
          resumenAnual={resumenAnual}
          contextoHabitos={contextoHabitos}
          areasActivas={areasActivas}
          anioSeleccionado={anioHeatmap}
          onCambiarAnio={manejarCambiarAnioHeatmap}
          fechaHoy={fechaHoy}
          onAlternarDescanso={manejarAlternarDescanso}
          onIrAFitnessTracker={irA.tracker}
          onIrANutricion={irA.nutricion}
          onVolver={irA.bienvenida}
        />
      );
    }

    if (vista === 'fisico') {
      return (
        <CambioFisicoView
          cargado={datosEstudioCargados}
          cambiosExternos={cambiosFisicos}
          entrenamientosHoy={entrenamientosDeHoy}
          comidasHoy={comidasDeHoy}
          perfilExterno={perfilUsuario}
          perfilUsuario={perfilUsuario}
          onCambioFisicoActualizado={manejarCambioFisico}
          onPerfilActualizado={setPerfilUsuario}
          onAbrirEdicionPerfil={abrirEdicionPerfil}
          onCompletarPerfil={abrirAltaCompleta}
          abrirAlEntrar={vista === vistaActiva && registroPendiente === 'peso'}
          onAbrirConfiguracion={abrirConfiguracionGemini}
        />
      );
    }

    if (vista === 'nutricion') {
      return (
        <NutricionView
          cargado={datosEstudioCargados}
          comidasExternas={comidas}
          perfilUsuario={perfilUsuario}
          onComidaRegistrada={manejarCambioComidas}
          onAbrirEdicionPerfil={abrirEdicionPerfil}
          versionMetas={versionMetas}
          onRecalcularMetas={abrirRecalculoMetas}
          onCompletarPerfil={abrirAltaCompleta}
          abrirAlEntrar={vista === vistaActiva && registroPendiente === 'comida'}
          onAbrirConfiguracion={abrirConfiguracionGemini}
          versionConfiguracion={versionConfiguracion}
        />
      );
    }

    if (vista === 'tracker') {
      return (
        <EntrenamientosView
          cargado={datosEstudioCargados}
          entrenamientos={entrenamientos}
          diasConActividad={diasConActividad}
          onEntrenamientosActualizados={manejarEntrenamientosActualizados}
          onLiveModeChange={setEnLiveMode}
          onAbrirConfiguracion={abrirConfiguracionGemini}
          resumenHabitos={resumenReciente ?? resumenAnioActual}
        />
      );
    }

    return (
      <MenuBienvenida
        areasActivas={areasActivas}
        fechaHoy={fechaHoy}
        totalEjerciciosHoy={entrenamientosDeHoy.length}
        totalDiasActivos={diasConActividad.length}
        caloriasHoy={caloriasHoy}
        comidasHoy={datosEstudioCargados ? comidasDeHoy.length : null}
        proteinasHoy={proteinasHoy}
        minutosEstudioHoy={minutosEstudioHoy}
        metaEstudioMin={metaEstudioMin}
        crono={crono}
        onIrAEstudio={irA.estudio}
        onRegistrar={registrarDesdeInicio}
        datosCargados={datosEstudioCargados}
        ultimoEjercicioHoy={entrenamientosDeHoy[0] || null}
        resumenAnual={resumenAnioActual}
        resumenReciente={resumenReciente}
        actividadTotal={actividadTotal}
        versionConstancia={versionConstancia}
        cambiosFisicos={cambiosFisicos}
        contextoHabitos={contextoHabitos}
        perfilUsuario={perfilUsuario}
        entrenamientos={entrenamientos}
        onAlternarDescanso={manejarAlternarDescanso}
        onIrAFitnessTracker={irA.tracker}
        onIrANutricion={irA.nutricion}
        onIrACambioFisico={irA.fisico}
        onIrAHeatmap={irA.heatmap}
        onAbrirConfiguracion={abrirConfiguracion}
        onAbrirConfiguracionIA={abrirConfiguracionGemini}
        onAbrirEdicionPerfil={abrirEdicionPerfil}
        onCompletarPerfil={abrirAltaCompleta}
      />
    );
  };

  return (
    <View style={styles.contenedorRoot}>
      <StatusBar style="light" />
      <View
        style={[
          styles.contenedorPrincipal,
          {
            paddingTop: insets.top,
            paddingLeft: Math.max(insets.left, TOKENS.layout.screenMargin),
            paddingRight: Math.max(insets.right, TOKENS.layout.screenMargin),
          },
        ]}
      >
        <View style={styles.areaContenido}>
          {/* Spec 129: la pestaña activa y las preparadas (ocultas: sin toques, foco ni lector de pantalla). */}
          {/* Spec 109 (RF-4): una sola zona principal; dentro, solo la pestaña activa está visible (Spec 129). */}
          <View role="main" style={styles.areaTransicion}>
            {pestanasMontadas(preparadas, vistaActiva).map((id) => {
              const visible = id === vistaActiva;
              return (
                <Activity
                  key={`${id}-${preparadas[id]?.gen ?? 0}-${versionDatos}`}
                  mode={visible ? 'visible' : 'hidden'}
                >
                  <ContextoPestanaVisible.Provider value={visible}>
                    <FundidoPestana visible={visible} style={styles.areaTransicion}>
                      <PestanaCongelable activa={visible}>{renderizarVista(id)}</PestanaCongelable>
                    </FundidoPestana>
                  </ContextoPestanaVisible.Provider>
                </Activity>
              );
            })}
          </View>
        </View>

        {/* La barra flotante se oculta dinámicamente si el Live Mode está activo */}
        {!enLiveMode ? (
          <BarraNavegacionInferior
            vistaActiva={vistaActiva}
            onCambiarVista={navegar}
            contadorHoy={entrenamientosDeHoy.length}
            contadorComidasHoy={comidasDeHoy.length}
            contadorFisicoHoy={cambiosFisicosDeHoy.length}
            contadorEstudioHoy={sesionesEstudioDeHoy.length}
          />
        ) : null}
        {/* Spec 075: «Comida guardada», «Peso guardado»… encima de la barra (no en Live Mode). */}
        {!enLiveMode ? <ConfirmacionGuardado insetsBottom={insets.bottom} /> : null}
        {/* Spec 094: «Comida borrada · Deshacer» durante 5 s (15 s con lector de pantalla). */}
        {!enLiveMode ? <AvisoDeshacer insetsBottom={insets.bottom} /> : null}
      </View>

      <PanelConfiguracionLateral
        visible={panelConfiguracionVisible}
        onCerrar={cerrarConfiguracion}
        perfilUsuario={perfilUsuario}
        onEditarPerfil={abrirEdicionPerfil}
        onAbrirOnboardingPerfil={abrirEdicionPerfil}
        onAbrirEdicionPerfil={abrirEdicionPerfil}
        onDatosRestaurados={manejarDatosRestaurados}
        seccionInicial={seccionConfiguracion}
        onDatosBorrados={manejarDatosBorrados}
        onRecalcularMetas={abrirRecalculoMetas}
        onCompletarPerfil={abrirAltaCompleta}
        horaRecordatorioAutomatica={horaRecordatorioAutomatica}
        onCambioRecordatorios={avisarCambioRecordatorios}
        cambiosFisicos={cambiosFisicos}
      />

      <OnboardingBienvenidaModal
        visible={onboardingVisible}
        modoEdicion={modoEdicionPerfil}
        modo={modoMetas ? 'metas' : 'completo'}
        perfilInicial={perfilUsuario}
        areasActivas={areasCargadas ? areasActivas : undefined}
        onPerfilActualizado={setPerfilUsuario}
        onMetasGuardadas={avisarMetasGuardadas}
        onCompletado={completarOnboarding}
        onCerrar={cerrarOnboarding}
        onSaltar={saltarOnboarding}
      />
    </View>
  );
}

export default function App() {
  // Spec 024: precarga los sonidos de la interfaz una sola vez al arrancar.
  useEffect(() => {
    inicializarSonidos();
    // Spec 075: preferencia «Vibraciones».
    cargarHapticos();
    // Spec 103: tamaño de texto y «Quitar animaciones».
    cargarPreferenciasPantalla();
  }, []);

  // Spec 109 (RF-1, RF-3): flechas en grupos de radios, pestañas y mapa de calor. Solo web, una vez.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return undefined;
    return instalarTecladoGrupos(document);
  }, []);

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={styles.contenedorRoot}>
        <AppPrincipal />
        <RegionAnuncios />
        {/* Spec 096: en la web, los avisos de `mostrarAlerta` (encima de todo, también de Live Mode). */}
        <DialogoApp />
        <ConfigMovimientoReducido />
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  contenedorRoot: {
    flex: 1,
    backgroundColor: TOKENS.colors.canvas,
  },
  contenedorPrincipal: {
    flex: 1,
    backgroundColor: TOKENS.colors.canvas,
    paddingBottom: 0,
    width: '100%',
    maxWidth: 540,
    alignSelf: 'center',
  },
  areaContenido: {
    flex: 1,
  },
  areaTransicion: {
    flex: 1,
  },
});
