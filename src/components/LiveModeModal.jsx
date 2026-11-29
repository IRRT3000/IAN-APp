import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import ModalAccesible from './ModalAccesible';
import { Text, TextInput } from './base/Texto';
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
import { etiquetaCampoSerie, etiquetaFecha } from '../utils/etiquetasFecha';
import { esFechaValida, obtenerFechaLocal } from '../utils/dateUtilsLocal';
import { seriesDeRegistro } from '../utils/progresoEjercicio';
import { objetivoDeHoy } from '../utils/objetivoSerie';
import { useTemporizadorDescanso } from '../utils/useTemporizadorDescanso';
import FranjaDescanso from './entrenamientos/FranjaDescanso';
import Boton from './base/Boton';
import TarjetaUltimaSesion from './entrenamientos/TarjetaUltimaSesion';
import NotaEjercicio from './entrenamientos/NotaEjercicio';
import { MAX_SERIES, PESO_SERIE_MAX, REPS_MAX, limpiarDecimal } from '../utils/entradaNumerica';
import {
  DURACIONES_DESCANSO,
  cargarDescansoSegundos,
  guardarDescansoSegundos,
} from '../services/preferenciaDescanso';

/** Peso con un decimal como máximo y punto (los campos solo aceptan [0-9.]): 45.359237 → «45.4». */
const unDecimal = (n) => String(Math.round((Number(n) || 0) * 10) / 10);
// Spec 101: tiempo que una fila preparada debe seguir completa antes de arrancar el descanso.
export const ESPERA_DESCANSO_FILA_MS = 800;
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
    return `Nuevo récord en ${nombre}. Sigue ${siguiente.ejercicio}`;
  }
  return `Ejercicio guardado. Sigue ${siguiente.ejercicio}`;
}

/** Spec 092: motivo por el que una serie no se puede guardar, o '' si está bien. */
export function motivoSerieInvalida(s) {
  if (s.peso === '' || s.peso === null || s.peso === undefined) return 'falta el peso.';
  if (s.repeticiones === '' || s.repeticiones === null || s.repeticiones === undefined) return 'faltan las repeticiones.';
  const peso = Number(s.peso);
  const reps = Number(s.repeticiones);
  if (!Number.isFinite(peso) || peso < 0) return 'el peso no es válido.';
  if (peso > PESO_SERIE_MAX) return `el peso máximo es ${PESO_SERIE_MAX} kg.`;
  if (!Number.isFinite(reps) || reps <= 0) return 'las repeticiones deben ser al menos 1.';
  if (reps > REPS_MAX) return `el máximo es ${REPS_MAX} repeticiones.`;
  return '';
}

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
}) {
  const insets = useSafeInsets();
  const alturaTecladoAndroid = useAlturaTecladoAndroid();
  const esEdicion = Boolean(registroEditando);
  // Spec 051: registrar un día pasado de la tira; sin temporizador de descanso (se anota a posteriori).
  const fechaRegistroValida = !esEdicion && esFechaValida(fechaRegistro) ? fechaRegistro : null;
  const registroPasado = Boolean(fechaRegistroValida) && fechaRegistroValida !== obtenerFechaLocal();
  const sinDescanso = esEdicion || registroPasado;
  const guardandoRef = useRef(false);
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
  const [seriesInvalidas, setSeriesInvalidas] = useState([]);
  const [tecladoVisible, setTecladoVisible] = useState(false);
  const [calculadoraVisible, setCalculadoraVisible] = useState(false);
  const autoSaveTimerRef = useRef(null);
  const scrollRef = useRef(null);
  // Spec 101: filas (por índice) que ya arrancaron el descanso al completarse, una vez cada una.
  // eliminarSerie renumera el conjunto. La espera evita arrancarlo a mitad de tecleo («1» de «12»).
  const filasCompletadasRef = useRef(new Set());
  const esperaFilaRef = useRef(null);
  const seriesRef = useRef([]);
  const descansoActivoRef = useRef(false);

  // Spec 101: ejercicio actual de la rutina (null sin rutina o en edición) y el que viene detrás.
  const itemRutina = useMemo(
    () => (esEdicion || !rutinaEnCurso ? null : rutinaEnCurso.ejercicios?.[rutinaEnCurso.indice] ?? null),
    [rutinaEnCurso, esEdicion]
  );
  const totalRutina = itemRutina ? rutinaEnCurso.ejercicios.length : 0;
  const siguienteRutina = itemRutina ? rutinaEnCurso.ejercicios[rutinaEnCurso.indice + 1] ?? null : null;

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

    if (registroEditando) {
      // Spec 031: en edición se cargan las series guardadas y nunca el borrador.
      // eslint-disable-next-line react-hooks/set-state-in-effect -- spec futura
      setSeries(
        seriesDeRegistro(registroEditando).map((s, idx) => ({
          serie: idx + 1,
          peso: String(s.peso),
          repeticiones: String(s.repeticiones),
        }))
      );
    } else if (
      draftInicial &&
      Array.isArray(draftInicial.seriesDetalle) &&
      draftInicial.seriesDetalle.length > 0
    ) {
      setSeries(draftInicial.seriesDetalle.map((s) => ({ ...s })));
    } else if (itemRutina) {
      // Spec 101, RF-9: tantas filas vacías como series tenga el ejercicio en la rutina.
      setSeries(
        Array.from({ length: Math.max(1, Number(itemRutina.series) || 1) }, (_, idx) => ({
          serie: idx + 1,
          peso: '',
          repeticiones: '',
        }))
      );
    } else {
      setSeries([
        {
          serie: 1,
          peso: '',
          repeticiones: '',
        },
      ]);
    }
    setErrorValidacion('');
    setSeriesInvalidas([]);
    filasCompletadasRef.current = new Set();
    if (esperaFilaRef.current) {
      clearTimeout(esperaFilaRef.current);
      esperaFilaRef.current = null;
    }
  }, [visible, ejercicioActivo, draftInicial, registroEditando, itemRutina]);

  // Spec 101: lo último pintado, para que la espera del descanso compruebe la fila tal como quedó.
  useEffect(() => {
    seriesRef.current = series;
    descansoActivoRef.current = temporizador.activo;
  });

  // Spec 101, RF-10: al pasar al siguiente ejercicio de la rutina, la pantalla empieza arriba.
  useEffect(() => {
    scrollRef.current?.scrollTo?.({ y: 0, animated: false });
  }, [ejercicioActivo]);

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
      if (esperaFilaRef.current) clearTimeout(esperaFilaRef.current);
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
      autoSaveTimerRef.current = setTimeout(() => {
        persistirDraftInmediato(nuevasSeries);
      }, 350);
    },
    [persistirDraftInmediato, esEdicion]
  );

  const agregarSerie = () => {
    // Spec 092: tope antes de cualquier efecto (vibración, sonido o descanso).
    if (series.length >= MAX_SERIES) return;
    vibrarSerieAgregada();
    reproducirSonido('serie');
    // Spec 101: con rutina, si el descanso ya corre (arrancado al completar una fila) no se reinicia ni se reanuncia.
    const descansoYaCorre = Boolean(itemRutina) && descansoActivoRef.current;
    if (!sinDescanso && duracionDescanso > 0 && !descansoYaCorre) {
      iniciarDescanso(duracionDescanso);
      anunciar(`Descanso de ${duracionDescanso} segundos`);
    }
    if (itemRutina) {
      // La fila nueva ya «arrancó» su descanso al añadirse: completarla después no lo vuelve a arrancar.
      filasCompletadasRef.current = new Set([...filasCompletadasRef.current, series.length]);
    }
    setSeries((prev) => {
      const ultimaSerie = prev.length > 0 ? prev[prev.length - 1] : null;
      const nuevaSerie = {
        serie: prev.length + 1,
        peso: ultimaSerie ? String(ultimaSerie.peso ?? '') : '',
        repeticiones: ultimaSerie
          ? String(ultimaSerie.repeticiones ?? '')
          : '',
      };
      const actualizadas = [...prev, nuevaSerie];
      persistirDraftInmediato(actualizadas);
      return actualizadas;
    });
    setErrorValidacion('');
    setSeriesInvalidas([]);
  };

  const eliminarSerie = (indice) => {
    vibrarSeleccionBascula();
    // Spec 101: el conjunto de filas completadas sigue a las filas al renumerarse.
    filasCompletadasRef.current = new Set(
      [...filasCompletadasRef.current].filter((i) => i !== indice).map((i) => (i > indice ? i - 1 : i))
    );
    if (esperaFilaRef.current) {
      clearTimeout(esperaFilaRef.current);
      esperaFilaRef.current = null;
    }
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
    setSeriesInvalidas([]);
  };

  const actualizarCampoSerie = (indice, campo, valor) => {
    // Reps enteras: lo que va tras un separador se descarta («8.5» → «8», no 85).
    const limpio = campo === 'peso' ? limpiarDecimal(valor, { decimales: 1 }) : limpiarDecimal(valor).split('.')[0];
    // Spec 101, RF-9: con filas preparadas, completar una fila por primera vez arranca el descanso,
    // cuando la fila lleva un momento completa (no con la primera cifra de «12»).
    const fila = series[indice];
    if (itemRutina && fila && !sinDescanso && duracionDescanso > 0 && !filasCompletadasRef.current.has(indice)) {
      if (esperaFilaRef.current) {
        clearTimeout(esperaFilaRef.current);
        esperaFilaRef.current = null;
      }
      if (motivoSerieInvalida({ ...fila, [campo]: limpio }) === '') {
        const duracion = duracionDescanso;
        esperaFilaRef.current = setTimeout(() => {
          esperaFilaRef.current = null;
          const actual = seriesRef.current[indice];
          if (!actual || filasCompletadasRef.current.has(indice) || motivoSerieInvalida(actual) !== '') return;
          filasCompletadasRef.current = new Set([...filasCompletadasRef.current, indice]);
          if (descansoActivoRef.current) return;
          iniciarDescanso(duracion);
          anunciar(`Descanso de ${duracion} segundos`);
        }, ESPERA_DESCANSO_FILA_MS);
      }
    }
    setSeries((prev) => {
      const actualizadas = prev.map((item, idx) => {
        if (idx !== indice) return item;
        return {
          ...item,
          [campo]: limpio,
        };
      });
      programarAutoSaveDebounce(actualizadas);
      return actualizadas;
    });
    setErrorValidacion('');
    setSeriesInvalidas((prev) => prev.filter((idx) => idx !== indice));
  };

  // Spec 036/040: «La última vez» solo con la tabla sin tocar y fuera de edición.
  // Spec 101: con una rutina, la tabla sin tocar son sus filas preparadas vacías (quitar una vacía no la «toca»).
  const tablaVacia = series.every((s) => !String(s?.peso ?? '').trim() && !String(s?.repeticiones ?? '').trim());
  const tablaSinTocar = itemRutina
    ? tablaVacia && series.length >= 1 && series.length <= itemRutina.series
    : series.length === 1 && tablaVacia;
  const mostrarUltima = !esEdicion && Boolean(ultimaSesion?.series?.length) && tablaSinTocar;

  const repetirUltimaSesion = () => {
    if (!ultimaSesion?.series?.length) return;
    const nuevas = ultimaSesion.series.map((s, i) => ({
      serie: i + 1,
      peso: unDecimal(s.peso),
      repeticiones: String(s.repeticiones),
    }));
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    setSeries(nuevas);
    persistirDraftInmediato(nuevas);
    setErrorValidacion('');
    setSeriesInvalidas([]);
    vibrarSeleccionBascula();
    anunciar('Series de la última vez cargadas');
  };

  // Spec 083: objetivo de hoy por doble progresión; «Usar objetivo» lo carga como «Repetir».
  const objetivo = useMemo(() => (esEdicion ? null : objetivoDeHoy(ultimaSesion)), [esEdicion, ultimaSesion]);
  const usarObjetivo = () => {
    if (!objetivo?.series?.length) return;
    const nuevas = objetivo.series.map((s, i) => ({
      serie: i + 1,
      peso: unDecimal(s.peso),
      repeticiones: String(s.repeticiones),
    }));
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    setSeries(nuevas);
    persistirDraftInmediato(nuevas);
    setErrorValidacion('');
    setSeriesInvalidas([]);
    vibrarSeleccionBascula();
    anunciar('Objetivo de hoy cargado');
  };

  /** Valor de la vez anterior para el placeholder de la fila (Spec 040, RF-10). */
  const anterior = (idx, campo) => {
    if (esEdicion) return '0';
    const v = ultimaSesion?.series?.[idx]?.[campo];
    if (v === undefined || v === null) {
      // Spec 101: sin valor de la última vez, las reps de la rutina (si las tiene).
      if (campo === 'repeticiones' && Number.isInteger(itemRutina?.repeticiones) && itemRutina.repeticiones > 0) {
        return String(itemRutina.repeticiones);
      }
      return '0';
    }
    return campo === 'peso' ? unDecimal(v) : String(v);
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

  // Spec 101, RF-11: pasa al siguiente sin guardar; con algo escrito, antes pregunta.
  const saltarEjercicio = () => {
    if (!itemRutina || guardandoRef.current) return;
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    const saltar = () => {
      saltarDescanso();
      if (typeof onSaltarEjercicio === 'function') onSaltarEjercicio();
    };
    const hayAlgo = series.some((s) => String(s?.peso ?? '').trim() || String(s?.repeticiones ?? '').trim());
    if (!hayAlgo) {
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
    if (guardandoRef.current) return;
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    if (!series || series.length === 0) {
      vibrarConfirmacionBorrado();
      setErrorValidacion('Debes registrar al menos 1 serie para guardar.');
      return;
    }

    if (series.length > MAX_SERIES) {
      vibrarConfirmacionBorrado();
      const mensaje = `Máximo ${MAX_SERIES} series por ejercicio. Quita ${series.length - MAX_SERIES} para guardar.`;
      setErrorValidacion(mensaje);
      anunciarError(mensaje);
      return;
    }

    const invalidos = [];
    let primerMotivo = '';
    series.forEach((s, idx) => {
      const motivo = motivoSerieInvalida(s);
      if (motivo) {
        invalidos.push(idx);
        if (!primerMotivo) primerMotivo = `Serie ${idx + 1}: ${motivo}`;
      }
    });

    if (invalidos.length > 0) {
      setSeriesInvalidas(invalidos);
      vibrarConfirmacionBorrado();
      setErrorValidacion(primerMotivo);
      anunciarError(primerMotivo);
      return;
    }

    const seriesLimpias = series.map((s) => ({
      serie: s.serie,
      peso: Math.round(Number(s.peso) * 10) / 10,
      repeticiones: Math.round(Number(s.repeticiones)),
    }));

    if (typeof onTerminarEjercicio !== 'function') return;
    guardandoRef.current = true;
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
      saltarDescanso();
      vibrarEjercicioCompletado();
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

  // Spec 031: la barra inferior es absoluta, así que la franja va dentro de ella (o sobre la barra del teclado).
  const mostrarFranja = !sinDescanso && (temporizador.activo || temporizador.terminado);
  const franjaDescanso = mostrarFranja ? (
    <FranjaDescanso
      restante={temporizador.restante}
      terminado={temporizador.terminado}
      onSumar={() => temporizador.sumar(15)}
      onSaltar={saltarDescanso}
      incrustada={!tecladoVisible}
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
        <View style={styles.cabeceraLive}>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.botonDescartar}
            onPress={confirmarDescarte}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityLabel={esEdicion ? 'Descartar cambios' : itemRutina ? 'Salir de la rutina' : 'Descartar sesión activa'}
          >
            <Feather name="x" size={22} color={TOKENS.colors.textSecondary} />
          </TouchableOpacity>

          <View style={styles.badgeLiveMode}>
            <View style={styles.puntoLiveAnimado} />
            <Text style={styles.textoBadgeLiveMode}>{esEdicion ? 'EDITANDO' : 'EN CURSO'}</Text>
          </View>

          {/* Elemento de balance visual para centrar perfectamente el badge */}
          <TouchableOpacity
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
          </TouchableOpacity>
        </View>

        {/* Contenido scrolleable */}
        <ScrollView
          ref={scrollRef}
          style={styles.scrollContenido}
          contentContainerStyle={[
            styles.scrollInterior,
            { paddingBottom: tecladoVisible ? 80 : mostrarFranja ? 230 : 160 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Tarjeta del Ejercicio */}
          <View style={styles.tarjetaEjercicioActivo}>
            <View style={styles.filaBadgesEjercicio}>
              <View style={styles.badgeGrupo}>
                <Text style={styles.textoBadgeGrupo}>
                  {ejercicioActivo.grupoMuscular?.toUpperCase()}
                </Text>
              </View>
              <View style={styles.badgeImplemento}>
                <Text style={styles.textoBadgeImplemento}>
                  {ejercicioActivo.implemento}
                </Text>
              </View>
            </View>
            <Text style={styles.nombreEjercicio}>{ejercicioActivo.nombre}</Text>
            {itemRutina ? (
              <View style={styles.bloqueRutina}>
                <Text style={styles.textoRutina}>
                  {`${rutinaEnCurso.nombre} · Ejercicio ${rutinaEnCurso.indice + 1} de ${totalRutina}`}
                </Text>
                {siguienteRutina ? (
                  <Text style={styles.textoSiguienteRutina}>{`Después: ${siguienteRutina.ejercicio}`}</Text>
                ) : null}
              </View>
            ) : null}
            {registroPasado ? (
              <Text style={styles.textoFechaRegistro}>
                {`Registrando el ${etiquetaFecha(fechaRegistroValida, { conAnio: false })}`}
              </Text>
            ) : null}
            <NotaEjercicio nombre={ejercicioActivo.nombre} />
            {/* Spec 101: dentro del scroll, nunca entre el scroll y la barra absoluta (INC-017). */}
            {itemRutina ? (
              <Boton
                variante="fantasma"
                icono="skip-forward"
                texto="Saltar ejercicio"
                etiqueta={`Saltar ${ejercicioActivo.nombre}`}
                onPress={saltarEjercicio}
                style={styles.botonSaltar}
              />
            ) : null}
          </View>

          {mostrarUltima ? (
            <TarjetaUltimaSesion
              ultimaSesion={ultimaSesion}
              onRepetir={repetirUltimaSesion}
              objetivo={objetivo}
              onUsarObjetivo={usarObjetivo}
              estancado={esEdicion ? null : estancado}
            />
          ) : null}

          {errorValidacion ? (
            <View style={styles.bannerError}>
              <Feather
                name="alert-circle"
                size={16}
                color={TOKENS.colors.danger}
                style={{ marginRight: 8 }}
              />
              <Text style={styles.textoError}>{errorValidacion}</Text>
            </View>
          ) : null}

          {/* Tabla de Series */}
          <View style={styles.tablaSeries}>
            <View style={styles.filaEncabezadoTabla}>
              <Text style={[styles.textoEncabezado, styles.colSerie]}>SERIE</Text>
              <Text style={[styles.textoEncabezado, styles.colInput]}>PESO (KG)</Text>
              <Text style={[styles.textoEncabezado, styles.colInput]}>REPS</Text>
              <View style={styles.colAccion} />
            </View>

            {series.map((item, idx) => {
              const esInvalida = seriesInvalidas.includes(idx);
              return (
                <View key={`serie-${idx}`} style={styles.filaSerie}>
                  <View style={styles.colSerie}>
                    <View
                      style={[
                        styles.circuloSerie,
                        esInvalida ? styles.circuloSerieInvalido : null,
                      ]}
                    >
                      <Text
                        style={[
                          styles.numeroSerie,
                          esInvalida ? styles.numeroSerieInvalido : null,
                        ]}
                      >
                        {item.serie}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.colInput}>
                    <TextInput
                      accessibilityLabel={etiquetaCampoSerie({ campo: 'peso', serie: item.serie })}
                      style={[
                        styles.inputSerie,
                        esInvalida && (!item.peso || Number(item.peso) < 0)
                          ? styles.inputSerieInvalido
                          : null,
                      ]}
                      keyboardType="decimal-pad"
                      placeholder={anterior(idx, 'peso')}
                      placeholderTextColor={TOKENS.colors.textMuted}
                      value={String(item.peso)}
                      onChangeText={(v) => actualizarCampoSerie(idx, 'peso', v)}
                      selectTextOnFocus
                    />
                  </View>

                  <View style={styles.colInput}>
                    <TextInput
                      accessibilityLabel={etiquetaCampoSerie({ campo: 'repeticiones', serie: item.serie })}
                      style={[
                        styles.inputSerie,
                        esInvalida && (!item.repeticiones || Number(item.repeticiones) <= 0)
                          ? styles.inputSerieInvalido
                          : null,
                      ]}
                      keyboardType="number-pad"
                      placeholder={anterior(idx, 'repeticiones')}
                      placeholderTextColor={TOKENS.colors.textMuted}
                      value={String(item.repeticiones)}
                      onChangeText={(v) => actualizarCampoSerie(idx, 'repeticiones', v)}
                      selectTextOnFocus
                    />
                  </View>

                  <View style={styles.colAccion}>
                    {series.length > 1 ? (
                      <TouchableOpacity
                        accessibilityRole="button"
                        style={styles.botonEliminarFila}
                        onPress={() => eliminarSerie(idx)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        accessibilityLabel={`Eliminar serie ${item.serie}`}
                      >
                        <Feather name="trash-2" size={16} color={TOKENS.colors.textMuted} />
                      </TouchableOpacity>
                    ) : (
                      <View style={styles.botonEliminarFila} />
                    )}
                  </View>
                </View>
              );
            })}
          </View>

          {!sinDescanso ? (
            <View style={styles.bloqueDescanso}>
              <Text style={styles.etiquetaDescanso}>DESCANSO ENTRE SERIES</Text>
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
                      <TouchableOpacity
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
                      </TouchableOpacity>
                    );
                  })}
              </View>
            </View>
          ) : null}
        </ScrollView>

        {tecladoVisible ? franjaDescanso : null}

        {/* Barra Accesoria de Teclado (Cuando el teclado está activo) */}
        {tecladoVisible ? (
          <View style={styles.barraAccesoriaTeclado}>
            <TouchableOpacity
              accessibilityRole="button" accessibilityLabel="Ocultar teclado"
              style={styles.botonOcultarTeclado}
              onPress={() => Keyboard.dismiss()}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather
                name="corner-down-left"
                size={16}
                color={TOKENS.colors.textPrimary}
                style={{ marginRight: 6 }}
              />
              <Text style={styles.textoOcultarTeclado}>Listo / Ocultar teclado</Text>
            </TouchableOpacity>
          </View>
        ) : (
          /* Barra Inferior Fija en Thumb-Zone (Ergonomía de una mano) */
          <View
            style={[
              styles.stickyFooterThumbZone,
              { paddingBottom: insets.bottom + 12 },
            ]}
          >
            {franjaDescanso}
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Agregar serie"
              accessibilityHint={series.length >= MAX_SERIES ? `Máximo ${MAX_SERIES} series` : undefined}
              aria-disabled={series.length >= MAX_SERIES}
              disabled={series.length >= MAX_SERIES}
              style={[styles.botonSecundarioAgregar, series.length >= MAX_SERIES && styles.botonDeshabilitado]}
              activeOpacity={0.8}
              onPress={agregarSerie}
            >
              <Feather
                name="plus"
                size={18}
                color={TOKENS.colors.textPrimary}
                style={{ marginRight: 6 }}
              />
              <Text style={styles.textoBotonSecundario}>
                {series.length >= MAX_SERIES ? `Máximo ${MAX_SERIES} series` : 'Agregar Serie'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={
                esEdicion
                  ? 'Guardar cambios'
                  : siguienteRutina
                    ? `Guardar y seguir: pasar a ${siguienteRutina.ejercicio}`
                    : 'Terminar y guardar ejercicio'
              }
              style={styles.botonPrimarioTerminar}
              activeOpacity={0.85}
              onPress={terminarSesion}
            >
              <Feather
                name="check"
                size={18}
                color={TOKENS.colors.textInverse}
                style={{ marginRight: 8 }}
              />
              <Text style={styles.textoBotonPrimario}>
                {esEdicion ? 'Guardar cambios' : siguienteRutina ? 'Guardar y seguir' : 'Terminar y Guardar Ejercicio'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <CalculadoraPesoModal
          visible={calculadoraVisible}
          onCerrar={() => setCalculadoraVisible(false)}
        />
      </KeyboardAvoidingView>
    </ModalAccesible>
  );
}

const styles = StyleSheet.create({
  // Spec 101: línea de rutina y «Saltar ejercicio» en la tarjeta del ejercicio.
  bloqueRutina: { marginTop: TOKENS.spacing.xs },
  textoRutina: { ...TOKENS.typography.callout, fontWeight: '600', color: TOKENS.colors.textPrimary },
  textoSiguienteRutina: { ...TOKENS.typography.callout, color: TOKENS.colors.textSecondary, marginTop: TOKENS.spacing.xs },
  botonSaltar: { alignSelf: 'flex-start', marginTop: TOKENS.spacing.sm },
  contenedorModal: {
    flex: 1,
    backgroundColor: TOKENS.colors.canvas,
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
    fontSize: 11,
    fontWeight: '800',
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
  bannerError: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.dangerBg,
    borderRadius: TOKENS.radii.sm,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: TOKENS.colors.danger,
  },
  textoError: {
    color: TOKENS.colors.danger,
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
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
  colInput: {
    flex: 1,
    paddingHorizontal: 6,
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
  opcionDescansoActiva: {
    backgroundColor: TOKENS.colors.accentWhite,
    borderColor: TOKENS.colors.accentWhite,
  },
  textoOpcionDescanso: {
    ...TOKENS.typography.callout,
    fontWeight: '600',
    color: TOKENS.colors.textSecondary,
  },
  textoOpcionDescansoActiva: {
    color: TOKENS.colors.textInverse,
  },
  barraAccesoriaTeclado: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.borderDefault,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: 'flex-end',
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
  botonSecundarioAgregar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.md,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
  },
  textoBotonSecundario: {
    ...TOKENS.typography.callout,
    fontWeight: '700',
    color: TOKENS.colors.textPrimary,
  },
  botonPrimarioTerminar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: TOKENS.touchTarget.ctaHeight,
    backgroundColor: TOKENS.colors.accentWhite,
    borderRadius: TOKENS.radii.md,
  },
  textoBotonPrimario: {
    ...TOKENS.typography.headline,
    color: TOKENS.colors.textInverse,
  },
});
