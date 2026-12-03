import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import Tocable from './base/Tocable';
import ModalAccesible from './ModalAccesible';
import { Text, TextInput } from './base/Texto';
import AvisoError from './base/AvisoError';
import Pulsable from './base/Pulsable';
import { Feather } from '@expo/vector-icons';
import CalculadoraPesoModal from './CalculadoraPesoModal';
import {
  eliminarSesionActivaDraft,
  guardarSesionActivaDraft,
} from '../services/storage';
import { mostrarAlerta } from '../utils/alertUtils';
import {
  vibrarConfirmacionBorrado,
  vibrarEjercicioCompletado,
  vibrarError,
  vibrarExito,
  vibrarSerieAgregada,
  vibrarSeleccionBascula,
} from '../services/haptics';
import { TOKENS } from '../theme/tokens';
import { useSafeInsets } from '../utils/useSafeInsets';
import { useAlturaTecladoAndroid } from '../utils/useAlturaTecladoAndroid';
import { anunciar, anunciarError } from '../utils/accesibilidad';
import { reproducirSonido } from '../services/sonidos';
import { etiquetaCampoSerie, etiquetaFechaConAnioSiOtro } from '../utils/etiquetasFecha';
import { esFechaValida, obtenerFechaLocal } from '../utils/dateUtilsLocal';
import { seriesCompletasDeRegistro } from '../utils/progresoEjercicio';
import { esEjercicioDeTiempo } from '../utils/ejercicioDeTiempo';
import {
  LETRA_TIPO,
  SIGNO_MENOS,
  cuentaParaRecords,
  pesoEfectivo,
  esTipoValido,
  etiquetaCirculoSerie,
  nombreTipo,
  opcionalesValidos,
  textoRpe,
} from '../utils/tipoSerie';
import { cargarAnotarRPE } from '../services/preferenciaRPE';
import { posicionOriginalRutina, superserieDelPaso } from '../utils/rutinas';
import HojaOpcionesSerie from './entrenamientos/HojaOpcionesSerie';
import { objetivoDeHoy } from '../utils/objetivoSerie';
import { useTemporizadorDescanso } from '../utils/useTemporizadorDescanso';
import { useEscalaEfectiva } from '../utils/escalaTexto';
import { ALTO_PANTALLA_BAJA, ESCALA_PIE_COMPACTO } from '../utils/pantallaBaja';
import FranjaDescanso from './entrenamientos/FranjaDescanso';
import Boton from './base/Boton';
import TarjetaUltimaSesion from './entrenamientos/TarjetaUltimaSesion';
import NotaEjercicio from './entrenamientos/NotaEjercicio';
import HojaComoSeHace from './entrenamientos/HojaComoSeHace';
import { pasosDeEjercicio } from '../constants/pasosEjercicio';
import { GUIA_PESO_GIMNASIO } from '../constants/planesCero';
import BotonesAjusteSerie from './entrenamientos/BotonesAjusteSerie';
import { enfocarPorEtiquetaDiferido } from '../utils/focoRespaldo';
import {
  MAX_SERIES,
  entradaConUnidad,
  limpiarDecimal,
  minutosEnCurso,
  numeroEstricto,
  segundosDesdeMinutos,
  soloCaracteresNumericos,
  traeUnidad,
} from '../utils/entradaNumerica';
import {
  motivoValorRaro,
  prepararSeriesParaGuardar,
  textoErroresSerie,
} from '../utils/validacionSeries';
import { PASO_PESO_KG, PASO_REPS, ajustarValor, marcarHecha } from '../utils/seriesRapidas';
import { avisoCopiasAlGuardar, esCopiaSinTocar, rellenarRepsObjetivo, sinCopiaAuto } from '../utils/copiaSerie';
import {
  filasCambiadas,
  filasDeSugerencia,
  filasSonSugerencia,
  textoSeriesSugerencia,
  todasSugerenciaSinTocar,
} from '../utils/progresionSugerida';
import AvisoSugerencia from './entrenamientos/AvisoSugerencia';
import { formatearPesoSerie, pesoATexto } from '../utils/formatoNumero';
import { anchoTextoEstimado } from '../utils/anchoTexto';
import { manejarEspacio } from '../utils/teclaEspacio';
import { nombreCanonicoEjercicio } from '../utils/nombresEjercicio';
import { esToqueDemasiadoPronto } from '../utils/guardaToqueFantasma';
import {
  DURACIONES_DESCANSO,
  cargarDescansoSegundos,
  guardarDescansoSegundos,
} from '../services/preferenciaDescanso';

// Spec 106 (B1): el peso de una serie va con hasta 2 decimales y coma («100,25»), con `pesoATexto` (formatoNumero).
const TEXTO_LISTO_TECLADO = 'Listo / Ocultar teclado';
// Spec 142: marcador del campo de peso vacío en un ejercicio con el propio cuerpo (antes «PC»).
export const MARCADOR_MI_PESO = 'Mi peso';
// Spec 280 (CA-5): tras saltar un ejercicio, se ignoran «Saltar ejercicio» y «Cómo se hace» durante este tiempo.
const ESPERA_TRAS_SALTAR_MS = 600;
const etiquetaDuracion = (s) => (s === 0 ? 'Sin descanso' : `${s} s`);
const nombreDuracion = (s) => (s === 0 ? 'Sin descanso' : `${s} segundos`);

/**
 * Spec 101, RF-10: anuncio tras guardar. Sin rutina, «Ejercicio guardado»; con siguiente,
 * «Ejercicio guardado. Sigue X» (o «Nuevo récord en Y. Sigue X» en un solo anuncio); en el último, «… Rutina terminada».
 */
export function textoGuardadoRutina({ enRutina, siguiente, resultado, nombre }) {
  if (!enRutina) return 'Ejercicio guardado';
  if (!siguiente) return 'Ejercicio guardado. Rutina terminada';
  if (resultado && typeof resultado === 'object' && resultado.record) {
    return `Nuevo récord en ${nombre}. Sigue ${nombreCanonicoEjercicio(siguiente.ejercicio)}`;
  }
  return `Ejercicio guardado. Sigue ${nombreCanonicoEjercicio(siguiente.ejercicio)}`;
}

// Spec 245: las constantes de «pantalla baja» viven en utils/pantallaBaja. Spec 287: Nutrición y Entrenos ya no las usan.
export { ALTO_PANTALLA_BAJA, ESCALA_PIE_COMPACTO };
// Spec 199 (CA-1): tiempo durante el que se vuelve a comprobar que la serie en curso se ve (el pie puede crecer).
export const VENTANA_MOSTRAR_SERIE_MS = 1500;

export default function LiveModeModal({
  visible,
  ejercicioActivo,
  draftInicial = null,
  registroEditando = null,
  fechaRegistro = null,
  ultimaSesion = null,
  estancado = null,
  onTerminarEjercicio,
  onDescartarEjercicio,
  // Spec 101: rutina en curso `{ id, nombre, ejercicios, indice }` (null sin rutina) y «Saltar ejercicio».
  rutinaEnCurso = null,
  onSaltarEjercicio,
  // Spec 105a: mejor peso anterior de este ejercicio (sin el registro en edición) para el «¿Seguro?».
  pesoMaximoPrevio = null,
  // Spec 273b (CA-4): sugerencia guardada de «Mi próxima sesión» (null: todo como antes).
  sugerencia = null,
  // Spec 275 (CA-3): objetivo de la regla de la 271 (sin valor por defecto: `undefined` usa la Spec 083; `null`, ninguno).
  objetivoProgresion,
}) {
  const insets = useSafeInsets();
  const alturaTecladoAndroid = useAlturaTecladoAndroid();
  const esEdicion = Boolean(registroEditando);
  // Spec 105a: con peso corporal una fila con reps y sin peso se guarda con peso 0.
  const corporal = ejercicioActivo?.implemento === 'Corporal';
  // Spec 051: registrar un día pasado de la tira; sin temporizador de descanso (se anota a posteriori).
  const fechaRegistroValida = !esEdicion && esFechaValida(fechaRegistro) ? fechaRegistro : null;
  const registroPasado = Boolean(fechaRegistroValida) && fechaRegistroValida !== obtenerFechaLocal();
  const sinDescanso = esEdicion || registroPasado;
  const guardandoRef = useRef(false);
  // Spec 171 (CA-1): hora del último guardado; un segundo toque pegado al primero no guarda otra vez.
  const ultimoGuardadoRef = useRef(0);
  // Spec 280 (CA-5): hora del último salto; un segundo toque pegado no salta otra vez ni abre «Cómo se hace».
  const saltoRecienteRef = useRef(0);
  const eligioDuracionRef = useRef(false);
  const [duracionDescanso, setDuracionDescanso] = useState(null);
  const temporizador = useTemporizadorDescanso({
    onTerminar: () => {
      reproducirSonido('exito');
      vibrarExito();
      anunciar('Descanso terminado');
    },
  });
  const { saltar: saltarDescanso, iniciar: iniciarDescanso } = temporizador;
  const [series, setSeries] = useState([]);
  const [errorValidacion, setErrorValidacion] = useState('');
  // Spec 108 (B2): sube con cada intento fallido para que el mismo error se vuelva a anunciar.
  const [intentoError, setIntentoError] = useState(0);
  // Spec 105a: errores por fila y campo `{ [indice]: { peso?, repeticiones? } }`.
  const [seriesInvalidas, setSeriesInvalidas] = useState({});
  // Spec 120 (RF-2): último campo de serie enfocado `{ idx, campo }`; los botones ± actúan sobre él.
  const [campoActivo, setCampoActivo] = useState(null);
  // Revisión: en nativo los ± de la barra del teclado solo salen con el foco en un campo de serie (no en la nota).
  // Es estado y no ref para que al perder el foco la barra se vuelva a pintar sin los ±.
  const [focoEnSerie, setFocoEnSerie] = useState(false);
  const { width: anchoVentana, height: altoVentana } = useWindowDimensions();
  const [tecladoVisible, setTecladoVisible] = useState(false);
  // Spec 133: con la ventana baja (< 700 px) la cabecera y la barra fija se compactan. Con el teclado a la vista se
  // conserva el valor de antes (en la web el teclado encoge la ventana y haría saltar la maquetación).
  const escalaTexto = useEscalaEfectiva();
  const esVentanaBaja = altoVentana < ALTO_PANTALLA_BAJA || escalaTexto >= ESCALA_PIE_COMPACTO;
  const [pantallaBaja, setPantallaBaja] = useState(esVentanaBaja);
  if (!tecladoVisible && esVentanaBaja !== pantallaBaja) setPantallaBaja(esVentanaBaja);
  const [calculadoraVisible, setCalculadoraVisible] = useState(false);
  // Spec 121 (RF-2): fila con la hoja «Más opciones» abierta (null si está cerrada) y la preferencia del RPE.
  const [opcionesIdx, setOpcionesIdx] = useState(null);
  const [anotarRPE, setAnotarRPE] = useState(false);
  // Spec 125 (RF-4): hoja «Cómo se hace» del ejercicio activo.
  const [comoSeHaceVisible, setComoSeHaceVisible] = useState(false);
  // Spec 105b: alto real del pie para que la última fila nunca quede detrás (solo cambia si cambia el alto).
  const [altoPie, setAltoPie] = useState(0);
  const altoPieRef = useRef(0);
  // Spec 105b, red de seguridad: al abrir, si la primera fila queda bajo el pie, se desplaza una sola vez
  // (sin animación) hasta que se vea. Medidas en refs: no provocan renders.
  const medidasRef = useRef({ tablaY: null, filaY: null, filaAlto: null, scrollAlto: null });
  // Spec 199: declaradas antes de las medidas, que las usan.
  const seriesRef = useRef([]);
  const scrollYRef = useRef(0);
  const desplazadoRef = useRef(false);
  const comprobarPrimeraFila = useCallback(() => {
    if (desplazadoRef.current) return;
    const { tablaY, filaY, filaAlto, scrollAlto } = medidasRef.current;
    const pie = altoPieRef.current;
    if ([tablaY, filaY, filaAlto, scrollAlto].some((v) => v === null) || pie <= 0) return;
    desplazadoRef.current = true;
    const fondoFila = tablaY + filaY + filaAlto;
    const visibleHasta = scrollAlto - pie;
    if (fondoFila > visibleHasta) {
      const y = fondoFila - visibleHasta + TOKENS.spacing.md;
      scrollYRef.current = y;
      scrollRef.current?.scrollTo?.({ y, animated: false });
    }
  }, []);
  // Spec 199 (CA-1): tras marcar una serie o «Agregar serie», la primera fila sin marcar se ve entera sobre el pie.
  // La marca dura VENTANA_MOSTRAR_SERIE_MS (o hasta que se arrastre la lista) y se recalcula con cada medida nueva,
  // porque la franja de descanso hace crecer el pie justo después de marcar.
  const filasMedidasRef = useRef({});
  const mostrarSiguienteRef = useRef(false);
  const temporizadorMostrarRef = useRef(null);
  const intentarMostrarSiguiente = useCallback(() => {
    if (!mostrarSiguienteRef.current) return;
    const idx = (seriesRef.current ?? []).findIndex((s) => s?.hecha !== true);
    if (idx < 0) return;
    const fila = filasMedidasRef.current[idx];
    const { tablaY, scrollAlto } = medidasRef.current;
    const pie = altoPieRef.current;
    if (!fila || tablaY === null || scrollAlto === null || pie <= 0) return;
    const arriba = tablaY + fila.y;
    const abajo = arriba + fila.alto;
    const altoVisible = scrollAlto - pie;
    let y = null;
    if (abajo > scrollYRef.current + altoVisible) y = abajo - altoVisible + TOKENS.spacing.md;
    else if (arriba < scrollYRef.current) y = Math.max(0, arriba - TOKENS.spacing.md);
    if (y === null) return;
    scrollYRef.current = y;
    scrollRef.current?.scrollTo?.({ y, animated: true });
  }, []);
  const pedirMostrarSiguiente = () => {
    mostrarSiguienteRef.current = true;
    clearTimeout(temporizadorMostrarRef.current);
    temporizadorMostrarRef.current = setTimeout(() => {
      mostrarSiguienteRef.current = false;
      temporizadorMostrarRef.current = null;
    }, VENTANA_MOSTRAR_SERIE_MS);
    intentarMostrarSiguiente();
  };
  const dejarDeMostrar = () => {
    mostrarSiguienteRef.current = false;
    clearTimeout(temporizadorMostrarRef.current);
    temporizadorMostrarRef.current = null;
  };
  useEffect(() => () => clearTimeout(temporizadorMostrarRef.current), []);
  const medirFila = (idx) => (e) => {
    const layout = e?.nativeEvent?.layout;
    if (!layout) return;
    filasMedidasRef.current = { ...filasMedidasRef.current, [idx]: { y: layout.y, alto: layout.height } };
    intentarMostrarSiguiente();
  };
  const medirPie = useCallback(
    (e) => {
      const alto = Math.round(e?.nativeEvent?.layout?.height ?? 0);
      if (alto > 0 && alto !== altoPieRef.current) {
        altoPieRef.current = alto;
        setAltoPie(alto);
        comprobarPrimeraFila();
        intentarMostrarSiguiente();
      }
    },
    [comprobarPrimeraFila, intentarMostrarSiguiente]
  );
  const medirEn = (clave, valor) => {
    if (typeof valor !== 'number' || !Number.isFinite(valor)) return;
    medidasRef.current = { ...medidasRef.current, [clave]: valor };
    comprobarPrimeraFila();
    intentarMostrarSiguiente();
  };
  const medirTabla = (e) => medirEn('tablaY', e?.nativeEvent?.layout?.y);
  const medirScroll = (e) => medirEn('scrollAlto', e?.nativeEvent?.layout?.height);
  const medirPrimeraFila = (e) => {
    const layout = e?.nativeEvent?.layout;
    if (!layout) return;
    medidasRef.current = { ...medidasRef.current, filaY: layout.y, filaAlto: layout.height };
    comprobarPrimeraFila();
  };
  const autoSaveTimerRef = useRef(null);
  // Spec 171 (CA-2): series que esperan el autoguardado, para escribirlas ya si la app se va al fondo.
  const seriesPendientesRef = useRef(null);
  const scrollRef = useRef(null);
  // Spec 101: filas (por índice) que ya arrancaron su descanso, una vez cada una. eliminarSerie renumera el conjunto.
  // Spec 225: el descanso solo arranca al marcar la serie como hecha.
  const filasCompletadasRef = useRef(new Set());
  const descansoActivoRef = useRef(false);

  // Spec 101: ejercicio actual de la rutina (null sin rutina o en edición) y el que viene detrás.
  const itemRutina = useMemo(
    () => (esEdicion || !rutinaEnCurso ? null : rutinaEnCurso.ejercicios?.[rutinaEnCurso.indice] ?? null),
    [rutinaEnCurso, esEdicion]
  );
  const siguienteRutina = itemRutina ? rutinaEnCurso.ejercicios[rutinaEnCurso.indice + 1] ?? null : null;
  // Spec 121 (B3): en una superserie, el descanso solo arranca tras el último ejercicio de cada ronda.
  const descansoEnSuperserie = itemRutina?.grupo !== undefined && !itemRutina?.descansoTras;
  const superserie = itemRutina ? superserieDelPaso(rutinaEnCurso) : null;
  const posicionRutina = itemRutina ? posicionOriginalRutina(rutinaEnCurso) : null;

  /**
   * Spec 121 (B2/B4): «La última vez» que ve esta pantalla. En un paso de ronda `r` de una superserie, la serie
   * `r` de aquella vez (la `ultimaSesion` ya viene sin los registros de hoy). Sin `seriesTodas` (llamadas antiguas),
   * `series`.
   */
  const ultimaVista = useMemo(() => {
    if (!ultimaSesion) return null;
    const todas = Array.isArray(ultimaSesion.seriesTodas) ? ultimaSesion.seriesTodas : ultimaSesion.series ?? [];
    const cuentan = Array.isArray(ultimaSesion.series) ? ultimaSesion.series : [];
    if (itemRutina?.grupo === undefined || !Number.isInteger(itemRutina?.ronda)) {
      return { ...ultimaSesion, seriesTodas: todas, series: cuentan };
    }
    // `series` sale de la serie de esa ronda (no del índice de las que cuentan, que se desfasa con un calentamiento).
    const desde = itemRutina.ronda - 1;
    const unaTodas = todas.slice(desde, desde + 1);
    if (unaTodas.length === 0) return null;
    const series = unaTodas.filter(cuentaParaRecords).map((s) => ({ peso: pesoEfectivo(s), repeticiones: s.repeticiones }));
    return { ...ultimaSesion, seriesTodas: unaTodas, series };
  }, [ultimaSesion, itemRutina]);
  // Spec 125 (B3, menor 3): las filas del plan leen el peso de la última vez con un ref, sin reiniciarse si cambia.
  // Va antes del efecto que crea las filas: los efectos corren en orden y el ref ya está al día.
  const ultimaVistaRef = useRef(null);
  useEffect(() => {
    ultimaVistaRef.current = ultimaVista;
  });
  // Spec 125: las filas tal como las preparó el plan; saltar sin tocarlas no pregunta (no lo escribió el usuario).
  // Spec 139: también las de cualquier rutina (rellenas igual que en el plan).
  const filasPlanRef = useRef(null);
  // Spec 273b: la sugerencia se lee por un ref en el efecto que crea las filas (sus dependencias no cambian).
  const sugerenciaRef = useRef(null);
  useEffect(() => {
    sugerenciaRef.current = sugerencia;
  });
  // Spec 273b (CA-6): las filas que se ven son las de la sugerencia (aviso arriba de la tabla).
  const [sugerenciaCargada, setSugerenciaCargada] = useState(false);
  // Spec 275 (CA-6 y CA-7): las filas vienen de «Usar lo de la última vez» desde la sugerencia; y las filas que puso
  // la app en la última carga (para preguntar antes de pisar cambios).
  const [ultimaVezDesdeSugerencia, setUltimaVezDesdeSugerencia] = useState(false);
  // Spec 280 (CA-1): el borrador ganó sobre una sugerencia usable que no coincide con sus filas.
  const [retomadoConSugerencia, setRetomadoConSugerencia] = useState(false);
  const filasCargadasRef = useRef(null);

  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setTecladoVisible(true)
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setTecladoVisible(false)
    );

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (!visible || !ejercicioActivo) {
      return;
    }
    // Spec 273b (CA-5): fuera del plan y de una superserie.
    const sugerenciaUsable =
      sugerenciaRef.current && itemRutina?.plan !== true && itemRutina?.grupo === undefined ? sugerenciaRef.current : null;
    let conSugerencia = false;
    let retomado = false;
    filasCargadasRef.current = null;

    if (registroEditando) {
      // Spec 031: en edición se cargan las series guardadas y nunca el borrador.
      // Spec 139: sin filas preparadas por la rutina.
      filasPlanRef.current = null;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- spec futura
      setSeries(
        // Spec 121 (B1): todas las series con su tipo, RPE y asistida, para que guardar no los pierda.
        seriesCompletasDeRegistro(registroEditando).map((s, idx) => ({
          serie: idx + 1,
          // Spec 106: en edición el peso guardado se muestra con coma.
          peso: String(s.peso).replace('.', ','),
          repeticiones: String(s.repeticiones),
          ...opcionalesValidos(s, { corporal: registroEditando?.implemento === 'Corporal' }),
        }))
      );
    } else if (
      draftInicial &&
      Array.isArray(draftInicial.seriesDetalle) &&
      draftInicial.seriesDetalle.length > 0
    ) {
      filasPlanRef.current = null;
      setSeries(draftInicial.seriesDetalle.map((s) => ({ ...s })));
      // Spec 273b (CA-10 y CA-12): el borrador gana; si sus filas son la sugerencia sin tocar, el aviso vuelve.
      conSugerencia = filasSonSugerencia(draftInicial.seriesDetalle, sugerenciaUsable, {
        conPeso: ejercicioActivo?.implemento !== 'Corporal',
      });
      // Spec 275 (C2): con el aviso de vuelta, se pregunta si luego se tocan las filas.
      if (conSugerencia) filasCargadasRef.current = draftInicial.seriesDetalle.map((f) => ({ ...f }));
      // Spec 280 (CA-1): con sugerencia y filas cambiadas, aviso «Retomaste tus series»; volver a ella pregunta.
      if (!conSugerencia && sugerenciaUsable) {
        retomado = true;
        filasCargadasRef.current = filasDeSugerencia(sugerenciaUsable, { conPeso: ejercicioActivo?.implemento !== 'Corporal' });
      }
    } else if (sugerenciaUsable) {
      // Spec 273b (CA-5): filas de la app con la sugerencia (mandan sobre la última vez y las series del ítem).
      // Saltar sin tocarlas no pregunta, como con las filas de una rutina (Spec 125/139).
      // Spec 275 (CA-5): peso corporal con columna de peso → «0» en cada fila.
      const filasSugerencia = filasDeSugerencia(sugerenciaUsable, { conPeso: ejercicioActivo?.implemento !== 'Corporal' });
      filasPlanRef.current = filasSugerencia;
      filasCargadasRef.current = filasSugerencia;
      setSeries(filasSugerencia);
      conSugerencia = true;
    } else if (itemRutina) {
      // Spec 125 (B3): filas del plan ya rellenas con las reps (o segundos) de la semana. En el gimnasio, el peso de
      // la última vez (si lo hay); en peso corporal y en segundos, sin peso.
      // Spec 139: igual en cualquier rutina; fuera del plan cada fila lleva `copiaAuto` (Spec 134), así al guardar
      // se preguntan las del final que no se tocaron ni se marcaron como hechas. El plan no cambia (sin `copiaAuto`).
      const deRutinaNormal = itemRutina.plan !== true;
      const reps =
        Number.isInteger(itemRutina.repeticiones) && itemRutina.repeticiones > 0 ? String(itemRutina.repeticiones) : '';
      // Spec 260 (CA-2): un ejercicio de tiempo (plancha) va en segundos aunque el ítem no traiga `segundos`.
      const deTiempo = itemRutina.segundos === true || esEjercicioDeTiempo(ejercicioActivo?.nombre);
      const conPeso = ejercicioActivo?.implemento !== 'Corporal' && !deTiempo;
      // Spec 261 (CA-3): la última vez se lee también sin peso (sus reps cuentan en peso corporal y en segundos).
      const previas = Array.isArray(ultimaVistaRef.current?.series) ? ultimaVistaRef.current.series : [];
      // Spec 261 (CA-3): en una rutina normal, sin última vez, el peso objetivo del ítem.
      const pesoObjetivo = deRutinaNormal && typeof itemRutina.pesoKg === 'number' ? pesoATexto(itemRutina.pesoKg) : '';
      const filasPlan = Array.from({ length: Math.max(1, Number(itemRutina.series) || 1) }, (_, idx) => {
        const previa = previas[idx] ?? previas[previas.length - 1];
        const repsPrevia = Number(previa?.repeticiones);
        return {
          serie: idx + 1,
          peso: !conPeso ? '' : previa && Number(previa.peso) > 0 ? pesoATexto(previa.peso) : previa ? '' : pesoObjetivo,
          // Spec 261 (CA-3): en una rutina normal, primero las reps de la última vez; el plan sigue con las suyas.
          repeticiones: deRutinaNormal && Number.isInteger(repsPrevia) && repsPrevia > 0 ? String(repsPrevia) : reps,
          // Spec 126 (RF-7): la fila de una plancha lleva ya el flag que se guarda con la serie.
          ...(deTiempo ? { segundos: true } : {}),
          ...(deRutinaNormal ? { copiaAuto: true } : {}),
        };
      });
      filasPlanRef.current = filasPlan;
      setSeries(filasPlan);
    } else {
      filasPlanRef.current = null;
      setSeries([
        {
          serie: 1,
          peso: '',
          repeticiones: '',
          // Spec 260 (CA-2): la primera fila de una plancha nace en segundos; «Añadir serie» copia el flag.
          ...(esEjercicioDeTiempo(ejercicioActivo?.nombre) ? { segundos: true } : {}),
        },
      ]);
    }
    setSugerenciaCargada(conSugerencia);
    setUltimaVezDesdeSugerencia(false);
    setRetomadoConSugerencia(retomado);
    setErrorValidacion('');
    setSeriesInvalidas({});
    setCampoActivo(null);
    setOpcionesIdx(null);
    // Spec 105b: cada apertura vuelve a comprobar una vez si la primera fila se ve.
    desplazadoRef.current = false;
    // Medidas del ejercicio nuevo; el alto del scroll no cambia entre ejercicios.
    medidasRef.current = { ...medidasRef.current, tablaY: null, filaY: null, filaAlto: null };
    // Spec 199: medidas de filas y marca de la serie en curso, de cero en cada apertura.
    filasMedidasRef.current = {};
    dejarDeMostrar();
    // Spec 194: al reanudar, las filas que estaban hechas cuentan como completadas (sin arrancar ningún descanso).
    filasCompletadasRef.current =
      !registroEditando && Array.isArray(draftInicial?.seriesDetalle) && draftInicial.seriesDetalle.length > 0
        ? new Set(draftInicial.seriesDetalle.flatMap((s, i) => (s?.hecha === true ? [i] : [])))
        : new Set();
  }, [visible, ejercicioActivo, draftInicial, registroEditando, itemRutina]);

  // Spec 101: lo último pintado.
  useEffect(() => {
    seriesRef.current = series;
    descansoActivoRef.current = temporizador.activo;
  });

  // Spec 101, RF-10: al pasar al siguiente ejercicio de la rutina, la pantalla empieza arriba.
  useEffect(() => {
    scrollYRef.current = 0;
    scrollRef.current?.scrollTo?.({ y: 0, animated: false });
    // Spec 105b: con las medidas que ya hay, comprueba si la primera fila se ve (las nuevas lo repiten).
    comprobarPrimeraFila();
  }, [ejercicioActivo, comprobarPrimeraFila]);

  // Spec 031: la duración del descanso se carga al abrir; hasta entonces no arranca la cuenta.
  useEffect(() => {
    if (!visible || esEdicion) return undefined;
    let vigente = true;
    eligioDuracionRef.current = false;
    cargarDescansoSegundos().then((segundos) => {
      // Si el usuario ya eligió antes de que cargara, se respeta su elección.
      if (vigente && !eligioDuracionRef.current) setDuracionDescanso(segundos);
    });
    return () => {
      vigente = false;
    };
  }, [visible, esEdicion]);

  useEffect(() => {
    if (!visible) saltarDescanso();
  }, [visible, saltarDescanso]);

  // Spec 121 (RF-5): «Anotar esfuerzo (RPE)» se lee al abrir (apagado por defecto).
  useEffect(() => {
    if (!visible) return undefined;
    let vigente = true;
    cargarAnotarRPE().then((activo) => {
      if (vigente) setAnotarRPE(activo);
    });
    return () => {
      vigente = false;
    };
  }, [visible]);

  const elegirDuracion = async (segundos) => {
    eligioDuracionRef.current = true;
    vibrarSeleccionBascula();
    setDuracionDescanso(segundos);
    if (segundos === 0) saltarDescanso();
    try {
      await guardarDescansoSegundos(segundos);
    } catch (err) {
      console.error('Error al guardar la duración del descanso:', err);
      mostrarAlerta('Error', 'No se pudo guardar la duración del descanso. Se usará solo en esta sesión.');
    }
  };

  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, []);

  const persistirDraftInmediato = useCallback(
    async (nuevasSeries) => {
      if (!ejercicioActivo || esEdicion) return;
      // Spec 101: con la rutina y todo vacío se guarda como lo deja avanzarRutina (sin series), para que al
      // reanudar no vuelvan valores ya borrados ni filas vacías sueltas.
      const rutinaSinNada =
        Boolean(rutinaEnCurso) &&
        (nuevasSeries || []).every((s) => !String(s?.peso ?? '').trim() && !String(s?.repeticiones ?? '').trim());
      try {
        await guardarSesionActivaDraft({
          idEjercicio: ejercicioActivo.id,
          ejercicio: ejercicioActivo.nombre,
          grupoMuscular: ejercicioActivo.grupoMuscular,
          implemento: ejercicioActivo.implemento,
          seriesDetalle: rutinaSinNada ? [] : nuevasSeries,
          iniciadoEn: draftInicial?.iniciadoEn || Date.now(),
          // Spec 051: si la app se cierra a mitad, el ejercicio se guarda con este día.
          fecha: fechaRegistroValida || obtenerFechaLocal(),
          // Spec 101, RF-12: la rutina en curso viaja en el borrador para reanudar en el mismo ejercicio.
          ...(rutinaEnCurso ? { rutina: rutinaEnCurso } : {}),
        });
      } catch (err) {
        console.error('Error al persistir borrador inmediato:', err);
      }
    },
    [ejercicioActivo, draftInicial, esEdicion, fechaRegistroValida, rutinaEnCurso]
  );

  const programarAutoSaveDebounce = useCallback(
    (nuevasSeries) => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
      if (esEdicion) return;
      seriesPendientesRef.current = nuevasSeries;
      autoSaveTimerRef.current = setTimeout(() => {
        autoSaveTimerRef.current = null;
        persistirDraftInmediato(nuevasSeries);
      }, 350);
    },
    [persistirDraftInmediato, esEdicion]
  );

  // Spec 171 (CA-2): si la app pasa al fondo o la pestaña se oculta (también al recargar), el borrador
  // pendiente se escribe ya en vez de esperar los 350 ms.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (estado) => {
      if (estado === 'active' || !autoSaveTimerRef.current) return;
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
      persistirDraftInmediato(seriesPendientesRef.current);
    });
    return () => sub?.remove?.();
  }, [persistirDraftInmediato]);

  const agregarSerie = () => {
    // Spec 092: tope antes de cualquier efecto (vibración, sonido o descanso).
    if (series.length >= MAX_SERIES) return;
    vibrarSerieAgregada();
    reproducirSonido('serie');
    // Spec 101: con rutina, si el descanso ya corre (arrancado al marcar una fila, Spec 225) no se reinicia ni se reanuncia.
    // Spec 120: si la última fila se marcó «hecha», su descanso ya corre y «Agregar serie» no lo reinicia.
    const descansoYaCorre =
      descansoActivoRef.current && (Boolean(itemRutina) || series[series.length - 1]?.hecha === true);
    // Spec 121 (B3): dentro de una ronda de superserie (sin ser el último) no se descansa.
    if (!sinDescanso && duracionDescanso > 0 && !descansoYaCorre && !descansoEnSuperserie) {
      iniciarDescanso(duracionDescanso);
      anunciar(`Descanso de ${duracionDescanso} segundos`);
      // Spec 225: este descanso es el de la última fila; marcarla después no lo vuelve a arrancar.
      filasCompletadasRef.current = new Set([...filasCompletadasRef.current, series.length - 1]);
    }
    setSeries((prev) => {
      const ultimaSerie = prev.length > 0 ? prev[prev.length - 1] : null;
      // Spec 121: la fila nueva no hereda el tipo, el RPE ni la asistida de la anterior.
      const nuevaSerie = {
        serie: prev.length + 1,
        peso: ultimaSerie ? String(ultimaSerie.peso ?? '') : '',
        repeticiones: ultimaSerie
          ? String(ultimaSerie.repeticiones ?? '')
          : '',
        // Spec 126 (RF-7): sí hereda la unidad: tras una serie en segundos, la nueva también lo es.
        ...(ultimaSerie?.segundos === true ? { segundos: true } : {}),
        // Spec 134 (E1): marca de pantalla de la copia con valores; tocar la fila la quita y al guardar sin tocarla se
        // pregunta. En edición no: no hay descanso ni casilla «hecha», y añadir una serie igual es lo normal.
        ...(!esEdicion && ultimaSerie && (String(ultimaSerie.peso ?? '').trim() || String(ultimaSerie.repeticiones ?? '').trim())
          ? { copiaAuto: true }
          : {}),
      };
      const actualizadas = [...prev, nuevaSerie];
      persistirDraftInmediato(actualizadas);
      // Spec 199: la fila nueva ya cuenta al buscar la serie en curso (se mide en su onLayout).
      seriesRef.current = actualizadas;
      return actualizadas;
    });
    if (!esEdicion) pedirMostrarSiguiente();
    setErrorValidacion('');
    setSeriesInvalidas({});
  };

  const eliminarSerie = (indice) => {
    vibrarSeleccionBascula();
    // Spec 101: el conjunto de filas completadas sigue a las filas al renumerarse.
    filasCompletadasRef.current = new Set(
      [...filasCompletadasRef.current].filter((i) => i !== indice).map((i) => (i > indice ? i - 1 : i))
    );
    // Spec 120: el campo activo sigue a su fila; si era la borrada, se olvida.
    setCampoActivo((prev) => {
      if (!prev || series.length <= 1) return prev;
      if (prev.idx === indice) return null;
      return prev.idx > indice ? { ...prev, idx: prev.idx - 1 } : prev;
    });
    setSeries((prev) => {
      if (prev.length <= 1) return prev;
      const filtradas = prev.filter((_, idx) => idx !== indice);
      const renumeradas = filtradas.map((item, idx) => ({
        ...item,
        serie: idx + 1,
      }));
      persistirDraftInmediato(renumeradas);
      return renumeradas;
    });
    setErrorValidacion('');
    setSeriesInvalidas({});
  };

  const actualizarCampoSerie = (indice, campo, valor) => {
    // Spec 138: solo se quitan letras, símbolos y emoji; coma, punto y menos se dejan para que la validación de la
    // Spec 105a avise («12,5» en reps da error, nunca 125; «-80» también).
    // Peso: con solo cifras, coma o punto se limpia como en la Spec 092 (hasta 2 decimales y con coma, Spec 106).
    // Spec 159: con letras o unidad («72.5kg», «10 reps», «40 s») se interpreta entero; si no se entiende, el campo
    // se queda como estaba. Sin letras, el filtro de la Spec 138 tecla a tecla.
    const texto = String(valor ?? '');
    let limpio;
    const filaEnSegundos = series[indice]?.segundos === true || itemRutina?.segundos === true;
    if (campo === 'repeticiones' && filaEnSegundos && texto.includes(':')) {
      // Spec 275 (CA-9): «1:30» son 90 s; un «M:» o «M:S» a medio teclear se conserva para seguir escribiendo.
      const enSegundosTexto = segundosDesdeMinutos(texto);
      if (enSegundosTexto !== null) limpio = enSegundosTexto;
      else if (minutosEnCurso(texto)) limpio = texto.trim();
      else return;
    } else if (traeUnidad(texto)) {
      const filaActual = series[indice];
      const tipo = campo === 'peso' ? 'peso' : filaActual?.segundos === true || itemRutina?.segundos === true ? 'segundos' : 'reps';
      const interpretado = entradaConUnidad(texto, tipo, { decimales: 2 });
      if (interpretado === null) return;
      limpio = interpretado;
    } else {
      const crudo = soloCaracteresNumericos(texto.trim());
      limpio =
        campo === 'peso' && !/[^0-9.,]/.test(crudo) ? limpiarDecimal(crudo, { decimales: 2 }).replace('.', ',') : crudo;
    }
    setSeries((prev) => {
      const actualizadas = prev.map((item, idx) => {
        if (idx !== indice) return item;
        // Spec 134 (E1): editada a mano, la fila deja de ser una copia.
        return {
          ...sinCopiaAuto(item),
          [campo]: limpio,
        };
      });
      programarAutoSaveDebounce(actualizadas);
      return actualizadas;
    });
    setErrorValidacion('');
    // Spec 105a: al editar un campo se quita solo el error de ese campo.
    setSeriesInvalidas((prev) => {
      if (!prev[indice]?.[campo]) return prev;
      const { [campo]: _quitado, ...resto } = prev[indice];
      const { [indice]: _fila, ...otras } = prev;
      return resto.peso || resto.repeticiones ? { ...otras, [indice]: resto } : otras;
    });
  };
  // Spec 275 (C1): al salir del campo, un «M:» o «M:S» a medio teclear pasa a segundos («1:» → 60, «1:3» → 63).
  const cerrarMinutos = (idx) => {
    const fila = seriesRef.current[idx];
    if (!fila || !(fila.segundos === true || itemRutina?.segundos === true) || !minutosEnCurso(fila.repeticiones)) return;
    const cerrado = segundosDesdeMinutos(fila.repeticiones, { alCerrar: true });
    if (cerrado !== null) actualizarCampoSerie(idx, 'repeticiones', cerrado);
  };

  // Spec 036/040: «La última vez» solo con la tabla sin tocar y fuera de edición.
  // Spec 101: con una rutina, la tabla sin tocar son sus filas preparadas vacías (quitar una vacía no la «toca»).
  const tablaVacia = series.every((s) => !String(s?.peso ?? '').trim() && !String(s?.repeticiones ?? '').trim());
  const tablaSinTocar = itemRutina
    ? tablaVacia && series.length >= 1 && series.length <= itemRutina.series
    : series.length === 1 && tablaVacia;
  // Spec 125 (B3): en los ejercicios del plan no se ofrecen «Repetir la última vez» ni «Usar objetivo».
  const mostrarUltima =
    !esEdicion && itemRutina?.plan !== true && Boolean(ultimaVista?.seriesTodas?.length) && tablaSinTocar;

  const repetirUltimaSesion = () => {
    if (!ultimaVista?.seriesTodas?.length) return;
    // Spec 121 (B2): copia el tipo y la asistida (y el RPE solo si se anota), nunca `hecha`.
    const nuevas = ultimaVista.seriesTodas.map((s, i) => {
      const { rpe, ...opcionales } = opcionalesValidos(s, { corporal });
      return {
        serie: i + 1,
        // Spec 280 (CA-4): en peso corporal sin lastre, peso vacío («Mi peso») en vez de «0».
        peso: corporal && !(Number(s.peso) > 0) ? '' : pesoATexto(s.peso),
        repeticiones: String(s.repeticiones),
        ...opcionales,
        ...(anotarRPE && rpe !== undefined ? { rpe } : {}),
      };
    });
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    setSeries(nuevas);
    persistirDraftInmediato(nuevas);
    setErrorValidacion('');
    setSeriesInvalidas({});
    vibrarSeleccionBascula();
    anunciar('Series de la última vez cargadas');
    return nuevas;
  };
  // Spec 273b (CA-7): deja las filas de la última vez; la sugerencia guardada no se borra.
  // Spec 275 (CA-6 y CA-7): pregunta si se tocaron las filas y el aviso se queda con «Volver a la sugerencia».
  const usarUltimaVez = () => {
    const cargar = () => {
      filasPlanRef.current = null;
      const nuevas = repetirUltimaSesion();
      setSugerenciaCargada(false);
      setUltimaVezDesdeSugerencia(true);
      filasCargadasRef.current = nuevas ?? null;
    };
    if (!filasCambiadas(seriesRef.current, filasCargadasRef.current)) {
      cargar();
      return;
    }
    mostrarAlerta('¿Cambiar tus series por las de la última vez?', 'Se pierden los cambios que hiciste.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cambiar', onPress: cargar },
    ]);
  };
  // Spec 275 (CA-7): vuelve a las filas de la sugerencia y al aviso de la Spec 273.
  const volverASugerencia = () => {
    const cargar = () => {
      if (!sugerencia) return;
      const filas = filasDeSugerencia(sugerencia, { conPeso: !corporal });
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
      filasPlanRef.current = filas;
      seriesRef.current = filas;
      setSeries(filas);
      persistirDraftInmediato(filas);
      setSugerenciaCargada(true);
      setUltimaVezDesdeSugerencia(false);
      setRetomadoConSugerencia(false);
      filasCargadasRef.current = filas;
      anunciar('Sugerencia cargada');
    };
    if (!filasCambiadas(seriesRef.current, filasCargadasRef.current)) {
      cargar();
      return;
    }
    mostrarAlerta('¿Cambiar tus series por la sugerencia?', 'Se pierden los cambios que hiciste.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cambiar', onPress: cargar },
    ]);
  };

  // Spec 083: objetivo de hoy por doble progresión; «Usar objetivo» lo carga como «Repetir».
  // Spec 125: en los ejercicios de segundos (planchas del plan) no hay objetivo.
  // Spec 126 (RF-7): también al editar (o retomar el borrador de) un registro con todas sus series en segundos.
  const enSegundos =
    itemRutina?.segundos === true || (series.length > 0 && series.every((s) => s?.segundos === true));
  const objetivo = useMemo(
    () =>
      esEdicion || enSegundos
        ? null
        : objetivoProgresion !== undefined
          ? objetivoProgresion
          : objetivoDeHoy(ultimaVista),
    [esEdicion, enSegundos, objetivoProgresion, ultimaVista]
  );
  // Spec 125 (B3, menor 2): «Subir a X kg» con su propia condición; solo cambia el peso de las filas de la rutina.
  // Revisión (M2): se oculta cuando todas las filas ya llevan el peso objetivo (o más).
  const filasConObjetivo =
    objetivo?.tipo === 'peso' &&
    series.length > 0 &&
    series.every((s, i) => {
      const meta = objetivo.series[i] ?? objetivo.series[objetivo.series.length - 1];
      return numeroEstricto(s?.peso) >= (Number(meta?.peso) || 0);
    });
  // Spec 180 (F3): en los planes en casa, un ejercicio corporal no enseña la columna de peso
  // (se guarda con peso 0); vuelve si alguna serie es asistida, porque ahí se anota la ayuda.
  const sinColumnaPeso = itemRutina?.plan === true && corporal && !series.some((s) => s?.asistida === true);
  // Spec 139: también en las rutinas normales (con las filas rellenas ya no salen «Repetir» ni «Usar objetivo»).
  // Spec 273b (CA-6): con la sugerencia a la vista, sin «Subir a X kg» (una sola propuesta).
  const avisoSubirPeso =
    Boolean(itemRutina) && !enSegundos && !sinColumnaPeso && objetivo?.tipo === 'peso' && !filasConObjetivo && !sugerenciaCargada;
  const pesoSubida = avisoSubirPeso ? Math.max(...objetivo.series.map((s) => Number(s.peso) || 0)) : 0;
  const subirPesoPlan = () => {
    if (!avisoSubirPeso) return;
    const objetivos = objetivo.series;
    const nuevas = seriesRef.current.map((s, i) => {
      const meta = objetivos[i] ?? objetivos[objetivos.length - 1];
      return Number(meta?.peso) > 0 ? { ...sinCopiaAuto(s), peso: pesoATexto(meta.peso) } : s;
    });
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    seriesRef.current = nuevas;
    setSeries(nuevas);
    persistirDraftInmediato(nuevas);
    setErrorValidacion('');
    setSeriesInvalidas({});
    vibrarSeleccionBascula();
    anunciar(`Peso subido a ${formatearPesoSerie(pesoSubida)} kg`);
  };
  const usarObjetivo = () => {
    if (!objetivo?.series?.length) return;
    const nuevas = objetivo.series.map((s, i) => ({
      serie: i + 1,
      // Spec 280 (CA-4): en peso corporal sin lastre, peso vacío («Mi peso») en vez de «0».
      peso: corporal && !(Number(s.peso) > 0) ? '' : pesoATexto(s.peso),
      repeticiones: String(s.repeticiones),
    }));
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    setSeries(nuevas);
    persistirDraftInmediato(nuevas);
    setErrorValidacion('');
    setSeriesInvalidas({});
    vibrarSeleccionBascula();
    anunciar('Objetivo de hoy cargado');
  };

  /**
   * Spec 120 (M5): valor de la vez anterior de la fila como número, o `null`. Sin valor de la última vez, las reps
   * de la rutina (Spec 101). En edición, `null`.
   */
  /**
   * Spec 121 (B2): la serie de la última vez para la fila `idx` (de `seriesTodas`). Si una es asistida y la otra no,
   * su peso no sirve (la ayuda no es lastre): se devuelve sin peso.
   */
  const anteriorDeFila = (idx, filas = series) => {
    const previa = ultimaVista?.seriesTodas?.[idx];
    if (!previa) return null;
    const asistidaFila = corporal && filas[idx]?.asistida === true;
    // Spec 180 (F3): sin columna de peso, no se rellena un lastre de la última vez que no se vería.
    if (Boolean(previa.asistida) === asistidaFila && !sinColumnaPeso) return previa;
    const { peso: _peso, ...sinPeso } = previa;
    return sinPeso;
  };
  const valorAnterior = (idx, campo) => {
    if (esEdicion) return null;
    const v = anteriorDeFila(idx)?.[campo];
    if (v === undefined || v === null) {
      if (campo === 'repeticiones' && Number.isInteger(itemRutina?.repeticiones) && itemRutina.repeticiones > 0) {
        return itemRutina.repeticiones;
      }
      return null;
    }
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };

  /**
   * Valor de la vez anterior para el placeholder de la fila (Spec 040, RF-10). Sin dato real, la unidad
   * («kg», «reps») en vez de un «0» que parezca un dato (Spec 112, RF-6).
   */
  const sinDato = (campo) => (campo === 'peso' ? 'kg' : enSegundos ? 'seg' : 'reps');
  const anterior = (idx, campo) => {
    if (esEdicion) return sinDato(campo);
    // Spec 125: en segundos el placeholder es la unidad.
    if (campo === 'repeticiones' && enSegundos) return 'seg';
    const n = valorAnterior(idx, campo);
    // Spec 105a: en peso corporal, sin valor anterior o con un 0, se muestra un marcador (Spec 142: «Mi peso»).
    if (campo === 'peso' && corporal && !(n > 0)) return MARCADOR_MI_PESO;
    if (n === null) return sinDato(campo);
    return campo === 'peso' ? pesoATexto(n) : String(n);
  };

  /**
   * Spec 120 (RF-1): casilla «hecha». Marcar rellena los vacíos con lo de la última vez (o las reps de la rutina),
   * marca la fila si queda válida y arranca el descanso si no hay otro en curso. Desmarcar no borra nada.
   */
  const alternarHecha = (idx) => {
    // Spec 134 (E1): marcar o desmarcar la casilla toca la fila: deja de ser una copia.
    const actuales = seriesRef.current.map((s, i) => (i === idx ? sinCopiaAuto(s) : s));
    const fila = actuales[idx];
    if (!fila || esEdicion) return;
    const numero = idx + 1;
    if (fila.hecha) {
      const nuevas = actuales.map((s, i) => (i === idx ? { ...s, hecha: false } : s));
      seriesRef.current = nuevas;
      setSeries(nuevas);
      // Spec 194: el borrador guarda la marca, así que desmarcar también se guarda al momento.
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
      persistirDraftInmediato(nuevas);
      vibrarSeleccionBascula();
      anunciar(`Serie ${numero} sin marcar`);
      return;
    }
    // Spec 121 (revisión): una fila vacía y sin opciones toma el tipo y la asistida de la última vez, como «Repetir»
    // (el RPE no: es de aquel día).
    const previa = ultimaVista?.seriesTodas?.[idx];
    const filaVacia = !String(fila.peso ?? '').trim() && !String(fila.repeticiones ?? '').trim();
    const sinOpciones = !('tipo' in fila) && !('asistida' in fila) && !('rpe' in fila);
    let base = actuales;
    if (previa && filaVacia && sinOpciones) {
      const { rpe: _rpe, ...heredadas } = opcionalesValidos(previa, { corporal });
      base = actuales.map((s, i) => (i === idx ? { ...s, ...heredadas } : s));
    }
    const resultado = marcarHecha(base, idx, {
      anterior: anteriorDeFila(idx, base),
      repsRutina: itemRutina?.repeticiones ?? null,
      corporal,
    });
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    // Spec 218 (CA-1) y Spec 280 (CA-6): las filas siguientes que rellenó la app (`copiaAuto`, con reps y sin peso)
    // toman el peso de esta, en cascada hasta la primera que no lo cumpla.
    const pesoHecha = String(resultado.series[idx]?.peso ?? '').trim();
    const copiarPeso =
      resultado.marcada && itemRutina?.segundos !== true && !corporal && !sinColumnaPeso && pesoHecha;
    const filaRellenable = (s) =>
      s.copiaAuto === true &&
      !s.hecha &&
      !String(s.peso ?? '').trim() &&
      String(s.repeticiones ?? '').trim() &&
      s.segundos !== true;
    let fin = idx + 1;
    if (copiarPeso) {
      while (fin < resultado.series.length && filaRellenable(resultado.series[fin])) fin += 1;
    }
    const finales =
      fin > idx + 1
        ? resultado.series.map((s, i) => (i > idx && i < fin ? { ...s, peso: pesoHecha } : s))
        : resultado.series;
    seriesRef.current = finales;
    setSeries(finales);
    persistirDraftInmediato(finales);
    if (!resultado.marcada) {
      // M7: lo rellenado se conserva; solo falta completar lo que falta.
      const mensaje = textoErroresSerie(numero, resultado.errores);
      setSeriesInvalidas((prev) => ({ ...prev, [idx]: resultado.errores }));
      setErrorValidacion(mensaje);
      setIntentoError((n) => n + 1);
      vibrarError();
      anunciarError(mensaje);
      return;
    }
    // Spec 199 (CA-1): la siguiente serie sin marcar se ve sobre el pie (también cuando crezca con el descanso).
    pedirMostrarSiguiente();
    // Spec 218 (CA-3): los ± dejan la serie hecha y pasan a la siguiente.
    setCampoActivo((prev) => (prev?.idx === idx ? (finales[idx + 1] ? { ...prev, idx: idx + 1 } : null) : prev));
    setSeriesInvalidas((prev) => {
      if (!prev[idx]) return prev;
      const { [idx]: _fila, ...otras } = prev;
      return otras;
    });
    setErrorValidacion('');
    vibrarSerieAgregada();
    reproducirSonido('serie');
    // Spec 225: marcar arranca (o reinicia) el descanso; volver a marcar una fila que ya lo arrancó, no (Spec 194).
    const yaCompletada = filasCompletadasRef.current.has(idx);
    filasCompletadasRef.current = new Set([...filasCompletadasRef.current, idx]);
    if (!sinDescanso && !descansoEnSuperserie && duracionDescanso > 0 && !yaCompletada) {
      iniciarDescanso(duracionDescanso);
      descansoActivoRef.current = true;
      anunciar(`Serie ${numero} hecha. Descanso de ${duracionDescanso} segundos`);
    } else {
      anunciar(`Serie ${numero} hecha`);
    }
  };

  /**
   * Spec 120 (RF-2): ±2,5 kg o ±1 rep sobre un campo. Parte de lo escrito o del gris de la última vez (M5) y pasa
   * por `actualizarCampoSerie`, así hereda la limpieza y el autoguardado.
   */
  const ajustarCampo = (idx, campo, signo) => {
    const fila = seriesRef.current[idx];
    if (!fila || (campo !== 'peso' && campo !== 'repeticiones')) return;
    // Spec 275 (CA-10): en una fila en segundos, ±5 s; un «M:» a medio teclear parte de sus segundos.
    const enSeg = campo === 'repeticiones' && (fila.segundos === true || itemRutina?.segundos === true);
    const delta = signo * (campo === 'peso' ? PASO_PESO_KG : enSeg ? 5 : PASO_REPS);
    const actual =
      enSeg && minutosEnCurso(fila[campo]) ? segundosDesdeMinutos(fila[campo], { alCerrar: true }) ?? '' : fila[campo];
    const nuevo = ajustarValor(actual, { campo, delta, base: valorAnterior(idx, campo) });
    // Dos toques antes del siguiente render suman dos veces.
    seriesRef.current = seriesRef.current.map((s, i) => (i === idx ? { ...s, [campo]: nuevo } : s));
    vibrarSeleccionBascula();
    actualizarCampoSerie(idx, campo, nuevo);
    anunciar(`Serie ${idx + 1}: ${nuevo} ${campo === 'peso' ? 'kg' : enSeg ? 'segundos' : 'repeticiones'}`);
  };
  /**
   * Spec 121 (RF-2): cambio de la hoja «Más opciones»: merge inmutable en la fila (`null` quita el campo) y
   * borrador al momento. En edición no hay borrador: se guarda al pulsar «Guardar cambios».
   */
  const cambiarOpcionesSerie = (idx, campos) => {
    const actuales = seriesRef.current;
    const fila = actuales[idx];
    if (!fila || !campos || typeof campos !== 'object') return;
    // Spec 134 (E1): cambiar el tipo, el RPE o la asistida toca la fila: deja de ser una copia.
    const nueva = { ...sinCopiaAuto(fila) };
    Object.entries(campos).forEach(([clave, valor]) => {
      if (valor === null || valor === undefined) delete nueva[clave];
      else nueva[clave] = valor;
    });
    const nuevas = actuales.map((s, i) => (i === idx ? nueva : s));
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    seriesRef.current = nuevas;
    setSeries(nuevas);
    persistirDraftInmediato(nuevas);
    vibrarSeleccionBascula();
    const numero = idx + 1;
    if ('tipo' in campos) anunciar(`Serie ${numero}: ${nombreTipo(nueva) || 'normal'}`);
    else if ('rpe' in campos) anunciar(nueva.rpe ? `Serie ${numero}: esfuerzo ${textoRpe(nueva).replace('@ ', '')}` : `Serie ${numero}: sin RPE`);
    else if ('asistida' in campos) anunciar(nueva.asistida ? `Serie ${numero}: asistida` : `Serie ${numero}: sin ayuda`);
  };
  /**
   * Spec 140 (CA-6): con una sola serie, «Eliminar serie» la deja en blanco (peso, reps y opciones). Solo conserva
   * `segundos`; sin `hecha` ni `copiaAuto`, y se olvidan la fila completada, el campo activo y sus errores.
   */
  const vaciarUnicaSerie = () => {
    const fila = seriesRef.current[0];
    const vacia = { serie: 1, peso: '', repeticiones: '', ...(fila?.segundos === true ? { segundos: true } : {}) };
    const nuevas = [vacia];
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    filasCompletadasRef.current = new Set();
    setCampoActivo(null);
    setSeriesInvalidas((prev) => {
      if (!prev[0]) return prev;
      const { 0: _fila, ...otras } = prev;
      return otras;
    });
    setErrorValidacion('');
    seriesRef.current = nuevas;
    setSeries(nuevas);
    persistirDraftInmediato(nuevas);
    vibrarSeleccionBascula();
    anunciar('Serie 1 vaciada');
  };
  const eliminarDesdeOpciones = () => {
    const idx = opcionesIdx;
    setOpcionesIdx(null);
    if (idx === null) return;
    if (series.length <= 1) {
      vaciarUnicaSerie();
      return;
    }
    eliminarSerie(idx);
    anunciar(`Serie ${idx + 1} eliminada`);
  };

  const ajustarCampoActivo = (signo) => {
    if (!campoActivo) return;
    ajustarCampo(campoActivo.idx, campoActivo.campo, signo);
  };

  /** M4: acciones del lector de pantalla de cada campo de serie. */
  const accionesCampo = (campo, idx) => {
    const enSeg = series[idx]?.segundos === true || itemRutina?.segundos === true;
    const unidad = campo === 'peso' ? '2,5 kg' : enSeg ? '5 s' : '1 rep';
    return [
      { name: 'sumar', label: `Sumar ${unidad}` },
      { name: 'restar', label: `Restar ${unidad}` },
      { name: 'increment', label: `Sumar ${unidad}` },
      { name: 'decrement', label: `Restar ${unidad}` },
    ];
  };
  const alAccionCampo = (idx, campo) => (e) => {
    const nombre = e?.nativeEvent?.actionName;
    if (nombre === 'sumar' || nombre === 'increment') ajustarCampo(idx, campo, 1);
    else if (nombre === 'restar' || nombre === 'decrement') ajustarCampo(idx, campo, -1);
  };

  const confirmarDescarte = () => {
    if (esEdicion) {
      mostrarAlerta('Descartar cambios', '¿Descartar los cambios?', [
        { text: 'Seguir editando', style: 'cancel' },
        {
          text: 'Descartar',
          style: 'destructive',
          onPress: () => {
            if (typeof onDescartarEjercicio === 'function') onDescartarEjercicio();
          },
        },
      ]);
      return;
    }
    // Spec 101, RF-11: con rutina, salir pregunta por la rutina; lo ya guardado se queda.
    mostrarAlerta(
      itemRutina ? 'Salir de la rutina' : 'Descartar sesión activa',
      itemRutina
        ? 'Este ejercicio no se guardará. Los que ya guardaste se quedan en tu historial.'
        : '¿Deseas descartar este ejercicio? Los datos de la sesión actual no se guardarán en tu historial.',
      [
        { text: itemRutina ? 'Continuar rutina' : 'Continuar sesión', style: 'cancel' },
        {
          text: itemRutina ? 'Salir' : 'Descartar',
          style: 'destructive',
          onPress: async () => {
            try {
              if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
              autoSaveTimerRef.current = null;
              saltarDescanso();
              await eliminarSesionActivaDraft();
              if (typeof onDescartarEjercicio === 'function') {
                onDescartarEjercicio();
              }
            } catch (err) {
              console.error('Error al descartar sesión activa:', err);
            }
          },
        },
      ]
    );
  };

  const saltoReciente = () => Date.now() - saltoRecienteRef.current < ESPERA_TRAS_SALTAR_MS;
  // Spec 101, RF-11: pasa al siguiente sin guardar; con algo escrito, antes pregunta.
  const saltarEjercicio = () => {
    if (!itemRutina || guardandoRef.current || saltoReciente()) return;
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    const saltar = () => {
      saltoRecienteRef.current = Date.now();
      saltarDescanso();
      if (typeof onSaltarEjercicio === 'function') onSaltarEjercicio();
    };
    const hayAlgo = series.some((s) => String(s?.peso ?? '').trim() || String(s?.repeticiones ?? '').trim());
    // Spec 139: las filas preparadas de cualquier rutina (solo se comparan peso y reps).
    const plan = filasPlanRef.current;
    const comoLasPreparoElPlan =
      Array.isArray(plan) &&
      plan.length === series.length &&
      series.every((s, i) => String(s?.peso ?? '') === plan[i].peso && String(s?.repeticiones ?? '') === plan[i].repeticiones) &&
      // Revisión (M1): una serie marcada como hecha sí cuenta como trabajo: se pregunta antes de saltar.
      !series.some((s) => s?.hecha === true);
    if (!hayAlgo || comoLasPreparoElPlan) {
      saltar();
      return;
    }
    mostrarAlerta('Saltar ejercicio', 'Lo que escribiste en este ejercicio no se guardará.', [
      // Se canceló el autoguardado pendiente: si sigue aquí, lo escrito vuelve al borrador.
      { text: 'Seguir aquí', style: 'cancel', onPress: () => persistirDraftInmediato(series) },
      { text: 'Saltar', style: 'destructive', onPress: saltar },
    ]);
  };

  // Ref con la versión más reciente: el BackHandler no se vuelve a suscribir en cada render.
  const confirmarDescarteRef = useRef(confirmarDescarte);
  useEffect(() => {
    confirmarDescarteRef.current = confirmarDescarte;
  });

  useEffect(() => {
    if (!visible) return;

    const onBackPress = () => {
      confirmarDescarteRef.current();
      return true;
    };

    const suscripcion = BackHandler.addEventListener(
      'hardwareBackPress',
      onBackPress
    );

    return () => {
      suscripcion.remove();
    };
  }, [visible]);

  const terminarSesion = async () => {
    if (guardandoRef.current || esToqueDemasiadoPronto(ultimoGuardadoRef.current)) return;
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }

    if (!series || series.length === 0) {
      vibrarConfirmacionBorrado();
      setErrorValidacion('Debes registrar al menos 1 serie para guardar.');
      setIntentoError((n) => n + 1);
      return;
    }

    if (series.length > MAX_SERIES) {
      vibrarConfirmacionBorrado();
      const mensaje = `Máximo ${MAX_SERIES} series por ejercicio. Quita ${series.length - MAX_SERIES} para guardar.`;
      setErrorValidacion(mensaje);
      anunciarError(mensaje);
      setIntentoError((n) => n + 1);
      return;
    }

    // Spec 126 (RF-7): en un ejercicio de segundos del plan cada serie se guarda con `segundos: true` (también las
    // añadidas); fuera del plan, cada fila conserva su propio flag (un registro mixto no se convierte).
    // Spec 275 (C1): un «M:» o «M:S» a medio teclear se guarda en segundos (si no se entiende, la Spec 105a avisa).
    const seriesEnUnidad = (itemRutina?.segundos === true ? series.map((s) => ({ ...s, segundos: true })) : series).map(
      (s) =>
        s?.segundos === true && minutosEnCurso(s.repeticiones)
          ? { ...s, repeticiones: segundosDesdeMinutos(s.repeticiones, { alCerrar: true }) ?? s.repeticiones }
          : s
    );
    // Spec 134 (E2): en una rutina, una fila con peso y sin reps toma las reps que muestra el campo en gris
    // (en segundos el campo muestra la unidad, así que no se rellena).
    const seriesConReps =
      itemRutina && !enSegundos ? rellenarRepsObjetivo(seriesEnUnidad, (i) => valorAnterior(i, 'repeticiones')) : seriesEnUnidad;
    // Spec 139 (CA-13): en un ejercicio con peso, una fila que rellenó la app (`copiaAuto`, sin tocar ni marcar como
    // hecha) y sigue sin peso cuenta como vacía: no se guarda ni da error. Una fila hecha y sin peso sí da error.
    // Vale también fuera de rutina: una copia de «Agregar serie» sin tocar y sin peso (copiada de una fila que solo
    // tenía reps) se descarta igual en vez de dar «falta peso».
    const seriesAGuardar =
      !corporal && !enSegundos
        ? seriesConReps.map((s) =>
            esCopiaSinTocar(s) && !String(s?.peso ?? '').trim() ? { ...s, peso: '', repeticiones: '' } : s
          )
        : seriesConReps;
    // Spec 180 (F3): sin columna de peso, nada escrito en ella (oculto) se guarda: van con peso 0.
    const seriesVisibles = sinColumnaPeso ? seriesAGuardar.map((s) => ({ ...s, peso: '' })) : seriesAGuardar;
    const preparadas = prepararSeriesParaGuardar(seriesVisibles, { corporal });
    if (!preparadas.ok) {
      setSeriesInvalidas(preparadas.invalidas);
      vibrarConfirmacionBorrado();
      setErrorValidacion(preparadas.mensaje);
      setIntentoError((n) => n + 1);
      anunciarError(preparadas.mensaje);
      return;
    }
    setSeriesInvalidas({});

    if (typeof onTerminarEjercicio !== 'function') return;
    // Spec 105a (D3): un valor raro se confirma antes. El candado se toma ya, para que un doble toque no
    // abra dos diálogos; «Revisar» lo suelta y «Guardar igual» guarda con él tomado.
    guardandoRef.current = true;
    // Spec 273b (CA-8): si todas las filas son la sugerencia sin tocar ni marcar, se pregunta antes (mismo candado).
    if (sugerenciaCargada && todasSugerenciaSinTocar(seriesVisibles)) {
      mostrarAlerta('¿Hiciste la sugerencia tal cual?', 'Las series las puso la app y no marcaste ninguna como hecha.', [
        {
          text: 'Cancelar',
          style: 'cancel',
          onPress: () => {
            guardandoRef.current = false;
            persistirDraftInmediato(series);
          },
        },
        { text: 'Sí, guardar', onPress: () => seguirTrasCopias(preparadas.series) },
      ]);
      return;
    }
    // Spec 134 (E1): las series que «Agregar Serie» rellenó al final y no se tocaron se preguntan antes. Mismo
    // candado: «Cancelar» (o Escape) lo suelta y vuelve a la sesión; las otras dos respuestas siguen con él tomado.
    const copias = avisoCopiasAlGuardar(seriesVisibles, preparadas.series, { corporal });
    if (copias) {
      mostrarAlerta(copias.titulo, copias.mensaje, [
        {
          text: 'Cancelar',
          style: 'cancel',
          onPress: () => {
            guardandoRef.current = false;
            persistirDraftInmediato(series);
          },
        },
        // Spec 191 (CA-3): primero el primario; «Guardar solo…» como secundario.
        { text: copias.botonTodas, onPress: () => seguirTrasCopias(preparadas.series) },
        { text: copias.botonSin, secundario: true, onPress: () => seguirTrasCopias(copias.sinCopias) },
      ]);
      return;
    }
    await confirmarValoresYGuardar(preparadas.series);
  };

  // Spec 134: dentro del diálogo un fallo se tragaría y dejaría el candado tomado; aquí se suelta.
  const seguirTrasCopias = async (seriesLimpias) => {
    try {
      await confirmarValoresYGuardar(seriesLimpias);
    } catch (error) {
      guardandoRef.current = false;
      console.error('[LiveMode] Error al guardar tras el aviso de copias:', error);
    }
  };

  /** Spec 105a (D3): confirma un valor raro antes de guardar. El candado `guardandoRef` llega tomado. */
  const confirmarValoresYGuardar = async (seriesLimpias) => {
    const raro = motivoValorRaro(seriesLimpias, { pesoMaximoPrevio, nombre: ejercicioActivo.nombre });
    if (raro) {
      mostrarAlerta(raro.titulo, raro.mensaje, [
        {
          text: 'Revisar',
          style: 'cancel',
          onPress: () => {
            guardandoRef.current = false;
            persistirDraftInmediato(series);
          },
        },
        { text: 'Guardar igual', onPress: () => guardarConfirmado(seriesLimpias) },
      ]);
      return;
    }
    await guardarConfirmado(seriesLimpias);
  };

  /** Guarda las series ya validadas. El candado `guardandoRef` llega tomado y se suelta en el `finally`. */
  const guardarConfirmado = async (seriesLimpias) => {
    let guardado = false;
    let resultado = null;
    // Spec 101: la rutina y el siguiente de este momento (al volver del guardado ya habrán avanzado).
    const enRutina = Boolean(itemRutina);
    const siguienteAlGuardar = siguienteRutina;
    try {
      // Spec 031: el feedback de éxito solo sale si el guardado se confirma.
      resultado = await onTerminarEjercicio({
        ejercicio: ejercicioActivo.nombre,
        grupoMuscular: ejercicioActivo.grupoMuscular,
        implemento: ejercicioActivo.implemento,
        seriesDetalle: seriesLimpias,
        idRegistro: registroEditando?.id ?? null,
      });
      guardado = resultado !== false;
    } catch (err) {
      console.error('Error al guardar el ejercicio:', err);
      guardado = false;
    } finally {
      guardandoRef.current = false;
    }
    if (guardado) {
      ultimoGuardadoRef.current = Date.now();
      // Spec 121 (revisión): al cerrar una ronda de superserie, el descanso que arrancó sigue en la ronda siguiente.
      const descansoSigue =
        itemRutina?.grupo !== undefined && itemRutina?.descansoTras === true && siguienteAlGuardar?.grupo === itemRutina.grupo;
      if (!descansoSigue) saltarDescanso();
      // Spec 154 (CA-3): con récord vibra solo la franja al asentarse (un háptico, no dos seguidos).
      const hayRecord = Boolean(resultado && typeof resultado === 'object' && resultado.record);
      if (!hayRecord) vibrarEjercicioCompletado();
      anunciar(
        esEdicion
          ? 'Cambios guardados'
          : textoGuardadoRutina({ enRutina, siguiente: siguienteAlGuardar, resultado, nombre: ejercicioActivo.nombre })
      );
      reproducirSonido('exito');
    } else {
      // El autoguardado se canceló al pulsar: si falla, el último cambio va al borrador.
      if (!esEdicion) persistirDraftInmediato(series);
      vibrarError();
      anunciarError('No se pudo guardar el ejercicio.');
    }
  };

  if (!visible || !ejercicioActivo) {
    return null;
  }

  // Spec 105b: con letra grande (escala > 1,2), la nota y «Saltar ejercicio» van debajo de la tabla.
  // Spec 219: también en pantallas bajas, para que la serie 1 se vea al abrir.
  const extrasArriba = escalaTexto <= 1.2 && !pantallaBaja;
  const pasosActivos = pasosDeEjercicio({ nombre: ejercicioActivo.nombre });
  const extrasEjercicio = (
    <>
      <NotaEjercicio nombre={ejercicioActivo.nombre} />
      {/* Spec 125 (RF-4): «Cómo se hace» junto a la nota, solo si el ejercicio tiene pasos escritos. */}
      {pasosActivos ? (
        <Boton
          variante="fantasma"
          icono="info"
          texto="Cómo se hace"
          etiqueta={`Cómo se hace: ${nombreCanonicoEjercicio(ejercicioActivo.nombre)}`}
          onPress={() => {
            if (saltoReciente()) return;
            vibrarSeleccionBascula();
            setComoSeHaceVisible(true);
          }}
          style={styles.botonSaltar}
        />
      ) : null}
      {/* Spec 101: dentro del scroll, nunca entre el scroll y la barra absoluta (INC-017). */}
      {itemRutina ? (
        <Boton
          variante="fantasma"
          icono="skip-forward"
          texto="Saltar ejercicio"
          etiqueta={`Saltar ${nombreCanonicoEjercicio(ejercicioActivo.nombre)}`}
          onPress={saltarEjercicio}
          style={styles.botonSaltar}
        />
      ) : null}
    </>
  );

  // Spec 120 (RF-2): con los ± en la barra del teclado, «Listo» se queda solo con el icono si no cabe todo.
  const hayAjusteTeclado =
    Platform.OS !== 'web' && focoEnSerie && !esEdicion && Boolean(campoActivo) && Boolean(series[campoActivo?.idx]) &&
    !(sinColumnaPeso && campoActivo?.campo === 'peso');
  const anchoAjuste = hayAjusteTeclado
    ? 2 * (2 * 16 + anchoTextoEstimado('+2,5 kg', { fontSize: TOKENS.fontSize.md, escala: escalaTexto })) + TOKENS.spacing.sm
    : 0;
  const anchoListo = 2 * 14 + 22 + anchoTextoEstimado(TEXTO_LISTO_TECLADO, { fontSize: TOKENS.fontSize.xs, letterSpacing: 0.1, escala: escalaTexto });
  const listoSoloIcono = hayAjusteTeclado && anchoAjuste + TOKENS.spacing.sm + anchoListo > Math.min(anchoVentana, TOKENS.layout.anchoMaxApp) - 2 * 16;

  // Spec 031: la barra inferior es absoluta, así que la franja va dentro de ella (o sobre la barra del teclado).
  const mostrarFranja = !sinDescanso && (temporizador.activo || temporizador.terminado);
  const franjaDescanso = mostrarFranja ? (
    <FranjaDescanso
      restante={temporizador.restante}
      terminado={temporizador.terminado}
      onSumar={() => temporizador.sumar(15)}
      onSaltar={() => {
        saltarDescanso();
        // Spec 236: el botón desaparece; en la web el foco va a la casilla de la primera serie sin marcar.
        const pendiente = seriesRef.current.findIndex((s) => s?.hecha !== true);
        if (pendiente >= 0) enfocarPorEtiquetaDiferido(`Serie ${pendiente + 1} hecha`);
      }}
      incrustada={!tecladoVisible}
      compacta={pantallaBaja && !tecladoVisible}
    />
  ) : null;

  return (
    <ModalAccesible
      visible={visible}
      animationType="slide"
      transparent={false}
      statusBarTranslucent
      onRequestClose={confirmarDescarte}
    >
      {/* Spec 216: en tableta el contenido queda centrado con el ancho máximo de la app. */}
      <View style={styles.fondoModal}>
      {/* Spec 035: con edge-to-edge la ventana del Modal no encoge con el teclado. iOS usa `padding`; en Android se suma la altura del teclado. */}
      <KeyboardAvoidingView
        testID="teclado-live-mode"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[
          styles.contenedorModal,
          { paddingTop: insets.headerPaddingTop, paddingBottom: alturaTecladoAndroid },
        ]}
      >
        {/* Cabecera Ergonómica Despejada */}
        <View style={[styles.cabeceraLive, pantallaBaja ? styles.cabeceraLiveBaja : null]}>
          <Tocable
            accessibilityRole="button"
            style={styles.botonDescartar}
            onPress={confirmarDescarte}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityLabel={esEdicion ? 'Descartar cambios' : itemRutina ? 'Salir de la rutina' : 'Descartar sesión activa'}
          >
            <Feather name="x" size={22} color={TOKENS.colors.textSecondary} />
          </Tocable>

          <View style={styles.badgeLiveMode}>
            <View style={styles.puntoLiveAnimado} />
            <Text style={styles.textoBadgeLiveMode}>{esEdicion ? 'Editando' : 'En curso'}</Text>
          </View>

          {/* Elemento de balance visual para centrar perfectamente el badge */}
          <Tocable
            accessibilityRole="button"
            style={styles.botonCalculadoraCabecera}
            onPress={() => {
              vibrarSeleccionBascula();
              setCalculadoraVisible(true);
            }}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityLabel="Abrir calculadora de conversión de peso"
          >
            <Feather name="repeat" size={18} color={TOKENS.colors.textSecondary} />
          </Tocable>
        </View>

        {/* Contenido scrolleable */}
        <ScrollView
          ref={scrollRef}
          testID="scroll-live-mode"
          onLayout={medirScroll}
          // Spec 199: posición actual (para saber si la serie en curso se ve); arrastrar cancela el desplazamiento.
          onScroll={(e) => {
            scrollYRef.current = e?.nativeEvent?.contentOffset?.y ?? scrollYRef.current;
          }}
          scrollEventThrottle={16}
          onScrollBeginDrag={dejarDeMostrar}
          style={styles.scrollContenido}
          contentContainerStyle={[
            styles.scrollInterior,
            // Spec 105b: el hueco sale del alto medido del pie (que ya incluye la franja de descanso), INC-017.
            { paddingBottom: tecladoVisible ? 80 : Math.max(altoPie + TOKENS.spacing.md, mostrarFranja ? 230 : 160) },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Tarjeta del Ejercicio */}
          <View style={styles.tarjetaEjercicioActivo}>
            <View style={styles.filaBadgesEjercicio}>
              <View style={styles.badgeGrupo}>
                <Text style={styles.textoBadgeGrupo}>
                  {ejercicioActivo.grupoMuscular}
                </Text>
              </View>
              <View style={styles.badgeImplemento}>
                <Text style={styles.textoBadgeImplemento}>
                  {ejercicioActivo.implemento}
                </Text>
              </View>
            </View>
            <Text style={styles.nombreEjercicio} accessibilityRole="header" aria-level={2}>
              {nombreCanonicoEjercicio(ejercicioActivo.nombre)}
            </Text>
            {itemRutina ? (
              <View style={styles.bloqueRutina}>
                {/* Spec 105b: una sola línea que puede pasar de línea. */}
                <Text style={styles.textoRutina}>
                  {`${rutinaEnCurso.nombre} · ${
                    superserie
                      ? `Superserie · ronda ${superserie.ronda} de ${superserie.rondas}: ${superserie.nombres.join(' → ')}`
                      : `Ejercicio ${posicionRutina.numero} de ${posicionRutina.total}`
                  }${siguienteRutina ? ` · Después: ${nombreCanonicoEjercicio(siguienteRutina.ejercicio)}` : ''}`}
                </Text>
              </View>
            ) : null}
            {registroPasado ? (
              <Text style={styles.textoFechaRegistro}>
                {`Registrando el ${etiquetaFechaConAnioSiOtro(fechaRegistroValida, obtenerFechaLocal())}`}
              </Text>
            ) : null}
            {extrasArriba ? extrasEjercicio : null}
          </View>

          {/* Spec 108 (RF-1): bloque con rol de alerta en la web; la key nueva lo vuelve a anunciar. */}
          <AvisoError key={`error-${intentoError}`} mensaje={errorValidacion} testID="error-live-mode" />

          {/* Spec 273b (CA-6): aviso de la sugerencia, dentro del scroll y encima de la tabla (INC-017). */}
          {sugerenciaCargada && sugerencia ? (
            <AvisoSugerencia
              texto={`Sugerencia de tu próxima sesión: ${textoSeriesSugerencia(sugerencia)}. Puedes cambiar cualquier dato.`}
              onUsarUltimaVez={ultimaVista?.seriesTodas?.length ? usarUltimaVez : null}
            />
          ) : ultimaVezDesdeSugerencia && sugerencia ? (
            <AvisoSugerencia
              texto="Cargaste las series de la última vez."
              accion={{ texto: 'Volver a la sugerencia', icono: 'corner-up-left', onPress: volverASugerencia }}
            />
          ) : retomadoConSugerencia && sugerencia ? (
            // Spec 280 (CA-2): el borrador ganó con las filas cambiadas; volver a la sugerencia pregunta.
            <AvisoSugerencia
              texto={`Retomaste tus series. Tu sugerencia: ${textoSeriesSugerencia(sugerencia)}.`}
              accion={{ texto: 'Volver a la sugerencia', icono: 'corner-up-left', onPress: volverASugerencia }}
            />
          ) : null}

          {/* Tabla de Series. Spec 105b: va antes que «La última vez» para que las filas se vean al abrir. */}
          <View style={styles.tablaSeries} testID="tabla-series" onLayout={medirTabla}>
            <View style={styles.filaEncabezadoTabla}>
              <Text style={[styles.textoEncabezado, styles.colSerie]}>Serie</Text>
              {sinColumnaPeso ? null : <Text style={[styles.textoEncabezado, styles.colInput]}>
                  {/* Spec 201 (CA-2): con mancuernas se aclara que el peso es el de cada una. */}
                  {ejercicioActivo?.implemento === 'Mancuerna' ? 'kg por mancuerna' : 'Peso (kg)'}
                </Text>}
              <Text style={[styles.textoEncabezado, styles.colInput]}>{enSegundos ? 'Seg' : 'Reps'}</Text>
              <View style={styles.colAccion} />
            </View>

            {series.map((item, idx) => {
              const erroresFila = seriesInvalidas[idx];
              const esInvalida = Boolean(erroresFila?.peso || erroresFila?.repeticiones);
              const hecha = !esEdicion && item.hecha === true;
              // Spec 121 (RF-3): «C», «D» o «F» en lugar del número según el tipo; ✓ si está hecha.
              const letraTipo = esTipoValido(item.tipo) ? LETRA_TIPO[item.tipo] : null;
              const asistidaFila = corporal && item.asistida === true;
              // Spec 142: el marcador «Mi peso» (solo fuera de edición) va con letra compacta si el campo está vacío.
              const placeholderPeso = anterior(idx, 'peso');
              const marcadorMiPeso = placeholderPeso === MARCADOR_MI_PESO && String(item.peso ?? '') === '';
              const rpeFila = textoRpe(item);
              const circulo = (
                <View
                  style={[
                    styles.circuloSerie,
                    // Spec 200 (CA-1): fuera de edición, el círculo sin marcar se dibuja como casilla.
                    !esEdicion && !hecha && !esInvalida ? styles.circuloSerieCasilla : null,
                    hecha ? styles.circuloSerieHecha : null,
                    esInvalida ? styles.circuloSerieInvalido : null,
                  ]}
                >
                  {hecha && !esInvalida ? (
                    <Feather name="check" size={16} color={TOKENS.colors.onAccent} />
                  ) : (
                    <Text
                      style={[
                        styles.numeroSerie,
                        esInvalida ? styles.numeroSerieInvalido : null,
                      ]}
                    >
                      {letraTipo ?? item.serie}
                    </Text>
                  )}
                </View>
              );
              return (
                <React.Fragment key={`serie-${idx}`}>
                <View
                  style={[styles.filaSerie, hecha ? styles.filaSerieHecha : null]}
                  onLayout={(e) => {
                    if (idx === 0) medirPrimeraFila(e);
                    medirFila(idx)(e);
                  }}
                  testID={idx === 0 ? 'primera-fila-series' : `fila-serie-${idx + 1}`}
                >
                  {/* Spec 120 (RF-1, M8): fuera de edición el círculo es la casilla «hecha»; ocupa toda la columna
                      (≥ 44 × 44, sin hitSlop para no pisar la fila vecina). */}
                  {esEdicion ? (
                    <View
                      style={styles.colSerie}
                      accessible
                      accessibilityLabel={etiquetaCirculoSerie(item, { numero: item.serie, edicion: true })}
                    >
                      {circulo}
                    </View>
                  ) : (
                    <Pulsable
                      accessibilityRole="checkbox"
                      aria-checked={hecha}
                      accessibilityLabel={etiquetaCirculoSerie(item, { numero: item.serie })}
                      onPress={() => alternarHecha(idx)}
                      // Spec 126 (RF-1): en la web Espacio también marca la casilla (RNW solo atiende Enter).
                      // (inline y no `alPulsarEspacio(fn)`: el lint del compilador cree que llamarlo en el render lee refs).
                      onKeyDown={Platform.OS === 'web' ? (e) => manejarEspacio(e, () => alternarHecha(idx)) : undefined}
                      style={[styles.colSerie, styles.casillaSerie]}
                      testID={`casilla-serie-${idx}`}
                    >
                      {circulo}
                    </Pulsable>
                  )}

                  {sinColumnaPeso ? null : (
                  <View style={styles.colInput}>
                    {/* Spec 121 (RF-3): con la asistida, un «−» visible delante del peso (la ayuda se resta). */}
                    {asistidaFila ? (
                      <Text style={styles.signoAsistida} pointerEvents="none" aria-hidden>
                        {SIGNO_MENOS}
                      </Text>
                    ) : null}
                    <TextInput
                      accessibilityLabel={`${etiquetaCampoSerie({ campo: 'peso', serie: item.serie })}${
                        asistidaFila ? ', ayuda que se resta' : ''
                      }`}
                      style={[
                        styles.inputSerie,
                        marcadorMiPeso ? styles.inputMarcadorMiPeso : null,
                        erroresFila?.peso ? styles.inputSerieInvalido : null,
                      ]}
                      maxFontSizeMultiplier={marcadorMiPeso ? TOKENS.escalaTexto.compacta : undefined}
                      aria-invalid={Boolean(erroresFila?.peso)}
                      keyboardType="decimal-pad"
                      maxLength={10}
                      placeholder={placeholderPeso}
                      placeholderTextColor={TOKENS.colors.textMuted}
                      value={String(item.peso)}
                      onChangeText={(v) => actualizarCampoSerie(idx, 'peso', v)}
                      selectTextOnFocus
                      onFocus={() => {
                        setCampoActivo({ idx, campo: 'peso' });
                        setFocoEnSerie(true);
                      }}
                      onBlur={() => setFocoEnSerie(false)}
                      accessibilityActions={esEdicion ? undefined : accionesCampo('peso', idx)}
                      onAccessibilityAction={esEdicion ? undefined : alAccionCampo(idx, 'peso')}
                    />
                  </View>
                  )}

                  <View style={styles.colInput}>
                    <TextInput
                      accessibilityLabel={
                        enSegundos
                          ? `Segundos de la serie ${item.serie}`
                          : etiquetaCampoSerie({ campo: 'repeticiones', serie: item.serie })
                      }
                      style={[
                        styles.inputSerie,
                        erroresFila?.repeticiones ? styles.inputSerieInvalido : null,
                      ]}
                      aria-invalid={Boolean(erroresFila?.repeticiones)}
                      keyboardType="number-pad"
                      maxLength={10}
                      placeholder={anterior(idx, 'repeticiones')}
                      placeholderTextColor={TOKENS.colors.textMuted}
                      value={String(item.repeticiones)}
                      onChangeText={(v) => actualizarCampoSerie(idx, 'repeticiones', v)}
                      selectTextOnFocus
                      onFocus={() => {
                        setCampoActivo({ idx, campo: 'repeticiones' });
                        setFocoEnSerie(true);
                      }}
                      onBlur={() => {
                        setFocoEnSerie(false);
                        cerrarMinutos(idx);
                      }}
                      accessibilityActions={esEdicion ? undefined : accionesCampo('repeticiones', idx)}
                      onAccessibilityAction={esEdicion ? undefined : alAccionCampo(idx, 'repeticiones')}
                    />
                    {rpeFila ? <Text style={styles.rpeFila}>{rpeFila}</Text> : null}
                  </View>

                  {/* Spec 121 (RF-2): el ⋯ sustituye a la papelera (siempre visible); «Eliminar» está en la hoja. */}
                  <View style={styles.colAccion}>
                    <Tocable
                      accessibilityRole="button"
                      style={styles.botonEliminarFila}
                      onPress={() => {
                        vibrarSeleccionBascula();
                        setOpcionesIdx(idx);
                      }}
                      accessibilityLabel={`Más opciones de la serie ${item.serie}`}
                      testID={`opciones-serie-${idx}`}
                    >
                      <Feather name="more-horizontal" size={18} color={TOKENS.colors.textSecondary} />
                    </Tocable>
                  </View>
                </View>
                {/* Spec 234: en la web no hay barra de teclado; los ± van justo debajo de la serie del campo enfocado. */}
                {Platform.OS === 'web' && !esEdicion && campoActivo?.idx === idx ? (
                  <View style={styles.ajusteWebFila} testID="ajuste-serie-web">
                    {!sinColumnaPeso ? (
                      <BotonesAjusteSerie
                        campo="peso"
                        serie={idx + 1}
                        onAjustar={(signo) => ajustarCampo(idx, 'peso', signo)}
                        estirar
                        style={styles.ajusteWebGrupo}
                      />
                    ) : null}
                    <BotonesAjusteSerie
                      campo="repeticiones"
                      serie={idx + 1}
                      segundos={series[idx]?.segundos === true || itemRutina?.segundos === true}
                      onAjustar={(signo) => ajustarCampo(idx, 'repeticiones', signo)}
                      estirar
                      style={styles.ajusteWebGrupo}
                    />
                  </View>
                ) : null}
                </React.Fragment>
              );
            })}
            {/* Spec 200 (CA-2): hasta marcar la primera serie, se explica la casilla. */}
            {!esEdicion && !series.some((s) => s?.hecha === true) ? (
              <Text style={styles.pistaCasilla}>Toca el número al terminar la serie</Text>
            ) : null}
          </View>

          {/* Spec 105b: con letra grande, nota y «Saltar ejercicio» van debajo de la tabla. */}
          {extrasArriba ? null : <View style={styles.extrasDebajo}>{extrasEjercicio}</View>}

          {/* Spec 125 (RF-2): en el gimnasio, guía del peso si falta y «Subir a X kg» tras llegar a 12. */}
          {itemRutina?.plan === true && !corporal && !enSegundos && series.some((s) => !String(s?.peso ?? '').trim()) ? (
            <Text style={styles.textoGuiaPlan} testID="guia-peso-plan">
              {GUIA_PESO_GIMNASIO}
            </Text>
          ) : null}
          {avisoSubirPeso ? (
            <View style={styles.avisoSubirPeso} testID="aviso-subir-peso">
              <Text style={styles.textoGuiaPlan}>La última vez hiciste 12 en todas las series: puedes subir el peso.</Text>
              <Boton
                variante="secundario"
                icono="trending-up"
                texto={`Subir a ${formatearPesoSerie(pesoSubida)} kg`}
                onPress={subirPesoPlan}
              />
            </View>
          ) : null}

          {/* Spec 105b (D5): debajo de la tabla; los valores anteriores ya salen en gris en cada fila. */}
          {mostrarUltima ? (
            <TarjetaUltimaSesion
              ultimaSesion={ultimaVista}
              corporal={corporal}
              onRepetir={repetirUltimaSesion}
              objetivo={objetivo}
              onUsarObjetivo={usarObjetivo}
              estancado={esEdicion || objetivo?.tipo === 'descarga' ? null : estancado}
            />
          ) : null}

          {!sinDescanso ? (
            <View style={styles.bloqueDescanso}>
              <Text style={styles.etiquetaDescanso}>Descanso entre series</Text>
              <View
                style={styles.filaDescanso}
                accessibilityRole="radiogroup"
                accessibilityLabel="Descanso entre series"
              >
                {DURACIONES_DESCANSO.filter((s) => s > 0)
                  .concat(0)
                  .map((segundos) => {
                    const activa = duracionDescanso === segundos;
                    return (
                      <Tocable
                        key={`descanso-${segundos}`}
                        accessibilityRole="radio"
                        accessibilityLabel={nombreDuracion(segundos)}
                        aria-checked={activa}
                        style={[styles.opcionDescanso, activa && styles.opcionDescansoActiva]}
                        onPress={() => elegirDuracion(segundos)}
                      >
                        <Text
                          style={[styles.textoOpcionDescanso, activa && styles.textoOpcionDescansoActiva]}
                        >
                          {etiquetaDuracion(segundos)}
                        </Text>
                      </Tocable>
                    );
                  })}
              </View>
            </View>
          ) : null}
        </ScrollView>

        {tecladoVisible ? franjaDescanso : null}

        {/* Barra Accesoria de Teclado (Cuando el teclado está activo) */}
        {tecladoVisible ? (
          <View style={[styles.barraAccesoriaTeclado, hayAjusteTeclado ? styles.barraAccesoriaConAjuste : null]}>
            {/* Spec 120 (RF-2): ± del campo enfocado, a la izquierda de «Listo». */}
            {hayAjusteTeclado ? (
              <BotonesAjusteSerie
                campo={campoActivo.campo}
                serie={campoActivo.idx + 1}
                segundos={series[campoActivo.idx]?.segundos === true || itemRutina?.segundos === true}
                onAjustar={ajustarCampoActivo}
                testID="ajuste-serie-teclado"
              />
            ) : null}
            <Tocable
              accessibilityRole="button" accessibilityLabel="Ocultar teclado"
              style={[styles.botonOcultarTeclado, listoSoloIcono ? styles.botonOcultarSoloIcono : null]}
              onPress={() => Keyboard.dismiss()}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name="corner-down-left"
                size={16}
                color={TOKENS.colors.textPrimary}
                style={listoSoloIcono ? null : { marginRight: 6 }}
              />
              {listoSoloIcono ? null : <Text style={styles.textoOcultarTeclado}>{TEXTO_LISTO_TECLADO}</Text>}
            </Tocable>
          </View>
        ) : (
          /* Barra Inferior Fija en Thumb-Zone (Ergonomía de una mano) */
          <View
            testID="pie-live-mode"
            onLayout={medirPie}
            style={[
              styles.stickyFooterThumbZone,
              pantallaBaja ? styles.stickyFooterBajo : null,
              { paddingBottom: insets.bottom + (pantallaBaja ? 6 : 12) },
            ]}
          >
            {franjaDescanso}
            <Tocable
              accessibilityRole="button"
              accessibilityLabel="Agregar serie"
              accessibilityHint={series.length >= MAX_SERIES ? `Máximo ${MAX_SERIES} series` : undefined}
              aria-disabled={series.length >= MAX_SERIES}
              disabled={series.length >= MAX_SERIES}
              estiloDesactivado={false}
              style={[
                styles.botonSecundarioAgregar,
                pantallaBaja ? styles.botonSecundarioAgregarBajo : null,
                series.length >= MAX_SERIES && styles.botonDeshabilitado,
              ]}
              onPress={agregarSerie}
            >
              <Feather
                name="plus"
                size={18}
                color={TOKENS.colors.textPrimary}
                style={{ marginRight: 6 }}
              />
              <Text style={styles.textoBotonSecundario}>
                {series.length >= MAX_SERIES ? `Máximo ${MAX_SERIES} series` : 'Agregar serie'}
              </Text>
            </Tocable>

            <Tocable
              accessibilityRole="button"
              accessibilityLabel={
                esEdicion
                  ? 'Guardar cambios'
                  : siguienteRutina
                    ? `Guardar y seguir: pasar a ${nombreCanonicoEjercicio(siguienteRutina.ejercicio)}`
                    : 'Terminar y guardar ejercicio'
              }
              style={[styles.botonPrimarioTerminar, pantallaBaja ? styles.botonPrimarioTerminarBajo : null]}
              onPress={terminarSesion}
            >
              <Feather
                name="check"
                size={18}
                color={TOKENS.colors.onAccent}
                style={{ marginRight: 8 }}
              />
              <Text style={[styles.textoBotonPrimario, pantallaBaja ? styles.textoBotonPrimarioBajo : null]}>
                {esEdicion ? 'Guardar cambios' : siguienteRutina ? 'Guardar y seguir' : 'Terminar y guardar ejercicio'}
              </Text>
            </Tocable>
          </View>
        )}

        <CalculadoraPesoModal
          visible={calculadoraVisible}
          onCerrar={() => setCalculadoraVisible(false)}
        />
        <HojaOpcionesSerie
          visible={opcionesIdx !== null && Boolean(series[opcionesIdx])}
          numero={(opcionesIdx ?? 0) + 1}
          serie={opcionesIdx !== null ? series[opcionesIdx] : null}
          corporal={corporal}
          anotarRPE={anotarRPE}
          puedeEliminar={series.length > 1 || !esEdicion}
          onCambiar={(campos) => cambiarOpcionesSerie(opcionesIdx, campos)}
          onEliminar={eliminarDesdeOpciones}
          onCerrar={() => setOpcionesIdx(null)}
        />
        {comoSeHaceVisible && pasosActivos ? (
          <HojaComoSeHace
            visible
            ejercicio={{
              nombre: nombreCanonicoEjercicio(ejercicioActivo.nombre),
              grupoMuscular: ejercicioActivo.grupoMuscular,
              implemento: ejercicioActivo.implemento,
            }}
            onCerrar={() => setComoSeHaceVisible(false)}
          />
        ) : null}
      </KeyboardAvoidingView>
      </View>
    </ModalAccesible>
  );
}

const styles = StyleSheet.create({
  // Spec 101: línea de rutina y «Saltar ejercicio» en la tarjeta del ejercicio.
  bloqueRutina: { marginTop: TOKENS.spacing.xs },
  textoRutina: { ...TOKENS.typography.callout, fontWeight: '600', color: TOKENS.colors.textPrimary },
  botonSaltar: { alignSelf: 'flex-start', marginTop: TOKENS.spacing.sm },
  textoGuiaPlan: { ...TOKENS.typography.callout, color: TOKENS.colors.textSecondary, marginBottom: TOKENS.spacing.sm },
  avisoSubirPeso: { alignItems: 'flex-start', marginBottom: TOKENS.spacing.md },
  extrasDebajo: { marginBottom: TOKENS.spacing.md },
  fondoModal: { flex: 1, backgroundColor: TOKENS.colors.canvas },
  contenedorModal: {
    flex: 1,
    backgroundColor: TOKENS.colors.canvas,
    width: '100%',
    maxWidth: TOKENS.layout.anchoMaxApp,
    alignSelf: 'center',
  },
  cabeceraLive: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: TOKENS.colors.borderDefault,
    backgroundColor: TOKENS.colors.canvas,
  },
  botonDescartar: {
    minWidth: 40,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeLiveMode: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.surfaceElevated,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: TOKENS.radii.pill,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
  },
  puntoLiveAnimado: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: TOKENS.colors.accentWhite,
    marginRight: 8,
  },
  textoBadgeLiveMode: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  botonCalculadoraCabecera: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContenido: {
    flex: 1,
  },
  scrollInterior: {
    padding: 16,
  },
  tarjetaEjercicioActivo: {
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.md,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
  },
  filaBadgesEjercicio: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  badgeGrupo: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.xs,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginRight: 8,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
  },
  textoBadgeGrupo: {
    ...TOKENS.typography.label,
    color: TOKENS.colors.textSecondary,
  },
  badgeImplemento: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.xs,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderSubtle,
  },
  textoBadgeImplemento: {
    ...TOKENS.typography.caption,
    color: TOKENS.colors.textSecondary,
  },
  nombreEjercicio: {
    ...TOKENS.typography.title2,
    color: TOKENS.colors.textPrimary,
  },
  textoFechaRegistro: {
    ...TOKENS.typography.callout,
    color: TOKENS.colors.textSecondary,
    marginTop: TOKENS.spacing.xs,
  },
  tablaSeries: {
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.lg,
    padding: TOKENS.spacing.ms,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
  },
  filaEncabezadoTabla: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: TOKENS.colors.borderSubtle,
    marginBottom: 8,
  },
  textoEncabezado: {
    ...TOKENS.typography.label,
    color: TOKENS.colors.textMuted,
    textAlign: 'center',
  },
  filaSerie: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: TOKENS.spacing.xs,
  },
  colSerie: {
    width: 44,
    alignItems: 'center',
  },
  circuloSerie: {
    width: 28,
    height: 28,
    borderRadius: TOKENS.radii.pill,
    backgroundColor: TOKENS.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
  },
  circuloSerieInvalido: {
    borderColor: TOKENS.colors.danger,
    backgroundColor: TOKENS.colors.dangerBg,
  },
  numeroSerie: {
    ...TOKENS.typography.caption,
    fontWeight: '700',
    color: TOKENS.colors.textPrimary,
  },
  numeroSerieInvalido: {
    color: TOKENS.colors.danger,
  },
  // Spec 120 (RF-1): casilla «hecha». La columna entera es el área táctil (M8); el ✓ evita depender del color.
  casillaSerie: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
  },
  circuloSerieCasilla: {
    borderWidth: TOKENS.borders.widthFocus,
    borderColor: TOKENS.colors.borderControl,
  },
  pistaCasilla: {
    ...TOKENS.typography.caption,
    color: TOKENS.colors.textSecondary,
    textAlign: 'center',
    marginTop: TOKENS.spacing.sm,
  },
  circuloSerieHecha: {
    backgroundColor: TOKENS.colors.accent,
    borderColor: TOKENS.colors.accent,
  },
  filaSerieHecha: {
    backgroundColor: TOKENS.colors.accentSubtle,
    borderRadius: TOKENS.radii.md,
  },
  ajusteWebFila: { flexDirection: 'row', gap: TOKENS.spacing.sm, marginTop: TOKENS.spacing.sm },
  ajusteWebGrupo: { flex: 1 },
  colInput: {
    flex: 1,
    paddingHorizontal: 6,
    justifyContent: 'center',
  },
  // Spec 121: «−» de la asistida, sobre el borde izquierdo del campo (no cambia el ancho de la columna).
  signoAsistida: {
    position: 'absolute',
    left: 14,
    zIndex: 1,
    ...TOKENS.typography.headline,
    color: TOKENS.colors.textPrimary,
  },
  rpeFila: {
    ...TOKENS.typography.caption,
    color: TOKENS.colors.textSecondary,
    textAlign: 'center',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  // Spec 040: números grandes y tabulares (metricM; metricL no cabe en tres columnas al 130 %).
  inputSerie: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.md,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderControl,
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.typography.metricM.fontSize,
    fontWeight: TOKENS.typography.metricM.fontWeight,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    paddingVertical: 8,
    minHeight: 52,
  },
  // Spec 142 (CA-4): con el campo vacío, «Mi peso» va más pequeño para caber a 320 px con «Más grande».
  inputMarcadorMiPeso: {
    fontSize: TOKENS.typography.callout.fontSize,
    fontWeight: '600',
  },
  inputSerieInvalido: {
    borderColor: TOKENS.colors.danger,
    backgroundColor: TOKENS.colors.dangerBg,
  },
  colAccion: {
    width: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonEliminarFila: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bloqueDescanso: {
    marginTop: TOKENS.spacing.lg,
  },
  etiquetaDescanso: {
    ...TOKENS.typography.labelCategory,
    marginBottom: TOKENS.spacing.sm,
  },
  filaDescanso: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: TOKENS.spacing.sm,
  },
  opcionDescanso: {
    minHeight: TOKENS.touchTarget.minSize,
    paddingHorizontal: TOKENS.spacing.md,
    borderRadius: TOKENS.radii.md,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    backgroundColor: TOKENS.colors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Spec 177: un solo acento (salvia) en toda la app.
  opcionDescansoActiva: {
    backgroundColor: TOKENS.colors.accent,
    borderColor: TOKENS.colors.accent,
  },
  textoOpcionDescanso: {
    ...TOKENS.typography.callout,
    fontWeight: '600',
    color: TOKENS.colors.textSecondary,
  },
  textoOpcionDescansoActiva: {
    color: TOKENS.colors.onAccent,
  },
  barraAccesoriaTeclado: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.borderDefault,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: 'flex-end',
  },
  barraAccesoriaConAjuste: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: TOKENS.spacing.sm,
  },
  botonOcultarSoloIcono: {
    width: 44,
    height: 44,
    paddingHorizontal: 0,
    justifyContent: 'center',
  },
  botonOcultarTeclado: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.surfaceInteractive,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: TOKENS.radii.pill,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
  },
  textoOcultarTeclado: {
    ...TOKENS.typography.caption,
    fontWeight: '700',
    color: TOKENS.colors.textPrimary,
  },
  stickyFooterThumbZone: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: TOKENS.colors.canvas,
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.borderDefault,
    paddingHorizontal: TOKENS.layout.screenMargin,
    paddingTop: TOKENS.spacing.ms,
    gap: TOKENS.spacing.sm,
  },
  botonDeshabilitado: { opacity: 0.5 },
  // Spec 133: ventana baja.
  cabeceraLiveBaja: { paddingVertical: 4 },
  stickyFooterBajo: { paddingTop: TOKENS.spacing.sm, gap: TOKENS.spacing.xs },
  botonPrimarioTerminarBajo: { minHeight: TOKENS.touchTarget.minSize },
  botonSecundarioAgregarBajo: { minHeight: TOKENS.touchTarget.minSize },
  textoBotonPrimarioBajo: { ...TOKENS.typography.callout, fontWeight: '700' },
  botonSecundarioAgregar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    // Spec 105b: altura mínima; con letra grande el texto pasa de línea dentro del botón.
    minHeight: 48,
    paddingVertical: TOKENS.spacing.sm,
    paddingHorizontal: TOKENS.spacing.md,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.md,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
  },
  textoBotonSecundario: {
    ...TOKENS.typography.callout,
    fontWeight: '700',
    color: TOKENS.colors.textPrimary,
    flexShrink: 1,
    textAlign: 'center',
  },
  botonPrimarioTerminar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: TOKENS.touchTarget.ctaHeight,
    paddingVertical: TOKENS.spacing.sm,
    paddingHorizontal: TOKENS.spacing.md,
    backgroundColor: TOKENS.colors.accent,
    borderRadius: TOKENS.radii.md,
  },
  textoBotonPrimario: {
    ...TOKENS.typography.headline,
    color: TOKENS.colors.onAccent,
    flexShrink: 1,
    textAlign: 'center',
  },
});
