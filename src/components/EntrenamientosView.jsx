import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import { Text } from './base/Texto';
import { OPACIDAD_PRESIONADO } from './base/Tocable';
import { Feather } from '@expo/vector-icons';
import SelectorSemanal from './SelectorSemanal';
import CatalogoEjerciciosModal from './CatalogoEjerciciosModal';
import LiveModeModal from './LiveModeModal';
import MiniaturaEjercicio from './MiniaturaEjercicio';
import ModalProgresoEjercicio from './entrenamientos/ModalProgresoEjercicio';
import ModalCompartirEntreno from './entrenamientos/ModalCompartirEntreno';
import ModalCardio from './entrenamientos/ModalCardio';
import { RETARDO_TRAS_ALERTA_MS } from './nutricion/useExigirClave';
import TarjetaCardio from './entrenamientos/TarjetaCardio';
import ModalRutinas from './entrenamientos/ModalRutinas';
import TarjetaAnalisisSesion from './entrenamientos/TarjetaAnalisisSesion';
import TarjetaResumenRutina, { textoResumenRutina } from './entrenamientos/TarjetaResumenRutina';
import { borrarResumenRutina, guardarResumenRutina, leerResumenRutina } from '../services/resumenRutina';
import TarjetaPlanActivo from './entrenamientos/TarjetaPlanActivo';
import HojaComoVaPlan from './entrenamientos/HojaComoVaPlan';
import { cargarPlanCero, dejarPlanCero, empezarPlanCero, marcarSesionHecha } from '../services/planCero';
import { AVISO_AREA_ENTRENO, asegurarAreaEntreno } from '../services/preferenciaAreas';
import { esRutinaDePlan, resumenPlan } from '../utils/planCero';
import {
  ejercicioActivoDeRutina,
  expandirSuperseries,
  fichaDeRondaAnterior,
  idsRegistrosRutina,
  NOMBRE_RUTINA_MAX,
  primeraVezEjercicios,
  resumenRutina,
  rutinaDesdeRegistros,
  sanearRutinaEnCurso,
  sumarHecho,
  textoEjerciciosRutina,
  ultimoDiaConFuerza,
  unirSeriesRonda,
} from '../utils/rutinas';
import { nombreTipo, textoRpe, textoSerie } from '../utils/tipoSerie';
import { useEscalaEfectiva } from '../utils/escalaTexto';
import { esCardio, minutosCardio, soloFuerza, textoEntrenoDia } from '../utils/cardio';
import { entrenaSinPesas, registrosConPeso } from '../utils/sinPesas';
import { mostrarConfirmacion } from '../utils/confirmacionGuardado';
import { resumenParaCompartir } from '../utils/tarjetaCompartir';
import * as Sharing from 'expo-sharing';
import FranjaMetaCumplida, { textoNuevoRecord, textoNuevosRecords } from './entrenamientos/FranjaMetaCumplida';
import { useMotivacionEntrenos } from '../utils/useMotivacionEntrenos';
import { fechasEntreno, textoSemana } from '../utils/motivacionEntrenos';
import { textoVentana, ventanaActividad } from '../utils/constancia';
import { useCelebracionMetaSemanal } from '../utils/useCelebracionMetaSemanal';
import { perfilCompleto } from '../utils/useMetaNutricionActiva';
import { mostrarAlerta } from '../utils/alertUtils';
import { anunciar } from '../utils/accesibilidad';
import {
  actualizarEntrenamiento,
  cargarEntrenamientos,
  cargarCatalogoPersonalizado,
  cargarSesionActivaDraft,
  eliminarEntrenamiento,
  eliminarSesionActivaDraft,
  guardarEntrenamiento,
  guardarSesionActivaDraft,
  obtenerFechaLocal,
  restaurarEntrenamiento,
} from '../services/storage';
import { entrenaDesdeAntes } from '../utils/siguienteAccion';
import GuiaEstadoVacio from './base/GuiaEstadoVacio';
import { ofrecerDeshacer } from '../utils/deshacer';
import { enfocarPorIdDiferido } from '../utils/focoRespaldo';
import { formatearPesoSerie } from '../utils/formatoNumero';
import { cifraDias, conNumero } from '../utils/plural';
import { vibrarExito, vibrarSeleccionBascula } from '../services/haptics';
import { reproducirSonido } from '../services/sonidos';
import { TOKENS } from '../theme/tokens';
import {
  historialEjercicio,
  indexarHistoriales,
  normalizarNombre,
  recordsEjercicio,
  mejorPesoAnterior,
  registroEsRecord,
  resumirSeries,
  seriesDeRegistro,
  ultimaSesionEjercicio,
} from '../utils/progresoEjercicio';
import { nombreCanonicoEjercicio } from '../utils/nombresEjercicio';
import {
  decidirProgresion,
  objetivoDesdeProgresion,
  sugerenciaVigente,
  tratarComoMenor,
} from '../utils/progresionSugerida';
import { cargarRutinas } from '../services/rutinas';
import { cargarProgresionesPendientes } from '../services/progresionPendiente';
import { etiquetaFechaConAnioSiOtro, fechaEncabezado } from '../utils/etiquetasFecha';
import { detectarEstancamiento } from '../utils/objetivoSerie';
import { esFechaValida } from '../utils/dateUtilsLocal';
import { fechaDeBorrador } from '../utils/borradorSesion';
import { fechaPermitida } from '../utils/semanasNavegables';
import { useSafeInsets } from '../utils/useSafeInsets';
import { useFechaHoy, useFechaSeleccionadaDeHoy } from '../utils/useFechaHoy';
import { altoBarraPestanas, estiloScrollFocoWeb, useVentanaBaja } from '../utils/barraPestanas';
import { useCabeceraEncogible } from '../utils/cabeceraEncogible';
import {
  BannerHistorial,
  BarraCompacta,
  Boton,
  EncabezadoPantalla,
  EntradaSuave,
  EstadoVacio,
  AvisoError,
  Pulsable,
  Tocable,
} from './base';
import { registrosDelDiaEnOrden } from '../utils/ordenSesionDia';
import MenuOpcionesRegistro from './entrenamientos/MenuOpcionesRegistro';

function AccionEntrenos({ texto, etiqueta = texto, icono, primaria = false, apilada = false, onPress }) {
  const { areas, botonSecundario, tinta, tintaSobreAcento } = TOKENS.colors.maqueta;
  const color = primaria ? tintaSobreAcento : tinta;
  return (
    <Pulsable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      haptico={primaria ? 'ligero' : false}
      onPress={onPress}
      contenedorStyle={primaria ? styles.bloque : [styles.atajo, apilada && styles.atajoApilado]}
      style={({ pressed }) => [
        styles.accionMaqueta,
        primaria && styles.accionPrimaria,
        { backgroundColor: primaria ? areas.entrenos.acento : botonSecundario },
        pressed && styles.accionPulsada,
      ]}
    >
      <Feather name={icono} size={M.entrenos.iconoAccion} color={color} />
      <Text style={[styles.textoAccion, styles.textoBotonMaqueta, { color }]}>
        {texto}
      </Text>
    </Pulsable>
  );
}

// Spec 059: tras un guardado desde Live Mode (que ya vibra y suena), la meta semanal que se cumpla en este margen no vuelve a vibrar ni a sonar.
const VENTANA_GUARDADO_MS = 3000;

// Al volver a Entrenos, la lectura espera el borrado o la escritura que el montaje anterior ya inició.
let mutacionBorradorEnCurso = null;
async function esperarMutacionBorrador(operacion) {
  mutacionBorradorEnCurso = operacion;
  try {
    return await operacion;
  } finally {
    mutacionBorradorEnCurso = null;
  }
}

/** «3 series · máx 80 kg · volumen 1300 kg»: el volumen solo si existe. */
export const resumenRegistro = (item) => {
  const series = Number(item?.series) || 0;
  const partes = [conNumero(series, 'serie', 'series')];
  const max = Number(item?.pesoMaximo ?? item?.peso);
  if (Number.isFinite(max) && max > 0) partes.push(`máx ${formatearPesoSerie(max)} kg`);
  else {
    // Spec 278 (CA-5): sin peso, las repeticiones (o los segundos de la plancha) en total.
    const lista = seriesDeRegistro(item);
    const enSeg = lista.length > 0 && lista.every((s) => s.segundos === true);
    const total = lista.reduce((t, s) => t + (Number(s.repeticiones) || 0), 0);
    if (total > 0) partes.push(enSeg ? `${total} s en total` : conNumero(total, 'repetición', 'repeticiones'));
  }
  // Mismo cálculo que el resumen del día: los registros antiguos sin volumenTotal también cuentan.
  const volumen = seriesDeRegistro(item).reduce((v, s) => v + s.peso * s.repeticiones, 0);
  if (volumen > 0) partes.push(`volumen ${formatearPesoSerie(volumen)} kg`);
  return partes.join(' · ');
};

/**
 * Tarjeta de un ejercicio registrado (Spec 040, diseno.md §5 Entrenos).
 */
function TarjetaEntrenamientoItem({
  item,
  esRecord = false,
  onBorrar,
  onVerProgreso,
  onEditar,
}) {
  const [expandido, setExpandido] = useState(false);
  const tieneSeriesDetalle =
    Array.isArray(item.seriesDetalle) && item.seriesDetalle.length > 0;
  // Spec 112 (B1): un registro viejo muestra el nombre actual del catálogo (lo guardado no cambia).
  const nombreVisible = nombreCanonicoEjercicio(item.ejercicio);
  const subtitulo = [item.grupoMuscular, item.implemento].filter(Boolean).join(' · ');

  const alternarExpandido = () => {
    vibrarSeleccionBascula();
    setExpandido((prev) => !prev);
  };

  return (
    // Spec 108 (D1, I6): el id deja enfocar la tarjeta en la web justo después de guardarla.
    <View style={styles.tarjetaEntrenamiento} nativeID={`entreno-${item.id}`}>
      {/* Spec 292 (CA-4): fila sin caja; el «⋯» a la derecha del nombre y su panel a lo ancho, debajo. */}
      <View style={styles.cabeceraTarjeta}>
        {/* Sin item.id: en esta lista es el id del registro, no el del catálogo */}
        <View style={styles.miniaturaTarjeta}>
          <MiniaturaEjercicio
            nombre={nombreVisible}
            grupoMuscular={item.grupoMuscular}
            implemento={item.implemento}
            tamano={40}
          />
        </View>
        <View style={styles.infoTituloEjercicio}>
          <View style={styles.filaNombre}>
            <Text style={styles.nombreEjercicioTarjeta}>{nombreVisible}</Text>
            {esRecord ? (
              <View style={styles.badgeRecordTarjeta} accessible accessibilityLabel="Nuevo récord personal">
                <Feather name="award" size={11} color={TOKENS.colors.accent} style={styles.iconoRecordTarjeta} />
                <Text style={styles.textoBadgeRecordTarjeta} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
                  Récord
                </Text>
              </View>
            ) : null}
          </View>
          {subtitulo ? <Text style={styles.subtituloTarjeta}>{subtitulo}</Text> : null}
          <Text style={styles.resumenTarjeta}>{resumenRegistro(item)}</Text>

          {/* Spec 292 (CA-4): acciones de texto bajo el nombre, alineadas con él (sangría de la miniatura). */}
          <View style={styles.filaAccionesTarjeta}>
            {String(nombreVisible ?? '').trim() && typeof onVerProgreso === 'function' ? (
              <Tocable
                accessibilityRole="button"
                accessibilityLabel={`Ver progreso de ${nombreVisible}`}
                style={styles.botonAccionTarjeta}
                onPress={() => onVerProgreso(nombreVisible)}
              >
                <Feather name="trending-up" size={14} color={TOKENS.colors.textSecondary} style={styles.iconoAccionTarjeta} />
                <Text style={styles.textoAccionTarjeta} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
                  Ver progreso
                </Text>
              </Tocable>
            ) : null}
            {tieneSeriesDetalle ? (
              <Tocable
                accessibilityRole="button" accessibilityLabel={expandido ? 'Ocultar series' : `Ver ${conNumero(item.seriesDetalle.length, 'serie', 'series')}`} aria-expanded={expandido}
                style={styles.botonAccionTarjeta}
                onPress={alternarExpandido}
              >
                <Text style={styles.textoAccionTarjeta} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
                  {expandido ? 'Ocultar series' : `Ver ${conNumero(item.seriesDetalle.length, 'serie', 'series')}`}
                </Text>
                <Feather name={expandido ? 'chevron-up' : 'chevron-down'} size={16} color={TOKENS.colors.textSecondary} style={styles.iconoAlternarDesglose} />
              </Tocable>
            ) : null}
          </View>

          {tieneSeriesDetalle && expandido ? (
            <View style={styles.listaSeries}>
              {/* Spec 121 (RF-3): «Mi peso + 10 kg × 8 @ 8 · calentamiento» (Spec 142) con peso corporal, RPE y tipo. */}
              {item.seriesDetalle.map((serieItem, sIdx) => {
                const corporal = item.implemento === 'Corporal';
                const rpe = textoRpe(serieItem);
                const tipo = nombreTipo(serieItem);
                return (
                  <View key={String(sIdx)} style={styles.lineaSerie}>
                    <Text style={styles.numeroSerieChip}>{`S${serieItem.serie}`}</Text>
                    <Text style={styles.textoSerieChip}>
                      {`${textoSerie(serieItem, { corporal }).texto}${rpe ? ` ${rpe}` : ''}${tipo ? ` · ${tipo}` : ''}`}
                    </Text>
                  </View>
                );
              })}
            </View>
          ) : null}
        </View>
        {/* Spec 051: los días pasados de la tira también se corrigen. Spec 152 (CA-3): Editar y Borrar, en el menú «…». */}
        <MenuOpcionesRegistro nombre={nombreVisible} item={item} onEditar={onEditar} onBorrar={onBorrar} />
      </View>
    </View>
  );
}

export default function EntrenamientosView({
  entrenamientos = [],
  onEntrenamientosActualizados,
  onLiveModeChange,
  // Spec 054: mientras App.js no termina de leer el almacenamiento no se pinta el estado vacío.
  cargado = true,
  errorCargaRegistros = false,
  // Spec 115: «Ir a Configuración» desde «Analizar mi sesión» sin clave.
  onAbrirConfiguracion,
  // Spec 168: el engranaje de la esquina abre Ajustes.
  onAbrirAjustes,
  // Spec 123 (B4): resumen por fecha (el reciente de la 116) para la meta que cuenta estudio o cualquier área.
  resumenHabitos = null,
  // Spec 176 (CA-1): «Empezar en casa» de Inicio llega con «Rutinas» abierto (solo cuenta al montar).
  abrirRutinasAlEntrar = false,
  // Spec 204 (CA-3): con el perfil se sabe si ya entrenaba antes (sin él, como siempre).
  perfilUsuario = null,
}) {
  // Spec 105c: en la web, el foco por Tab no queda detrás de la barra de pestañas.
  const insets = useSafeInsets();
  const baja = useVentanaBaja();
  const altoPestanas = altoBarraPestanas(insets.bottom, baja);
  // Spec 135 (D2): «hoy» cambia solo al pasar la medianoche; la fecha elegida lo sigue si estaba en hoy.
  const hoyDinamico = useFechaHoy();
  // Spec 209 (CA-1): en Entrenos, la tira marca solo los días con algún entreno (fuerza o cardio).
  const diasConEntreno = useMemo(
    () => [...new Set((Array.isArray(entrenamientos) ? entrenamientos : []).map((e) => e?.fecha).filter(esFechaValida))],
    [entrenamientos]
  );
  const [fechaSeleccionada, setFechaSeleccionada] = useFechaSeleccionadaDeHoy(hoyDinamico);
  const [catalogoModalVisible, setCatalogoModalVisible] = useState(false);
  const [abrirConBusqueda, setAbrirConBusqueda] = useState(false);
  const [liveModeVisible, setLiveModeVisible] = useState(false);
  const liveModeVisibleRef = useRef(false);
  const [ejercicioActivo, setEjercicioActivo] = useState(null);
  const [draftSesion, setDraftSesion] = useState(null);
  const [borradorPendiente, setBorradorPendiente] = useState(null);
  // undefined hasta comprobar el almacenamiento, null si se comprobó que no hay pendiente.
  const borradorPendienteRef = useRef(undefined);
  const dialogoBorradorRef = useRef(false);
  const montadoRef = useRef(false);
  // Abrir otro formulario invalida una solicitud previa aunque el formulario se cierre durante la espera.
  const aperturasFormularioRef = useRef(0);
  useLayoutEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
      aperturasFormularioRef.current += 1;
    };
  }, []);
  const [ejerciciosPersonalizados, setEjerciciosPersonalizados] = useState([]);
  const [progresoDe, setProgresoDe] = useState(null);
  // Spec 085: la acción «Compartir» solo existe si el sistema tiene menú de compartir (nunca en la web).
  const [puedeCompartir, setPuedeCompartir] = useState(false);
  const [compartiendo, setCompartiendo] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    let vigente = true;
    Promise.resolve()
      .then(() => Sharing.isAvailableAsync())
      .catch(() => false)
      .then((disponible) => {
        if (vigente) setPuedeCompartir(disponible === true);
      });
    return () => {
      vigente = false;
    };
  }, []);
  const [registroEditando, setRegistroEditando] = useState(null);
  // Spec 097: modal de cardio (crear en el día seleccionado o editar uno guardado).
  const [cardioAbierto, setCardioAbierto] = useState(false);
  const cardioAbiertoRef = useRef(false);
  const [cardioEditando, setCardioEditando] = useState(null);
  // Spec 105 (RF-f3): actividad elegida al venir desde la búsqueda del catálogo («Caminar»).
  const [actividadCardioInicial, setActividadCardioInicial] = useState(null);
  // Cardio desde el catálogo: se abre cuando el catálogo ya se cerró, para no apilar dos modales (Spec 102).
  const timerCardioRef = useRef(null);
  useEffect(
    () => () => {
      if (timerCardioRef.current) clearTimeout(timerCardioRef.current);
    },
    []
  );
  const [aperturaCardio, setAperturaCardio] = useState(0);
  // Spec 125: minutos ya puestos en el cardio (caminata del plan «Caminar y movilidad»).
  const [minutosCardioIniciales, setMinutosCardioIniciales] = useState(null);
  // Spec 125 (menor): la movilidad que arranca al cerrar ese cardio (guardando o no); se consume una sola vez.
  const movilidadPendienteRef = useRef(null);
  const timerMovilidadRef = useRef(null);
  useEffect(
    () => () => {
      if (timerMovilidadRef.current) clearTimeout(timerMovilidadRef.current);
    },
    []
  );
  // Spec 125: estado del plan «Empiezo de cero» (null sin plan) y la hoja «Cómo va».
  const [planCero, setPlanCero] = useState(null);
  const [comoVaVisible, setComoVaVisible] = useState(false);
  const recargarPlan = useCallback(async () => {
    const estado = await cargarPlanCero();
    setPlanCero(estado);
    return estado;
  }, []);
  useEffect(() => {
    let vigente = true;
    cargarPlanCero().then((estado) => {
      if (vigente) setPlanCero(estado);
    });
    return () => {
      vigente = false;
    };
  }, []);
  // Spec 101: pantalla de rutinas y rutina en curso en Live Mode ({ id, nombre, ejercicios, indice } o null).
  const [rutinasVisible, setRutinasVisible] = useState(() => Boolean(abrirRutinasAlEntrar));
  const [aperturaRutinas, setAperturaRutinas] = useState(0);
  const [rutinaEnCurso, setRutinaEnCurso] = useState(null);
  // Spec 101: marca de esta pasada de la rutina; un récord intermedio no lo borra un ejercicio posterior.
  const pasadaRutinaRef = useRef(null);
  // Spec 139: resumen «Rutina terminada» ({ fecha, nombre, minutos, ejercicios, series, volumen, records } o null).
  const [resumenRutinaHoy, setResumenRutinaHoy] = useState(null);
  useEffect(() => {
    let vigente = true;
    leerResumenRutina().then((guardado) => {
      if (!vigente || !guardado) return;
      // Solo el mismo día: si es de otro, se borra.
      if (guardado.fecha !== obtenerFechaLocal()) {
        borrarResumenRutina();
        return;
      }
      setResumenRutinaHoy(guardado);
    });
    return () => {
      vigente = false;
    };
  }, []);
  const cerrarResumenRutina = () => {
    setResumenRutinaHoy(null);
    borrarResumenRutina();
  };
  // Spec 101, RF-1: con el texto grande, «Rutinas» y «Registrar cardio» van uno debajo del otro.
  // Spec 126 (RF-4): la escala efectiva (sistema × «Más grande» de la app), no solo la del sistema.
  const filaApilada = useEscalaEfectiva() > 1.15;
  // Spec 051: día con el que Live Mode guarda el ejercicio nuevo (puede ser un día pasado de la tira).
  const [fechaRegistro, setFechaRegistro] = useState(null);
  // Spec 059: récord del último ejercicio guardado ({ ejercicio, marca }) y hora del último guardado nuevo (RF-3).
  const [recordReciente, setRecordReciente] = useState(null);
  // Spec 154 (CA-3): marca del récord que ya vibró, para no repetir el háptico si la franja se vuelve a montar.
  const recordVibradoRef = useRef(null);
  const guardadoEnRef = useRef(0);
  const silenciarMeta = useCallback(() => Date.now() - guardadoEnRef.current < VENTANA_GUARDADO_MS, []);

  const esHoy = fechaSeleccionada === hoyDinamico;
  // Spec 139: la tarjeta «Rutina terminada» solo con un resumen de hoy y el día de hoy a la vista.
  const verResumenRutina = Boolean(
    resumenRutinaHoy && resumenRutinaHoy.fecha === hoyDinamico && fechaSeleccionada === hoyDinamico
  );
  // Spec 034: la misma meta que en Inicio (se sincroniza por suscripción).
  // Spec 123: con la meta contando estudio o cualquier área, el recuento sale del resumen de hábitos.
  const motivacion = useMotivacionEntrenos({ entrenamientos, fechaHoy: hoyDinamico, resumenHabitos });
  // Spec 111 (RF-7): «Meta cumplida · 4 días» en lugar de «Semana 4/3».
  const textoFilaSemana = textoSemana({
    dias: motivacion.semana?.diasEntrenados,
    meta: motivacion.semana?.meta,
    cuenta: motivacion.semana?.cuenta,
  });
  // Spec 116 (RF-1): días con entreno (fuerza o cardio) en los últimos 14; con 0 no se muestra.
  // Spec 282 (CA-5): no mientras la ventana es corta (ya está la fila de la semana).
  const lineaVentanaEntrenos = useMemo(() => {
    const v = ventanaActividad({ fechas: fechasEntreno(entrenamientos), hoy: hoyDinamico });
    return v?.desdeInicio ? null : textoVentana(v, 'Entrenaste');
  }, [entrenamientos, hoyDinamico]);
  // Spec 053: microcelebración al cumplir la meta semanal con un registro (también de un día pasado).
  // Spec 059, RF-3: si el mismo guardado fue récord, la meta no vuelve a vibrar ni a sonar.
  // Spec 123 (B4): solo se celebra cuando la meta cuenta entrenos (con otra cuenta, «Meta cumplida» sin animación).
  const celebraEntreno = motivacion.cuenta === 'entreno';
  const { celebrando } = useCelebracionMetaSemanal({
    semana: celebraEntreno ? motivacion.semana : null,
    cargado: celebraEntreno && cargado,
    silenciarSi: silenciarMeta,
  });

  const abrirCatalogoConModo = (enfocar) => {
    if (dialogoBorradorRef.current) return;
    aperturasFormularioRef.current += 1;
    setAbrirConBusqueda(enfocar);
    setCatalogoModalVisible(true);
  };

  const puedeAbrirFuerza = useCallback((apertura = aperturasFormularioRef.current) => (
    montadoRef.current &&
    apertura === aperturasFormularioRef.current &&
    !liveModeVisibleRef.current &&
    !cardioAbiertoRef.current &&
    !timerCardioRef.current
  ), []);

  const cambiarEstadoLiveMode = useCallback(
    (activo) => {
      liveModeVisibleRef.current = activo;
      setLiveModeVisible(activo);
      if (typeof onLiveModeChange === 'function') {
        onLiveModeChange(activo);
      }
    },
    [onLiveModeChange]
  );

  const abrirBorrador = useCallback((borrador) => {
    if (timerMovilidadRef.current) clearTimeout(timerMovilidadRef.current);
    timerMovilidadRef.current = null;
    const hoy = obtenerFechaLocal();
    setFechaRegistro(fechaDeBorrador(borrador, hoy) ?? hoy);
    setDraftSesion(borrador);
    setEjercicioActivo({
      id: borrador.idEjercicio || `draft-${Date.now()}`,
      nombre: borrador.ejercicio,
      grupoMuscular: borrador.grupoMuscular || 'Pecho',
      implemento: borrador.implemento || 'Barra',
    });
    // Spec 101, RF-12: la rutina vuelve solo si su ejercicio actual es el del borrador.
    const rc = borrador.rutina;
    const itemRc = rc?.ejercicios?.[rc.indice];
    const mismaRutina = itemRc && normalizarNombre(itemRc.ejercicio) === normalizarNombre(borrador.ejercicio);
    pasadaRutinaRef.current = mismaRutina ? `${rc.id}-${Date.now()}` : null;
    setRutinaEnCurso(mismaRutina ? rc : null);
    borradorPendienteRef.current = null;
    setBorradorPendiente(null);
    cambiarEstadoLiveMode(true);
  }, [cambiarEstadoLiveMode]);

  useEffect(() => {
    let montado = true;
    borradorPendienteRef.current = undefined;
    const apertura = aperturasFormularioRef.current;

    const inicializar = async () => {
      try {
        if (mutacionBorradorEnCurso) await mutacionBorradorEnCurso;
        if (!montado || !montadoRef.current) return;
        const [catalogoPers, draftGuardado] = await Promise.all([
          cargarCatalogoPersonalizado(),
          cargarSesionActivaDraft({ propagarErrorDeLectura: true }).catch(() => undefined),
        ]);

        if (!montado || !montadoRef.current) return;

        setEjerciciosPersonalizados(catalogoPers);
        if (draftGuardado === undefined) {
          mostrarAlerta('No se pudo leer el borrador', 'Sal de Entrenos y vuelve a entrar para intentar de nuevo.');
          return;
        }

        const borrador = draftGuardado?.ejercicio ? draftGuardado : null;
        const hoy = obtenerFechaLocal();
        if (fechaDeBorrador(borrador, hoy) === hoy && puedeAbrirFuerza(apertura)) {
          abrirBorrador(borrador);
        } else {
          borradorPendienteRef.current = borrador;
          setBorradorPendiente(borrador);
        }
      } catch (err) {
        console.error('Error al inicializar EntrenamientosView:', err);
      }
    };

    inicializar();

    return () => {
      montado = false;
    };
  }, [abrirBorrador, puedeAbrirFuerza]);

  // Spec 107 (RF-8): en el orden de la sesión, del primero que se guardó al último.
  const entrenamientosFecha = useMemo(
    () => registrosDelDiaEnOrden(entrenamientos, fechaSeleccionada),
    [entrenamientos, fechaSeleccionada]
  );

  // Spec 142: quien no ha levantado peso en 28 días ve «Ejercicios» y «Minutos» en vez de «Series» y «Volumen».
  // Revisión: un día del historial con series con peso se ve siempre como siempre (Series y Volumen).
  const sinPesas = useMemo(
    // Spec 241: con un plan sin pesas activo (casa o caminar) tampoco hay «Kilos movidos», aunque aún no haya registros.
    () =>
      (entrenaSinPesas(entrenamientos, hoyDinamico) ||
        (planCero?.planId !== 'cero-gimnasio' && resumenPlan(planCero, hoyDinamico)?.terminado === false)) &&
      !registrosConPeso(entrenamientosFecha),
    [entrenamientos, hoyDinamico, entrenamientosFecha, planCero]
  );
  // Spec 184 y 192: los minutos de cardio del día, con o sin pesas; con 0 no se muestran.
  const metricaCardio = useMemo(() => {
    const minutos = minutosCardio(entrenamientosFecha);
    return minutos > 0 ? [{ etiqueta: 'Cardio', valor: String(minutos), unidad: 'min' }] : [];
  }, [entrenamientosFecha]);

  // Spec 030: historial por ejercicio calculado una vez para las insignias de récord.
  const indiceHistoriales = useMemo(() => indexarHistoriales(entrenamientos), [entrenamientos]);
  const idsRecord = useMemo(
    () =>
      new Set(
        entrenamientosFecha
          .filter((item) => registroEsRecord(entrenamientos, item, indiceHistoriales))
          .map((item) => item.id)
      ),
    [entrenamientos, entrenamientosFecha, indiceHistoriales]
  );

  // Spec 097: «Ejercicios», series, volumen y «Compartir» son solo de fuerza.
  const fuerzaFecha = useMemo(() => soloFuerza(entrenamientosFecha), [entrenamientosFecha]);
  // Spec 318 (CA-1, CA-5): último día anterior con fuerza, para ofrecer repetirlo desde el vacío de hoy.
  const ultimoFuerza = useMemo(() => ultimoDiaConFuerza(entrenamientos, hoyDinamico), [entrenamientos, hoyDinamico]);
  const ejerciciosUltimo = useMemo(
    () => (ultimoFuerza ? rutinaDesdeRegistros(ultimoFuerza.registros).ejercicios : []),
    [ultimoFuerza]
  );
  const resumenDia = useMemo(
    () =>
      fuerzaFecha.reduce(
        (acc, item) => ({
          series: acc.series + (Number(item.series) || 0),
          // Derivado de las series (peso × reps) para que los registros antiguos sin volumenTotal cuenten.
          volumen: acc.volumen + seriesDeRegistro(item).reduce((v, s) => v + s.peso * s.repeticiones, 0),
        }),
        { series: 0, volumen: 0 }
      ),
    [fuerzaFecha]
  );

  // Spec 036/040: series de la última vez para «Repetir» y los valores en gris de Live Mode.
  const nombreActivo = ejercicioActivo?.nombre;
  // Spec 055, RF-4: al registrar un día pasado, solo cuentan las sesiones anteriores a ese día.
  // Sesiones que ve Live Mode: en un día pasado, solo las anteriores a ese día (Specs 040 y 059).
  // Spec 121 (B4): en un paso de superserie, sin los registros de ese día (A2 no toma A1 como «la última vez»);
  // lo usan también el objetivo y el estancamiento.
  const enPasoSuperserie = rutinaEnCurso?.ejercicios?.[rutinaEnCurso?.indice]?.grupo !== undefined;
  const fuenteLiveMode = useMemo(() => {
    if (registroEditando || !nombreActivo) return null;
    const esPasado = esFechaValida(fechaRegistro) && fechaRegistro !== hoyDinamico;
    const dia = esFechaValida(fechaRegistro) ? fechaRegistro : hoyDinamico;
    if (esPasado || (Boolean(rutinaEnCurso) && enPasoSuperserie)) {
      return (Array.isArray(entrenamientos) ? entrenamientos : []).filter(
        (r) => esFechaValida(r?.fecha) && r.fecha < dia
      );
    }
    return entrenamientos;
  }, [entrenamientos, nombreActivo, registroEditando, fechaRegistro, hoyDinamico, rutinaEnCurso, enPasoSuperserie]);
  const ultimaSesion = useMemo(
    () => (fuenteLiveMode ? ultimaSesionEjercicio(fuenteLiveMode, nombreActivo) : null),
    [fuenteLiveMode, nombreActivo]
  );
  // Spec 273 (CA-9): sugerencias de «Usar en mi próxima sesión». Se leen al montar y al cerrar o cambiar el progreso,
  // nunca con Live Mode abierto. Solo hoy, sin edición, fuera de superseries y con la misma última sesión.
  const [pendientes, setPendientes] = useState({});
  const pendientesMontadoRef = useRef(true);
  const recargarPendientes = useCallback(() => {
    cargarProgresionesPendientes().then((mapa) => {
      if (pendientesMontadoRef.current) setPendientes(mapa);
    });
  }, []);
  useEffect(() => {
    pendientesMontadoRef.current = true;
    recargarPendientes();
    return () => {
      pendientesMontadoRef.current = false;
    };
  }, [recargarPendientes]);
  const sugerencia = useMemo(
    () =>
      !registroEditando && (!esFechaValida(fechaRegistro) || fechaRegistro === hoyDinamico) && !enPasoSuperserie
        ? sugerenciaVigente(pendientes, nombreActivo, ultimaSesion)
        : null,
    [registroEditando, fechaRegistro, hoyDinamico, enPasoSuperserie, pendientes, nombreActivo, ultimaSesion]
  );
  // Spec 275 (CA-2): rutinas para la regla de la 271, leídas al montar y al abrir Live Mode (null hasta la primera
  // lectura; las relecturas conservan la lista anterior). El objetivo de Live Mode sale de esa misma regla.
  const [rutinasGuardadas, setRutinasGuardadas] = useState(null);
  const rutinasPedidasRef = useRef(false);
  useEffect(() => {
    if (!liveModeVisible && rutinasPedidasRef.current) return undefined;
    rutinasPedidasRef.current = true;
    let vigente = true;
    cargarRutinas().then((lista) => {
      if (vigente) setRutinasGuardadas(lista);
    });
    return () => {
      vigente = false;
    };
  }, [liveModeVisible]);
  const objetivoProgresion = useMemo(() => {
    if (!fuenteLiveMode || registroEditando || (esFechaValida(fechaRegistro) && fechaRegistro !== hoyDinamico)) {
      return undefined;
    }
    if (rutinasGuardadas === null) return null;
    return objetivoDesdeProgresion(
      decidirProgresion({
        entrenamientos: fuenteLiveMode,
        nombre: nombreActivo,
        rutinas: rutinasGuardadas,
        menor: tratarComoMenor(perfilUsuario),
      }),
      ultimaSesion
    );
  }, [fuenteLiveMode, registroEditando, fechaRegistro, hoyDinamico, rutinasGuardadas, nombreActivo, perfilUsuario, ultimaSesion]);
  // Spec 083: estancamiento del ejercicio activo con la misma fuente.
  const estancado = useMemo(
    () => (fuenteLiveMode ? detectarEstancamiento(historialEjercicio(fuenteLiveMode, nombreActivo)) : null),
    [fuenteLiveMode, nombreActivo]
  );
  // Spec 105a (D3): mejor peso anterior para el «¿Seguro?». En edición, sin el registro que se edita.
  const pesoMaximoPrevio = useMemo(() => {
    if (!nombreActivo) return null;
    const fuente = registroEditando
      ? (Array.isArray(entrenamientos) ? entrenamientos : []).filter((r) => r?.id !== registroEditando.id)
      : fuenteLiveMode;
    return recordsEjercicio(historialEjercicio(fuente || [], nombreActivo))?.pesoMaximo?.valor ?? null;
  }, [entrenamientos, fuenteLiveMode, nombreActivo, registroEditando]);

  const retomarBorrador = async (apertura) => {
    try {
      if (!puedeAbrirFuerza(apertura)) return;
      // Releer ahora para ajustar el tiempo de la rutina con la pausa completa (Spec 238).
      const borrador = await cargarSesionActivaDraft();
      if (!puedeAbrirFuerza(apertura)) return;
      if (!borrador?.ejercicio) {
        mostrarAlerta('No se pudo retomar', 'Intenta seguir con el ejercicio de nuevo.');
        return;
      }
      setRutinasVisible(false);
      abrirBorrador(borrador);
    } finally {
      dialogoBorradorRef.current = false;
    }
  };

  const alPulsarSeguirBorrador = () => {
    if (!borradorPendienteRef.current || dialogoBorradorRef.current || !puedeAbrirFuerza()) return;
    dialogoBorradorRef.current = true;
    return retomarBorrador(aperturasFormularioRef.current);
  };

  const sinPisarBorrador = async (continuar) => {
    const borrador = borradorPendienteRef.current;
    if (borrador === undefined || dialogoBorradorRef.current || !puedeAbrirFuerza()) return;

    dialogoBorradorRef.current = true;
    const apertura = aperturasFormularioRef.current;
    if (!borrador) {
      try {
        await continuar(apertura);
      } finally {
        dialogoBorradorRef.current = false;
      }
      return;
    }

    const nombre = nombreCanonicoEjercicio(borrador.ejercicio);
    const hoy = obtenerFechaLocal();
    const fecha = fechaDeBorrador(borrador, hoy);
    const cuando = fecha ? ` el ${etiquetaFechaConAnioSiOtro(fecha, hoy)}` : '';
    mostrarAlerta(
      'Tienes un ejercicio a medias',
      `${nombre} quedó a medias${cuando}. Si empiezas otro, se borra lo que anotaste ahí.`,
      [
        { text: 'Cancelar', style: 'cancel', onPress: () => { dialogoBorradorRef.current = false; } },
        { text: `Seguir con ${nombre}`, onPress: () => retomarBorrador(apertura) },
        {
          text: 'Borrar y empezar otro',
          style: 'destructive',
          onPress: async () => {
            try {
              if (!puedeAbrirFuerza(apertura)) return;
              const eliminado = await esperarMutacionBorrador(eliminarSesionActivaDraft());
              if (!montadoRef.current) return;
              if (eliminado !== true) {
                if (puedeAbrirFuerza(apertura)) {
                  mostrarAlerta('No se pudo borrar', 'Tu ejercicio a medias sigue disponible.');
                }
                return;
              }
              borradorPendienteRef.current = null;
              setBorradorPendiente(null);
              if (puedeAbrirFuerza(apertura)) await continuar(apertura);
            } finally {
              dialogoBorradorRef.current = false;
            }
          },
        },
      ]
    );
  };

  const manejarSeleccionarEjercicio = (ejercicio) => {
    setCatalogoModalVisible(false);
    sinPisarBorrador(() => {
      setDraftSesion(null);
      setRutinaEnCurso(null);
      setFechaRegistro(fechaSeleccionada);
      setEjercicioActivo(ejercicio);
      cambiarEstadoLiveMode(true);
    });
  };

  const abrirCardio = (registro = null, actividadInicial = null, minutosIniciales = null) => {
    aperturasFormularioRef.current += 1;
    cardioAbiertoRef.current = true;
    setCardioEditando(registro);
    setActividadCardioInicial(registro ? null : actividadInicial);
    setMinutosCardioIniciales(registro ? null : minutosIniciales);
    setAperturaCardio((n) => n + 1);
    setCardioAbierto(true);
  };

  const iniciarEdicion = (registro) => {
    vibrarSeleccionBascula();
    // Spec 097, RF-5: un cardio se edita en su modal, nunca en Live Mode.
    if (esCardio(registro)) {
      abrirCardio(registro);
      return;
    }
    aperturasFormularioRef.current += 1;
    setRegistroEditando(registro);
    setDraftSesion(null);
    setRutinaEnCurso(null);
    setEjercicioActivo({
      id: null,
      nombre: registro.ejercicio,
      grupoMuscular: registro.grupoMuscular,
      implemento: registro.implemento,
    });
    cambiarEstadoLiveMode(true);
  };

  // Spec 101, RF-9: empieza una rutina (propia o plantilla) en el día seleccionado.
  const abrirRutinas = () => {
    if (dialogoBorradorRef.current) return;
    vibrarSeleccionBascula();
    aperturasFormularioRef.current += 1;
    setAperturaRutinas((n) => n + 1);
    setRutinasVisible(true);
  };

  const borradorDeRutina = (rc, fecha) => {
    const activo = ejercicioActivoDeRutina(rc);
    return {
      activo,
      borrador: {
        idEjercicio: activo.id,
        ejercicio: activo.nombre,
        grupoMuscular: activo.grupoMuscular,
        implemento: activo.implemento,
        seriesDetalle: [],
        iniciadoEn: Date.now(),
        fecha,
        rutina: rc,
      },
    };
  };

  const empezarRutina = (rutina) => {
    // Spec 121 (B3): las superseries se expanden en rondas antes de sanear la rutina en curso.
    const preparada = sanearRutinaEnCurso({
      id: rutina?.id,
      nombre: rutina?.nombre,
      ejercicios: expandirSuperseries(rutina?.ejercicios),
      indice: 0,
      hechos: [],
    });
    if (!preparada) return;
    return sinPisarBorrador(async (apertura) => {
      setRutinasVisible(false);
      // Specs 139 y 246: la espera del diálogo queda fuera del tiempo de la rutina.
      const ahora = Date.now();
      const rc = { ...preparada, iniciadaEn: ahora, empezadaEn: ahora };
      const fecha = esFechaValida(fechaSeleccionada) ? fechaSeleccionada : obtenerFechaLocal();
      const { activo, borrador } = borradorDeRutina(rc, fecha);
      // Si la app se cierra antes de escribir nada, se reanuda en este ejercicio (si falla, se sigue igual).
      const guardado = await esperarMutacionBorrador(guardarSesionActivaDraft(borrador));
      if (!montadoRef.current) return;
      if (!puedeAbrirFuerza(apertura)) {
        if (guardado) {
          borradorPendienteRef.current = guardado;
          setBorradorPendiente(guardado);
        }
        return;
      }
      setFechaRegistro(fecha);
      setRegistroEditando(null);
      setDraftSesion(null);
      pasadaRutinaRef.current = `${rc.id}-${ahora}`;
      setRutinaEnCurso(rc);
      setEjercicioActivo(activo);
      cambiarEstadoLiveMode(true);
    });
  };

  // Spec 318 (CA-2): repite el último entreno de fuerza por el mismo camino que «Empezar» una rutina, sin guardarla.
  const repetirUltimo = () => {
    if (!ultimoFuerza) return;
    vibrarSeleccionBascula();
    const fechaCorta = etiquetaFechaConAnioSiOtro(ultimoFuerza.fecha, hoyDinamico, { conDiaSemana: false });
    empezarRutina({
      id: `repetir-${ultimoFuerza.fecha}`,
      nombre: `Entreno del ${fechaCorta}`.slice(0, NOMBRE_RUTINA_MAX),
      ejercicios: ejerciciosUltimo,
    });
  };

  const cerrarCardio = () => {
    cardioAbiertoRef.current = false;
    setCardioAbierto(false);
    setCardioEditando(null);
    // Spec 125: con la caminata del plan, al cerrar (guardando o cancelando) arranca la movilidad, cuando el
    // modal de cardio ya se cerró (no se apilan dos modales, como en la Spec 102).
    const pendiente = movilidadPendienteRef.current;
    movilidadPendienteRef.current = null;
    if (pendiente) {
      if (timerMovilidadRef.current) clearTimeout(timerMovilidadRef.current);
      timerMovilidadRef.current = setTimeout(() => {
        timerMovilidadRef.current = null;
        empezarRutina(pendiente);
      }, RETARDO_TRAS_ALERTA_MS);
    }
  };

  // Spec 097, RF-3: ya está guardado; aquí solo se refresca, se confirma y se cierra.
  // Marca guardadoEnRef para que la celebración de la meta semanal no repita háptico ni sonido (Spec 059).
  const manejarCardioGuardado = (lista, editado) => {
    guardadoEnRef.current = Date.now();
    cerrarCardio();
    const texto = editado ? 'Cardio actualizado' : 'Cardio guardado';
    anunciar(texto);
    mostrarConfirmacion(texto);
    vibrarExito();
    reproducirSonido('exito');
    if (typeof onEntrenamientosActualizados === 'function') {
      onEntrenamientosActualizados(lista);
    }
  };

  /**
   * Spec 101, RF-10: pasa al siguiente ejercicio sin cerrar Live Mode y conservando la fecha.
   * Devuelve false si era el último (quien llama cierra). El borrador nuevo va sin series, para que
   * las del ejercicio anterior (p. ej. de un borrador reanudado) no se vuelquen en el siguiente.
   * Spec 139: `rcActual` (opcional) es la rutina con `hechos` ya al día; si falta, la del estado.
   */
  const avanzarRutina = async (fecha, rcActual) => {
    const rc = rcActual ?? rutinaEnCurso;
    if (!rc || rc.indice + 1 >= rc.ejercicios.length) return false;
    const siguiente = { ...rc, indice: rc.indice + 1 };
    const { activo, borrador } = borradorDeRutina(siguiente, esFechaValida(fecha) ? fecha : obtenerFechaLocal());
    setDraftSesion({ ...borrador, seriesDetalle: [] });
    setRutinaEnCurso(siguiente);
    setEjercicioActivo(activo);
    await guardarSesionActivaDraft(borrador);
    return true;
  };

  // Spec 101, RF-11: saltar no guarda; en el último, cierra.
  const manejarSaltarEjercicio = async () => {
    await eliminarSesionActivaDraft();
    let avanzo = false;
    try {
      avanzo = await avanzarRutina(fechaRegistro);
    } catch (err) {
      console.error('Error al pasar al siguiente ejercicio de la rutina:', err);
    }
    if (!avanzo) manejarDescartarLiveMode();
  };

  // Spec 154 (CA-3): un solo háptico de éxito por récord, al asentarse la franja (también con «Quitar animaciones»;
  // la preferencia de hápticos la aplica haptics.js).
  const vibrarRecord = (marca) => {
    if (recordVibradoRef.current === marca) return;
    recordVibradoRef.current = marca;
    vibrarExito();
  };

  /**
   * Spec 059: comprueba el récord con la lista de antes de guardar. `anunciarlo` false lo deja a Live Mode (Spec 101).
   * `fechaVisible`: el día que quedará seleccionado (la franja solo se monta en el día del récord).
   */
  const comprobarRecord = (antes, datosEjercicio, fecha, anunciarlo, fechaVisible = fechaSeleccionada) => {
    const pasada = rutinaEnCurso ? pasadaRutinaRef.current : null;
    try {
      const esRecord = registroEsRecord(antes, {
        ejercicio: datosEjercicio.ejercicio,
        seriesDetalle: datosEjercicio.seriesDetalle,
        fecha,
      });
      if (esRecord) {
        if (anunciarlo) anunciar(`Nuevo récord en ${datosEjercicio.ejercicio}`);
        // Spec 154 (CA-3): el háptico de éxito lo da la franja al asentarse (`onAsentado`), uno solo por récord.
        // Si la franja no se va a montar (otro día seleccionado), vibra aquí; `vibrarRecord` evita repetirlo.
        const marca = guardadoEnRef.current;
        if (fecha !== fechaVisible) vibrarRecord(marca);
        const nuevo = {
          ejercicio: datosEjercicio.ejercicio,
          // Spec 151: el peso máximo de lo guardado, para «¡Nuevo récord! Sentadilla 70 kg».
          peso: resumirSeries(seriesDeRegistro({ ejercicio: datosEjercicio.ejercicio, seriesDetalle: datosEjercicio.seriesDetalle })).pesoMaximo,
          // Spec 154 (CA-2): la cifra cuenta desde el récord anterior.
          pesoAnterior: mejorPesoAnterior(antes, datosEjercicio.ejercicio, fecha),
          marca,
          fecha,
          ...(pasada ? { pasada } : {}),
        };
        // Spec 261 (CA-5): en la misma pasada de la rutina se juntan los ejercicios con récord (sin repetir).
        setRecordReciente((previo) => {
          if (!pasada || previo?.pasada !== pasada || previo?.fecha !== fecha) return nuevo;
          const lista = Array.isArray(previo.ejercicios) ? previo.ejercicios : [previo.ejercicio];
          const repetido = lista.some((n) => normalizarNombre(n) === normalizarNombre(nuevo.ejercicio));
          return { ...nuevo, ejercicios: repetido ? lista : [...lista, nuevo.ejercicio] };
        });
      } else {
        // Con rutina en curso se conserva el récord que ya dio esta misma pasada.
        setRecordReciente((previo) => (pasada && previo?.pasada === pasada ? previo : null));
      }
      return esRecord;
    } catch (errorRecord) {
      console.error('Error al comprobar el récord:', errorRecord);
      return false;
    }
  };

  /**
   * Spec 139: la rutina en curso con el ejercicio recién guardado sumado a `hechos`.
   * Series y volumen salen de lo guardado (misma cuenta que el resumen del día).
   */
  const rutinaConHecho = (rc, datosEjercicio, listaActualizada, record) => {
    if (!rc) return rc;
    const primero = Array.isArray(listaActualizada) ? listaActualizada[0] : null;
    const guardado =
      primero && normalizarNombre(primero.ejercicio) === normalizarNombre(datosEjercicio.ejercicio)
        ? primero
        : { ...datosEjercicio, series: Array.isArray(datosEjercicio.seriesDetalle) ? datosEjercicio.seriesDetalle.length : 0 };
    return {
      ...rc,
      hechos: sumarHecho(rc.hechos, {
        ejercicio: datosEjercicio.ejercicio,
        series: Number(guardado.series) || 0,
        volumen: seriesDeRegistro(guardado).reduce((v, s) => v + s.peso * s.repeticiones, 0),
        record: record === true,
      }),
    };
  };

  const cerrarEdicion = () => {
    cambiarEstadoLiveMode(false);
    setEjercicioActivo(null);
    setRegistroEditando(null);
    setFechaRegistro(null);
  };

  const manejarTerminarLiveMode = async (datosEjercicio) => {
    if (registroEditando) {
      // Spec 031: guardar la edición sin tocar el borrador ni la fecha seleccionada.
      try {
        const listaActualizada = await actualizarEntrenamiento(
          registroEditando.id,
          datosEjercicio.seriesDetalle
        );
        cerrarEdicion();
        // Spec 059: la franja de récord se queda solo hasta el siguiente guardado.
        setRecordReciente(null);
        if (typeof onEntrenamientosActualizados === 'function') {
          onEntrenamientosActualizados(listaActualizada);
        }
        return true;
      } catch (err) {
        console.error('Error al guardar la edición:', err);
        mostrarAlerta('Error', err?.message || 'No se pudieron guardar los cambios.');
        return false;
      }
    }
    try {
      // Spec 051: el día elegido al abrir Live Mode (o el del borrador restaurado).
      const fechaConsolidacion = esFechaValida(fechaRegistro) ? fechaRegistro : obtenerFechaLocal();
      // Spec 059, RF-1: la lista de antes de guardar, para que el propio registro no cuente.
      const antes = entrenamientos;

      // Spec 246: en la ronda 2 o siguientes de una superserie, las series se añaden a la ficha de la ronda anterior.
      const paso = rutinaEnCurso?.ejercicios?.[rutinaEnCurso.indice];
      const ficha =
        paso?.grupo !== undefined && paso.ronda > 1
          ? fichaDeRondaAnterior(await cargarEntrenamientos(), {
              ejercicio: datosEjercicio.ejercicio,
              implemento: datosEjercicio.implemento,
              fecha: fechaConsolidacion,
              desde: rutinaEnCurso.empezadaEn,
            })
          : null;
      let listaActualizada = null;
      if (ficha) {
        try {
          listaActualizada = await actualizarEntrenamiento(ficha.id, unirSeriesRonda(ficha.seriesDetalle, datosEjercicio.seriesDetalle));
        } catch (errorUnir) {
          console.error('No se pudo unir la ronda a su ficha:', errorUnir);
        }
      }
      const unida = Boolean(listaActualizada);
      if (!unida) {
        listaActualizada = await guardarEntrenamiento({
          ejercicio: datosEjercicio.ejercicio,
          grupoMuscular: datosEjercicio.grupoMuscular,
          implemento: datosEjercicio.implemento,
          seriesDetalle: datosEjercicio.seriesDetalle,
          fecha: fechaConsolidacion,
        });
      }

      await eliminarSesionActivaDraft();

      // Spec 101, RF-10: con otro ejercicio detrás, Live Mode sigue abierto y pasa a él.
      if (rutinaEnCurso && rutinaEnCurso.indice + 1 < rutinaEnCurso.ejercicios.length) {
        guardadoEnRef.current = Date.now();
        const record = comprobarRecord(antes, datosEjercicio, fechaConsolidacion, false);
        if (typeof onEntrenamientosActualizados === 'function') {
          onEntrenamientosActualizados(listaActualizada);
        }
        // Aparte: si avanzar falla, el ejercicio ya está guardado (no se devuelve false, que haría reintentar y duplicar).
        try {
          // Spec 139: la rutina con este ejercicio ya sumado a `hechos` se pasa como parámetro (no del closure).
          // Spec 246: con la ronda unida, `hechos` suma solo las series de esta ronda.
          await avanzarRutina(fechaConsolidacion, rutinaConHecho(rutinaEnCurso, datosEjercicio, unida ? null : listaActualizada, record));
        } catch (errorAvance) {
          console.error('Error al pasar al siguiente ejercicio de la rutina:', errorAvance);
        }
        return { record };
      }

      const rutinaTerminada = rutinaEnCurso;
      setRutinaEnCurso(null);
      cambiarEstadoLiveMode(false);
      setEjercicioActivo(null);
      setDraftSesion(null);
      setFechaRegistro(null);
      const irAFecha = fechaPermitida(fechaConsolidacion, obtenerFechaLocal());
      if (irAFecha) setFechaSeleccionada(fechaConsolidacion);

      // Spec 125 (RF-3): terminar el último ejercicio de la rutina del plan cuenta la sesión (una vez al día).
      // Aparte: si falla, el ejercicio ya está guardado. Saltar el último ejercicio no pasa por aquí: no cuenta.
      if (rutinaTerminada && esRutinaDePlan(rutinaTerminada.id)) {
        try {
          const estado = await marcarSesionHecha(fechaConsolidacion, rutinaTerminada.id);
          setPlanCero(estado);
        } catch (errorPlan) {
          console.error('Error al contar la sesión del plan:', errorPlan);
        }
      }

      // Spec 059: Live Mode ya vibra y suena al guardar. Se marca el guardado para que la meta
      // semanal no repita háptico ni sonido; el récord solo anuncia y muestra su franja.
      guardadoEnRef.current = Date.now();
      // Spec 139: con el resumen de la rutina (solo si se registró hoy), el récord no se anuncia aparte: va en el
      // anuncio del resumen y así no se pisan.
      const conResumen = Boolean(rutinaTerminada) && fechaConsolidacion === obtenerFechaLocal();
      // Spec 059: aparte, para que un fallo aquí no muestre «No se pudo guardar».
      const esRecordFinal = comprobarRecord(
        antes,
        datosEjercicio,
        fechaConsolidacion,
        !conResumen,
        irAFecha ? fechaConsolidacion : fechaSeleccionada
      );
      // Spec 139: resumen «Rutina terminada». Aparte: un fallo no deshace el guardado.
      let entradaResumen = null;
      if (conResumen) {
        try {
          const rcFinal = rutinaConHecho(rutinaTerminada, datosEjercicio, unida ? null : listaActualizada, esRecordFinal);
          entradaResumen = { ...resumenRutina(rcFinal, Date.now()), fecha: fechaConsolidacion };
          // Spec 261 (CA-4): con los ids, la tarjeta recalcula si luego se edita o borra una serie.
          const ids = idsRegistrosRutina(listaActualizada, rutinaTerminada, fechaConsolidacion);
          if (ids.length > 0) entradaResumen = { ...entradaResumen, ids };
          // Spec 182: sin entrenos de días anteriores, es la primera sesión («Primera sesión hecha»).
          if (!listaActualizada.some((e) => e?.fecha < fechaConsolidacion)) entradaResumen = { ...entradaResumen, primera: true };
          // Spec 278 (CA-6): ninguno de estos ejercicios tenía registros de otro día («Primera vez con estos ejercicios»).
          if (!entradaResumen.primera && primeraVezEjercicios(listaActualizada, ids, fechaConsolidacion)) entradaResumen = { ...entradaResumen, primeraRutina: true };
          setResumenRutinaHoy(entradaResumen);
          anunciar(textoResumenRutina(entradaResumen));
        } catch (errorResumen) {
          console.error('Error al preparar el resumen de la rutina:', errorResumen);
        }
      }
      // Spec 108 (D1, I6): en la web, el foco va a la tarjeta nueva cuando el gestor ya lo devolvió a
      // «Empezar ejercicio»; si la lista no la montó, se queda ahí.
      const idNuevo = Array.isArray(listaActualizada) ? listaActualizada[0]?.id : null;
      if (idNuevo) enfocarPorIdDiferido(`entreno-${idNuevo}`);

      if (typeof onEntrenamientosActualizados === 'function') {
        onEntrenamientosActualizados(listaActualizada);
      }
      // Spec 139: el resumen se guarda tras el refresco y sin bloquearlo (guardarResumenRutina nunca lanza).
      if (entradaResumen) {
        const { fecha: fechaResumen, ...resumen } = entradaResumen;
        guardarResumenRutina(fechaResumen, resumen);
      }
      // Spec 154 (CA-3): con récord, Live Mode no añade su háptico de guardado (vibra la franja al asentarse).
      return esRecordFinal ? { record: true } : true;
    } catch (err) {
      console.error('Error al terminar sesión activa:', err);
      mostrarAlerta(
        'Error',
        'No se pudo guardar el entrenamiento en el almacenamiento local.'
      );
      return false;
    }
  };

  const manejarDescartarLiveMode = async () => {
    cambiarEstadoLiveMode(false);
    setEjercicioActivo(null);
    setDraftSesion(null);
    setRutinaEnCurso(null);
    setRegistroEditando(null);
    setFechaRegistro(null);
  };

  // Spec 094: un toque borra; «Deshacer» lo vuelve a guardar en su sitio durante unos segundos.
  const borrarEntrenamiento = async (item) => {
    let borrado = null;
    try {
      const listaActualizada = await eliminarEntrenamiento(item.id, {
        alBorrar: (datos) => {
          borrado = datos;
        },
      });
      if (typeof onEntrenamientosActualizados === 'function') {
        onEntrenamientosActualizados(listaActualizada);
      }
    } catch (error) {
      mostrarAlerta(
        'Error al eliminar',
        error?.message || 'No se pudo eliminar el entrenamiento.',
        [{ text: 'Entendido', style: 'cancel' }]
      );
      return;
    }
    if (!borrado) return;
    const { item: registro, indice } = borrado;
    ofrecerDeshacer({
      texto: esCardio(registro) ? `${String(registro.ejercicio || 'Cardio').trim()} borrado` : 'Ejercicio borrado',
      onDeshacer: async () => {
        const lista = await restaurarEntrenamiento(registro, indice);
        // Solo un fallo de restaurar llega al aviso; el refresco falla aparte.
        try {
          if (typeof onEntrenamientosActualizados === 'function') {
            await onEntrenamientosActualizados(lista);
          }
        } catch (error) {
          console.error('Error al refrescar tras deshacer un borrado de entreno:', error);
        }
      },
    });
  };

  // Spec 125 (RF-3): tarjeta del plan activo, solo hoy.
  const resumenPlanHoy = esHoy ? resumenPlan(planCero, hoyDinamico) : null;
  const fechaPendiente = fechaDeBorrador(borradorPendiente, hoyDinamico);

  const empezarSesionPlan = () => {
    vibrarSeleccionBascula();
    const resumen = resumenPlan(planCero, obtenerFechaLocal());
    if (!resumen?.rutina) return;
    if (resumen.minutos) {
      // «Caminar y movilidad»: primero el cardio con «Caminar» y los minutos de la semana; al cerrarlo, la movilidad.
      movilidadPendienteRef.current = resumen.rutina;
      abrirCardio(null, 'caminar', resumen.minutos);
      return;
    }
    empezarRutina(resumen.rutina);
  };

  const pedirDejarPlan = () => {
    vibrarSeleccionBascula();
    mostrarAlerta('¿Dejar el plan?', 'Tus entrenos guardados no se borran. Puedes empezar otro plan cuando quieras.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Dejar el plan',
        style: 'destructive',
        onPress: async () => {
          try {
            await dejarPlanCero();
            setPlanCero(null);
            anunciar('Plan dejado');
          } catch (error) {
            mostrarAlerta('Error', error?.message || 'No se pudo dejar el plan.', [{ text: 'Entendido', style: 'cancel' }]);
          }
        },
      },
    ]);
  };

  const repetirPlan = async () => {
    vibrarSeleccionBascula();
    if (!planCero) return;
    try {
      const estado = await empezarPlanCero(planCero.planId, obtenerFechaLocal());
      setPlanCero(estado);
      // Spec 134 (E3): con Entreno desmarcado, el plan lo vuelve a marcar y se avisa una vez.
      const entrenoMarcado = await asegurarAreaEntreno();
      if (entrenoMarcado) mostrarConfirmacion(AVISO_AREA_ENTRENO);
      anunciar(`Plan empezado de nuevo${entrenoMarcado ? `. ${AVISO_AREA_ENTRENO}` : ''}`);
    } catch (error) {
      mostrarAlerta('Error', error?.message || 'No se pudo repetir el plan.', [{ text: 'Entendido', style: 'cancel' }]);
    }
  };

  // Spec 287: título y semana dentro de la lista; al bajar aparece la barra compacta.
  const { compacta, onScroll } = useCabeceraEncogible();
  const paleta = C.maqueta;
  const { tinta, tintaSecundaria, areas } = paleta;
  const acento = areas.entrenos.acento;
  // App aplica screenMargin a las pestañas. La maqueta usa su propio margen dentro de la zona segura.
  const margenMaqueta = {
    marginLeft: Math.max(insets.left, M.pantalla.margenHorizontal) - Math.max(insets.left, TOKENS.layout.screenMargin),
    marginRight: Math.max(insets.right, M.pantalla.margenHorizontal) - Math.max(insets.right, TOKENS.layout.screenMargin),
  };
  const metricasDia = [
    { etiqueta: 'Ejercicios', valor: String(fuerzaFecha.length) },
    ...(!sinPesas ? [
      { etiqueta: 'Series', valor: String(resumenDia.series) },
      { etiqueta: 'Kilos movidos', valor: formatearPesoSerie(resumenDia.volumen), unidad: 'kg', lineasEtiqueta: 2 },
    ] : []),
    ...metricaCardio,
  ];
  const accionAjustes =
    typeof onAbrirAjustes === 'function'
      ? { icono: 'settings', etiqueta: 'Abrir configuración', onPress: onAbrirAjustes }
      : undefined;
  const mostrarGuia = cargado && !errorCargaRegistros && esHoy && entrenamientosFecha.length === 0 && !ultimoFuerza;
  const planesParaEmpezar = Array.isArray(entrenamientos) && entrenamientos.length === 0 && !entrenaDesdeAntes(perfilUsuario, hoyDinamico);
  const cabeceraPantalla = (
    <>
      <EncabezadoPantalla
        areaMaqueta="entrenos"
        sinInsetSuperior
        titulo="Entrenos"
        subtitulo={fechaEncabezado(fechaSeleccionada, hoyDinamico)}
        accion={accionAjustes}
      />
      <SelectorSemanal
        areaMaqueta="entrenos"
        fechaSeleccionada={fechaSeleccionada}
        onSeleccionarFecha={setFechaSeleccionada}
        diasConActividad={diasConEntreno}
        navegable
      />
    </>
  );

  return (
    <View style={[styles.contenedor, margenMaqueta]}>
      <FlatList
        testID="lista-entrenos"
        data={entrenamientosFecha}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) =>
          esCardio(item) ? (
            <TarjetaCardio
              item={item}
              pesoKg={perfilCompleto(perfilUsuario) ? perfilUsuario.pesoKgActual ?? perfilUsuario.pesoKgBase : null}
              onEditar={iniciarEdicion}
              onBorrar={borrarEntrenamiento}
            />
          ) : (
          <TarjetaEntrenamientoItem
            item={item}
            esRecord={idsRecord.has(item.id)}
            onBorrar={borrarEntrenamiento}
            onVerProgreso={setProgresoDe}
            onEditar={iniciarEdicion}
          />
          )
        }
        style={estiloScrollFocoWeb(altoPestanas)}
        contentContainerStyle={{ paddingBottom: altoPestanas + TOKENS.spacing.xl }}
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        ListHeaderComponent={
          <View>
            {cabeceraPantalla}
            {!esHoy ? (
              <BannerHistorial
                fecha={fechaSeleccionada}
                onVolverHoy={() => setFechaSeleccionada(hoyDinamico)}
                detalle="Puedes añadir o corregir registros de este día."
                style={styles.bloque}
              />
            ) : null}

            {/* Spec 139: «Rutina terminada» solo hoy y en el día de hoy (se va sola a medianoche).
                Spec 180 (F5): va lo primero, para verse entera al salir de Live Mode sin hacer scroll. */}
            {verResumenRutina ? (
              <TarjetaResumenRutina
                resumen={resumenRutinaHoy}
                onCerrar={cerrarResumenRutina}
                fecha={fechaSeleccionada}
                registrosDelDia={entrenamientosFecha}
                entrenamientos={entrenamientos}
                onIrAConfiguracion={onAbrirConfiguracion}
                style={styles.bloque}
              />
            ) : null}

            {borradorPendiente ? (
              <View style={[styles.bloque, styles.borradorPendiente]}>
                <Text style={styles.textoBorrador}>
                  {fechaPendiente
                    ? `A medias del ${etiquetaFechaConAnioSiOtro(fechaPendiente, hoyDinamico)}`
                    : 'Ejercicio a medias sin fecha'}
                </Text>
                <Boton
                  variante="secundario"
                  icono="play"
                  anchoCompleto
                  texto={`Seguir con ${nombreCanonicoEjercicio(borradorPendiente.ejercicio)}`}
                  onPress={alPulsarSeguirBorrador}
                />
              </View>
            ) : null}

            {resumenPlanHoy ? (
              <View style={styles.bloque}>
                <TarjetaPlanActivo
                  resumen={resumenPlanHoy}
                  onEmpezarSesion={empezarSesionPlan}
                  onComoVa={() => {
                    vibrarSeleccionBascula();
                    setComoVaVisible(true);
                  }}
                  onDejar={pedirDejarPlan}
                  onVerPlantillas={abrirRutinas}
                  onRepetir={repetirPlan}
                />
              </View>
            ) : null}

            <EntradaSuave clave="entrenos-resumen" indice={0} style={styles.resumen}>
              <View testID="resumen-entrenos" style={[styles.tarjetaResumen, { backgroundColor: paleta.tarjeta }]}>
                {/* La cifra semanal se muestra solo cuando la meta cuenta entrenos. */}
                {esHoy && celebraEntreno && motivacion.cargado && motivacion.semana ? (
                  <View style={styles.bloqueSemana}>
                    <View
                      testID="hero-entrenos"
                      accessible
                      {...(Platform.OS === 'web' ? { role: 'img' } : { accessibilityRole: 'text' })}
                      accessibilityLabel={textoFilaSemana.leido}
                      style={styles.cabeceraResumen}
                    >
                      <Text style={[styles.cifraSemana, { color: acento }]}>
                        {cifraDias(motivacion.semana.diasEntrenados)}
                      </Text>
                      {motivacion.semana.cumplida ? (
                        <Feather name="check" size={M.pestanas.icono} color={acento} />
                      ) : null}
                      <Text style={[styles.metaSemana, { color: tinta }]}>
                        {`de ${motivacion.semana.meta} ${motivacion.semana.meta === 1 ? 'entreno' : 'entrenos'} esta semana`}
                      </Text>
                    </View>
                    {/* Spec 305 (CA-7): con media unidad en la cuenta, se explica de dónde sale. */}
                    {typeof motivacion.semana.diasEntrenados === 'number' && !Number.isInteger(motivacion.semana.diasEntrenados) ? (
                      <Text testID="linea-medio-entreno" style={[styles.textoVentana, { color: tintaSecundaria }]}>
                        Caminar cuenta como medio entreno
                      </Text>
                    ) : null}
                    {lineaVentanaEntrenos ? (
                      <Text testID="linea-ventana-entrenos" style={[styles.textoVentana, { color: tintaSecundaria }]}>
                        {lineaVentanaEntrenos}
                      </Text>
                    ) : null}
                  </View>
                ) : null}
                <View style={[styles.filaMetricas, styles.filaMetricasArriba]}>
                  {metricasDia.map(({ etiqueta, valor, unidad, lineasEtiqueta }) => (
                    <View
                      key={etiqueta}
                      accessible
                      accessibilityLabel={`${etiqueta}: ${valor}${unidad ? ` ${unidad}` : ''}`}
                      style={[
                        styles.metrica,
                        etiqueta === 'Series' && styles.metricaSeries,
                        etiqueta === 'Kilos movidos' && styles.metricaKilos,
                        metricasDia.length > 3 && styles.metricaConCardio,
                        filaApilada && styles.metricaAmplia,
                      ]}
                    >
                      <Text numberOfLines={lineasEtiqueta} style={[styles.etiquetaMetrica, { color: tintaSecundaria }]}>
                        {etiqueta}
                      </Text>
                      <View style={styles.filaValorMetrica}>
                        <Text style={[styles.valorMetrica, { color: tinta }]}>{valor}</Text>
                        {unidad ? (
                          <Text style={[styles.etiquetaMetrica, { color: tintaSecundaria }]}>{unidad}</Text>
                        ) : null}
                      </View>
                    </View>
                  ))}
                </View>
                {/* Spec 064: cada franja solo en los días a los que se refiere (el estado se conserva). */}
                {recordReciente && recordReciente.fecha === fechaSeleccionada ? (
                  <FranjaMetaCumplida
                    key={recordReciente.marca}
                    texto={
                      recordReciente.ejercicios?.length > 1
                        ? textoNuevosRecords(recordReciente.ejercicios)
                        : textoNuevoRecord(recordReciente.ejercicio, recordReciente.peso)
                    }
                    ejercicio={recordReciente.ejercicios?.length > 1 ? undefined : recordReciente.ejercicio}
                    peso={recordReciente.ejercicios?.length > 1 ? undefined : recordReciente.peso}
                    pesoAnterior={recordReciente.pesoAnterior}
                    onAsentado={() => vibrarRecord(recordReciente.marca)}
                  />
                ) : null}
                {celebrando && motivacion.semana?.dias?.[0]?.fecha && fechaSeleccionada >= motivacion.semana.dias[0].fecha ? (
                  <FranjaMetaCumplida />
                ) : null}
              </View>
            </EntradaSuave>

            <View style={styles.filaSecundarios}>
              <AccionEntrenos
                apilada={filaApilada}
                icono="list"
                texto="Rutinas"
                etiqueta="Rutinas: abrir la lista"
                onPress={abrirRutinas}
              />
              <AccionEntrenos
                apilada={filaApilada}
                icono="clock"
                texto="Cardio"
                // Spec 172 (CA-5): el nombre accesible empieza por el texto visible («Cardio»).
                etiqueta={
                  esHoy
                    ? 'Cardio: registrar'
                    : `Cardio: registrar el ${etiquetaFechaConAnioSiOtro(fechaSeleccionada, hoyDinamico)}`
                }
                onPress={() => {
                  vibrarSeleccionBascula();
                  abrirCardio(null);
                }}
              />
              <AccionEntrenos
                apilada={filaApilada}
                icono="search"
                texto="Catálogo"
                etiqueta="Buscar en catálogo de ejercicios"
                onPress={() => {
                  vibrarSeleccionBascula();
                  abrirCatalogoConModo(true);
                }}
              />
            </View>

            <View style={[styles.encabezadoLista, mostrarGuia && styles.encabezadoListaConGuia]}>
              <Text accessibilityRole="header" aria-level={2} style={[styles.tituloLista, mostrarGuia && styles.tituloListaConGuia, { color: tinta }]}>
                {`${esHoy ? 'Hoy' : etiquetaFechaConAnioSiOtro(fechaSeleccionada, hoyDinamico)}${
                  entrenamientosFecha.length === 0 ? '' : ` · ${textoEntrenoDia(entrenamientosFecha)}`
                }`}
              </Text>
              {puedeCompartir && fuerzaFecha.length > 0 ? (
                <Tocable
                  accessibilityRole="button"
                  accessibilityLabel="Compartir entreno del día como imagen"
                  onPress={() => setCompartiendo(true)}
                  style={styles.enlace}
                >
                  <Text style={[styles.textoAccion, { color: acento }]}>Compartir</Text>
                </Tocable>
              ) : null}
            </View>

            {!mostrarGuia ? (
              <AccionEntrenos
                primaria
                icono="plus"
                texto={esHoy ? 'Empezar ejercicio' : 'Añadir ejercicio'}
                etiqueta={
                  esHoy
                    ? 'Empezar ejercicio'
                    : `Añadir ejercicio al ${etiquetaFechaConAnioSiOtro(fechaSeleccionada, hoyDinamico)}`
                }
                onPress={() => abrirCatalogoConModo(false)}
              />
            ) : null}
          </View>
        }
        ListFooterComponent={
          // Spec 115 (RF-4): «Analizar mi sesión» del día seleccionado si tiene fuerza (o su análisis guardado).
          // Spec 139 (CA-10): mientras se ve «Rutina terminada», va dentro de ella y no se repite aquí.
          cargado && !verResumenRutina ? (
            <TarjetaAnalisisSesion
              fecha={fechaSeleccionada}
              registrosDelDia={entrenamientosFecha}
              entrenamientos={entrenamientos}
              onIrAConfiguracion={onAbrirConfiguracion}
              puedeCompartir={puedeCompartir}
            />
          ) : null
        }
        ListEmptyComponent={
          !cargado ? null : errorCargaRegistros ? (
            <AvisoError mensaje="No se pudieron cargar tus entrenos." />
          ) : esHoy && ultimoFuerza ? (
            // Spec 318 (CA-1): quien ya entrenaba fuerza ve su último entreno con un solo botón.
            <EstadoVacio
              icono="activity"
              frase={`Tu último entreno fue el ${etiquetaFechaConAnioSiOtro(ultimoFuerza.fecha, hoyDinamico, { conDiaSemana: true })}: ${textoEjerciciosRutina(ejerciciosUltimo.length)}.`}
              boton={{ icono: 'rotate-ccw', texto: 'Repetir ese entreno', onPress: repetirUltimo }}
            />
          ) : mostrarGuia ? (
            <GuiaEstadoVacio
              area="entrenos"
              icono="activity"
              titulo="Aún no hay ejercicios hoy."
              descripcion="Registra tus series para comparar lo que levantaste en cada sesión."
              accion={{ icono: 'plus', texto: 'Empezar ejercicio', onPress: () => abrirCatalogoConModo(false) }}
              enlace={planesParaEmpezar
                ? { icono: 'home', texto: 'Ver planes en casa', onPress: abrirRutinas }
                : { icono: 'list', texto: 'Elegir una rutina', onPress: abrirRutinas }}
            />
          ) : (
            <EstadoVacio
              icono="activity"
              frase="Sin entrenos este día. Pulsa «Añadir ejercicio» para registrar uno."
            />
          )
        }
      />
      <BarraCompacta titulo="Entrenos" visible={compacta} accion={accionAjustes} />

      <CatalogoEjerciciosModal
        visible={catalogoModalVisible}
        onCerrar={() => {
          setCatalogoModalVisible(false);
          setAbrirConBusqueda(false);
        }}
        onSeleccionarEjercicio={manejarSeleccionarEjercicio}
        ejerciciosPersonalizados={ejerciciosPersonalizados}
        onEjercicioPersonalizadoCreado={setEjerciciosPersonalizados}
        entrenamientos={entrenamientos}
        enfocarBusqueda={abrirConBusqueda}
        onRegistrarCardio={(actividad) => {
          aperturasFormularioRef.current += 1;
          setCatalogoModalVisible(false);
          setAbrirConBusqueda(false);
          if (timerCardioRef.current) clearTimeout(timerCardioRef.current);
          timerCardioRef.current = setTimeout(() => {
            timerCardioRef.current = null;
            abrirCardio(null, actividad);
          }, RETARDO_TRAS_ALERTA_MS);
        }}
      />

      {rutinasVisible ? (
        <ModalRutinas
          key={`rutinas-${aperturaRutinas}`}
          visible
          fecha={fechaSeleccionada}
          registrosDelDia={fuerzaFecha}
          entrenamientos={entrenamientos}
          ejerciciosPersonalizados={ejerciciosPersonalizados}
          onEjercicioPersonalizadoCreado={setEjerciciosPersonalizados}
          onEmpezar={empezarRutina}
          onCerrar={() => setRutinasVisible(false)}
          onPlanCambiado={recargarPlan}
        />
      ) : null}

      <LiveModeModal
        visible={liveModeVisible}
        ejercicioActivo={ejercicioActivo}
        draftInicial={draftSesion}
        registroEditando={registroEditando}
        fechaRegistro={registroEditando ? null : fechaRegistro}
        ultimaSesion={ultimaSesion}
        estancado={estancado}
        pesoMaximoPrevio={pesoMaximoPrevio}
        onTerminarEjercicio={manejarTerminarLiveMode}
        onDescartarEjercicio={manejarDescartarLiveMode}
        rutinaEnCurso={registroEditando ? null : rutinaEnCurso}
        onSaltarEjercicio={manejarSaltarEjercicio}
        sugerencia={registroEditando ? null : sugerencia}
        objetivoProgresion={registroEditando ? undefined : objetivoProgresion}
      />

      {progresoDe ? (
        <ModalProgresoEjercicio
          key={`progreso-${progresoDe}`}
          visible
          nombreEjercicio={progresoDe}
          entrenamientos={entrenamientos}
          puedeCompartir={puedeCompartir}
          perfil={perfilUsuario}
          onCerrar={() => {
            setProgresoDe(null);
            recargarPendientes();
          }}
          onSugerenciaCambiada={recargarPendientes}
          onIrAConfiguracion={
            onAbrirConfiguracion
              ? () => {
                  setProgresoDe(null);
                  onAbrirConfiguracion();
                }
              : undefined
          }
        />
      ) : null}

      {cardioAbierto ? (
        <ModalCardio
          key={`cardio-${aperturaCardio}`}
          visible
          fecha={fechaSeleccionada}
          registroEditando={cardioEditando}
          actividadInicial={actividadCardioInicial}
          minutosIniciales={minutosCardioIniciales}
          onGuardado={manejarCardioGuardado}
          onCerrar={cerrarCardio}
        />
      ) : null}

      {comoVaVisible && resumenPlanHoy ? (
        <HojaComoVaPlan visible resumen={resumenPlanHoy} onCerrar={() => setComoVaVisible(false)} />
      ) : null}

      {compartiendo && fuerzaFecha.length > 0 ? (
        <ModalCompartirEntreno
          visible
          fecha={fechaSeleccionada}
          resumen={resumenParaCompartir({
            registros: fuerzaFecha,
            idsRecord,
          })}
          onCerrar={() => setCompartiendo(false)}
        />
      ) : null}
    </View>
  );
}

// Spec 040: estilos v2 (diseno.md §5 Entrenos).
const C = TOKENS.colors;
const T = TOKENS.typography;
const M = TOKENS.maqueta;

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
  },
  bloque: { marginBottom: TOKENS.layout.cardGap },
  borradorPendiente: { gap: TOKENS.spacing.sm },
  textoBorrador: { ...T.callout, color: C.textSecondary },
  resumen: { marginTop: M.tarjeta.separacion },
  tarjetaResumen: { borderRadius: M.tarjeta.radio, padding: M.tarjeta.relleno },
  bloqueSemana: { marginBottom: M.barras.margenBloqueMacros },
  cabeceraResumen: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: TOKENS.spacing.sm,
  },
  cifraSemana: {
    ...T.metricXL,
    fontSize: M.tipografia.cifra,
    lineHeight: M.tipografia.cifra * 1.05,
    letterSpacing: 0,
  },
  metaSemana: { ...T.body, fontWeight: '700', flexShrink: 1 },
  filaMetricas: { flexDirection: 'row', flexWrap: 'wrap', gap: M.barras.separacionMacros },
  filaMetricasArriba: { alignItems: 'flex-start' },
  metrica: { flexBasis: 0, flexGrow: 1, minWidth: 0 },
  metricaSeries: { flexGrow: 0.8 },
  metricaKilos: { flexGrow: 1.3 },
  metricaConCardio: { minWidth: TOKENS.touchTarget.minSize + TOKENS.spacing.lg },
  metricaAmplia: { flexBasis: '40%' },
  etiquetaMetrica: { ...T.caption, fontSize: TOKENS.fontSize.sm, letterSpacing: 0 },
  filaValorMetrica: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    columnGap: TOKENS.spacing.xs,
    marginTop: M.barras.margenCifraMacro,
  },
  valorMetrica: {
    ...T.metricM,
    fontSize: M.tipografia.cifraMacro,
    lineHeight: M.tipografia.cifraMacro * 1.05,
    letterSpacing: 0,
    flexShrink: 1,
  },
  filaSecundarios: { flexDirection: 'row', flexWrap: 'wrap', gap: M.botones.separacionAcciones, marginTop: M.botones.margenAcciones },
  atajo: { flexBasis: 0, flexGrow: 1, minWidth: M.botones.altoSecundario * 2 },
  atajoApilado: { flexBasis: '100%' },
  accionMaqueta: {
    minWidth: TOKENS.touchTarget.minSize,
    minHeight: M.botones.altoSecundario,
    borderRadius: M.botones.radio,
    paddingHorizontal: TOKENS.spacing.sm,
    paddingVertical: TOKENS.spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: M.botones.separacionIcono,
  },
  accionPrimaria: { minHeight: M.botones.altoPrimario },
  accionPulsada: { opacity: OPACIDAD_PRESIONADO },
  textoAccion: { ...T.callout, fontWeight: '600', flexShrink: 1, textAlign: 'center' },
  textoBotonMaqueta: { fontSize: M.entrenos.textoBoton },
  // Spec 116: debajo de la cifra de la semana.
  textoVentana: { ...T.caption, marginTop: TOKENS.spacing.xs },
  encabezadoLista: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: TOKENS.spacing.sm,
    marginTop: M.entrenos.margenHoy,
    marginBottom: M.tarjeta.separacion,
  },
  encabezadoListaConGuia: { marginBottom: 0 },
  tituloLista: { ...T.body, fontWeight: '700', flexShrink: 1 },
  tituloListaConGuia: { lineHeight: T.label.lineHeight },
  enlace: { minHeight: TOKENS.touchTarget.minSize, minWidth: TOKENS.touchTarget.minSize, justifyContent: 'center' },
  tarjetaEntrenamiento: {
    paddingVertical: TOKENS.spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.borderDefault,
  },
  cabeceraTarjeta: { flexDirection: 'row', alignItems: 'flex-start', flexWrap: 'wrap' },
  miniaturaTarjeta: { marginRight: TOKENS.spacing.ms },
  infoTituloEjercicio: { flex: 1 },
  filaNombre: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: TOKENS.spacing.sm },
  nombreEjercicioTarjeta: { ...T.headline, color: C.textPrimary, flexShrink: 1 },
  subtituloTarjeta: { ...T.caption, color: C.textMuted, marginTop: 2 },
  resumenTarjeta: { ...T.callout, color: C.textSecondary, marginTop: TOKENS.spacing.xs, fontVariant: ['tabular-nums'] },
  badgeRecordTarjeta: { flexDirection: 'row', alignItems: 'center' },
  iconoRecordTarjeta: { marginRight: TOKENS.spacing.xs },
  textoBadgeRecordTarjeta: { ...T.caption, fontWeight: '700', color: C.accent },
  filaAccionesTarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: TOKENS.spacing.md,
  },
  botonAccionTarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TOKENS.touchTarget.minSize,
  },
  textoAccionTarjeta: { ...T.callout, color: C.textSecondary },
  iconoAccionTarjeta: { marginRight: TOKENS.spacing.xs },
  iconoAlternarDesglose: { marginLeft: TOKENS.spacing.xs },
  listaSeries: { gap: TOKENS.spacing.xs, paddingBottom: TOKENS.spacing.xs },
  lineaSerie: { flexDirection: 'row', alignItems: 'baseline', gap: TOKENS.spacing.sm },
  numeroSerieChip: { ...T.caption, color: C.textMuted, fontWeight: '700' },
  textoSerieChip: { ...T.callout, color: C.textPrimary, fontVariant: ['tabular-nums'], flexShrink: 1 },
});
