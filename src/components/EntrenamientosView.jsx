import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Platform,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { Text } from './base/Texto';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import SelectorSemanal from './SelectorSemanal';
import CatalogoEjerciciosModal from './CatalogoEjerciciosModal';
import LiveModeModal from './LiveModeModal';
import MiniaturaEjercicio from './MiniaturaEjercicio';
import ModalProgresoEjercicio from './entrenamientos/ModalProgresoEjercicio';
import ModalCompartirEntreno from './entrenamientos/ModalCompartirEntreno';
import { resumenParaCompartir } from '../utils/tarjetaCompartir';
import * as Sharing from 'expo-sharing';
import FranjaMetaCumplida, { textoNuevoRecord } from './entrenamientos/FranjaMetaCumplida';
import { useMotivacionEntrenos } from '../utils/useMotivacionEntrenos';
import { useCelebracionMetaSemanal } from '../utils/useCelebracionMetaSemanal';
import { mostrarAlerta } from '../utils/alertUtils';
import { anunciar } from '../utils/accesibilidad';
import {
  actualizarEntrenamiento,
  cargarCatalogoPersonalizado,
  cargarSesionActivaDraft,
  eliminarEntrenamiento,
  eliminarSesionActivaDraft,
  guardarEntrenamiento,
  obtenerFechaLocal,
} from '../services/storage';
import {
  vibrarConfirmacionBorrado,
  vibrarInicioPresionBorrado,
  vibrarSeleccionBascula,
} from '../services/haptics';
import { TOKENS } from '../theme/tokens';
import { reproducirSonido } from '../services/sonidos';
import {
  formatearKg,
  historialEjercicio,
  indexarHistoriales,
  registroEsRecord,
  seriesDeRegistro,
  ultimaSesionEjercicio,
} from '../utils/progresoEjercicio';
import { etiquetaFecha, fechaEncabezado } from '../utils/etiquetasFecha';
import { detectarEstancamiento } from '../utils/objetivoSerie';
import { esFechaValida } from '../utils/dateUtilsLocal';
import {
  BannerHistorial,
  Boton,
  EncabezadoPantalla,
  EncabezadoSeccion,
  EntradaSuave,
  EstadoVacio,
  FilaMetricas,
  Tarjeta,
} from './base';

// Spec 059: tras un guardado desde Live Mode (que ya vibra y suena), la meta semanal que se cumpla en este margen no vuelve a vibrar ni a sonar.
const VENTANA_GUARDADO_MS = 3000;

// Spec 051: la tira semanal muestra hoy y los 6 días anteriores (fechas locales, comparación de texto).
const fechaEnTira = (fecha, hoy) => {
  if (!esFechaValida(fecha) || !esFechaValida(hoy)) return false;
  const [a, m, d] = hoy.split('-').map(Number);
  const desde = obtenerFechaLocal(new Date(a, m - 1, d - 6));
  return fecha >= desde && fecha <= hoy;
};

const textoEjercicios = (n) => (n === 1 ? '1 ejercicio' : `${n} ejercicios`);

const DURACION_PULSACION_BORRADO_MS = 1000;

/**
 * Cápsula de Progreso Líquido para borrado sostenido de 1000ms en UI Thread (Spec 006).
 */
function CapsulaBorradoSeguro({ onBorrar, onAvisoCorto }) {
  const progreso = useSharedValue(0);
  const timerRef = useRef(null);
  const presionadoLargoRef = useRef(false);

  const handlePressIn = () => {
    presionadoLargoRef.current = false;
    vibrarInicioPresionBorrado();
    progreso.value = withTiming(1, { duration: DURACION_PULSACION_BORRADO_MS });
    timerRef.current = setTimeout(() => {
      presionadoLargoRef.current = true;
      vibrarConfirmacionBorrado();
      reproducirSonido('borrado');
      onBorrar();
      progreso.value = withTiming(0, { duration: 150 });
    }, DURACION_PULSACION_BORRADO_MS);
  };

  const handlePressOut = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    if (!presionadoLargoRef.current) {
      progreso.value = withTiming(0, { duration: 180 });
      if (typeof onAvisoCorto === 'function') {
        onAvisoCorto();
      }
    }
  };

  const estiloFill = useAnimatedStyle(() => ({
    width: `${progreso.value * 100}%`,
  }));

  return (
    <TouchableOpacity
      accessibilityRole="button" accessibilityLabel="Borrar ejercicio" accessibilityHint="Mantén pulsado un segundo para borrar, o usa la acción Borrar del lector de pantalla"
      accessibilityActions={[{ name: 'borrar', label: 'Borrar' }]}
      onAccessibilityAction={(evento) => {
        if (evento.nativeEvent.actionName === 'borrar') onBorrar();
      }}
      activeOpacity={0.9}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.capsulaBorradoContenedor}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    >
      <Animated.View style={[styles.capsulaBorradoFill, estiloFill]} />
      <View style={styles.capsulaBorradoContenido}>
        <Feather name="trash-2" size={12} color={TOKENS.colors.danger} />
        <Text style={styles.capsulaBorradoTexto} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
          1s
        </Text>
      </View>
    </TouchableOpacity>
  );
}

/** «3 series · máx 80 kg · 1300 kg»: el volumen solo si existe. */
export const resumenRegistro = (item) => {
  const series = Number(item?.series) || 0;
  const partes = [series === 1 ? '1 serie' : `${series} series`];
  const max = Number(item?.pesoMaximo ?? item?.peso);
  if (Number.isFinite(max) && max > 0) partes.push(`máx ${formatearKg(max)} kg`);
  // Mismo cálculo que el resumen del día: los registros antiguos sin volumenTotal también cuentan.
  const volumen = seriesDeRegistro(item).reduce((v, s) => v + s.peso * s.repeticiones, 0);
  if (volumen > 0) partes.push(`${formatearKg(volumen)} kg`);
  return partes.join(' · ');
};

/**
 * Tarjeta de un ejercicio registrado (Spec 040, diseno.md §5 Entrenos).
 */
function TarjetaEntrenamientoItem({
  item,
  mostrandoAviso,
  esRecord = false,
  onBorrar,
  onAvisoCorto,
  onVerProgreso,
  onEditar,
}) {
  const [expandido, setExpandido] = useState(false);
  const tieneSeriesDetalle =
    Array.isArray(item.seriesDetalle) && item.seriesDetalle.length > 0;
  const subtitulo = [item.grupoMuscular, item.implemento].filter(Boolean).join(' · ');

  const alternarExpandido = () => {
    vibrarSeleccionBascula();
    setExpandido((prev) => !prev);
  };

  return (
    <View style={styles.tarjetaEntrenamiento}>
      <View style={styles.cabeceraTarjeta}>
        {/* Sin item.id: en esta lista es el id del registro, no el del catálogo */}
        <View style={styles.miniaturaTarjeta}>
          <MiniaturaEjercicio
            nombre={item.ejercicio}
            grupoMuscular={item.grupoMuscular}
            implemento={item.implemento}
            tamano={40}
          />
        </View>
        <View style={styles.infoTituloEjercicio}>
          <View style={styles.filaNombre}>
            <Text style={styles.nombreEjercicioTarjeta}>{item.ejercicio}</Text>
            {esRecord ? (
              <View style={styles.badgeRecordTarjeta} accessible accessibilityLabel="Nuevo récord personal">
                <Feather name="award" size={11} color={TOKENS.colors.badgeText} style={{ marginRight: 4 }} />
                <Text style={styles.textoBadgeRecordTarjeta} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
                  Récord
                </Text>
              </View>
            ) : null}
          </View>
          {subtitulo ? <Text style={styles.subtituloTarjeta}>{subtitulo}</Text> : null}
          <Text style={styles.resumenTarjeta}>{resumenRegistro(item)}</Text>
        </View>
      </View>

      <View style={styles.filaAccionesTarjeta}>
        {String(item.ejercicio ?? '').trim() && typeof onVerProgreso === 'function' ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Ver progreso de ${item.ejercicio}`}
            style={styles.botonAccionTarjeta}
            activeOpacity={0.7}
            onPress={() => onVerProgreso(item.ejercicio)}
          >
            <Feather name="trending-up" size={14} color={TOKENS.colors.textPrimary} style={styles.iconoAccionTarjeta} />
            <Text style={styles.textoAccionTarjeta} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
              Ver progreso
            </Text>
          </TouchableOpacity>
        ) : null}
        {typeof onEditar === 'function' ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Editar ${item.ejercicio}`}
            style={styles.botonAccionTarjeta}
            activeOpacity={0.7}
            onPress={() => onEditar(item)}
          >
            <Feather name="edit-2" size={14} color={TOKENS.colors.textPrimary} style={styles.iconoAccionTarjeta} />
            <Text style={styles.textoAccionTarjeta} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
              Editar
            </Text>
          </TouchableOpacity>
        ) : null}
        <View style={styles.espaciadorAcciones} />
        {/* Spec 051: los días pasados de la tira también se corrigen. */}
        <CapsulaBorradoSeguro onBorrar={() => onBorrar(item)} onAvisoCorto={() => onAvisoCorto(item.id)} />
      </View>

      {tieneSeriesDetalle ? (
        <View style={styles.seccionDesglose}>
          <TouchableOpacity
            accessibilityRole="button" accessibilityLabel={expandido ? 'Ocultar series' : 'Ver series'} aria-expanded={expandido}
            style={styles.botonAlternarDesglose}
            activeOpacity={0.7}
            onPress={alternarExpandido}
          >
            <Text style={styles.textoAlternarDesglose}>
              {expandido ? 'Ocultar series' : `Ver ${item.seriesDetalle.length} series`}
            </Text>
            <Feather name={expandido ? 'chevron-up' : 'chevron-down'} size={16} color={TOKENS.colors.textSecondary} />
          </TouchableOpacity>

          {expandido ? (
            <View style={styles.filaChipsSeries}>
              {item.seriesDetalle.map((serieItem, sIdx) => (
                <View key={String(sIdx)} style={styles.chipSerieDetalle}>
                  <Text style={styles.numeroSerieChip}>{`S${serieItem.serie}`}</Text>
                  <Text style={styles.textoSerieChip}>{`${formatearKg(serieItem.peso)} kg × ${serieItem.repeticiones}`}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      {mostrandoAviso ? (
        <View style={styles.bannerAvisoBorrado}>
          <Feather name="alert-circle" size={12} color={TOKENS.colors.danger} style={styles.iconoAccionTarjeta} />
          <Text style={styles.textoAvisoBorrado}>Mantén presionado 1 segundo para eliminar este ejercicio</Text>
        </View>
      ) : null}
    </View>
  );
}

export default function EntrenamientosView({
  entrenamientos = [],
  diasConActividad = [],
  onEntrenamientosActualizados,
  onLiveModeChange,
  recargaDescansos,
  // Spec 054: mientras App.js no termina de leer el almacenamiento no se pinta el estado vacío.
  cargado = true,
}) {
  const [fechaSeleccionada, setFechaSeleccionada] = useState(obtenerFechaLocal());
  const [catalogoModalVisible, setCatalogoModalVisible] = useState(false);
  const [abrirConBusqueda, setAbrirConBusqueda] = useState(false);
  const [liveModeVisible, setLiveModeVisible] = useState(false);
  const [ejercicioActivo, setEjercicioActivo] = useState(null);
  const [draftSesion, setDraftSesion] = useState(null);
  const [ejerciciosPersonalizados, setEjerciciosPersonalizados] = useState([]);
  const [avisoBorradoId, setAvisoBorradoId] = useState(null);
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
  // Spec 051: día con el que Live Mode guarda el ejercicio nuevo (puede ser un día pasado de la tira).
  const [fechaRegistro, setFechaRegistro] = useState(null);
  const timerAvisoRef = useRef(null);
  // Spec 059: récord del último ejercicio guardado ({ ejercicio, marca }) y hora del último guardado nuevo (RF-3).
  const [recordReciente, setRecordReciente] = useState(null);
  const guardadoEnRef = useRef(0);
  const silenciarMeta = useCallback(() => Date.now() - guardadoEnRef.current < VENTANA_GUARDADO_MS, []);

  const hoyDinamico = obtenerFechaLocal();
  const esHoy = fechaSeleccionada === hoyDinamico;
  // Spec 034: la misma racha y meta que en Inicio (la meta se sincroniza por suscripción).
  const motivacion = useMotivacionEntrenos({
    entrenamientos,
    fechaHoy: hoyDinamico,
    recarga: recargaDescansos ?? diasConActividad,
  });
  // Spec 053: microcelebración al cumplir la meta semanal con un registro (también de un día pasado).
  // Spec 059, RF-3: si el mismo guardado fue récord, la meta no vuelve a vibrar ni a sonar.
  const { celebrando } = useCelebracionMetaSemanal({
    semana: motivacion.semana,
    cargado,
    silenciarSi: silenciarMeta,
  });

  const abrirCatalogoConModo = (enfocar) => {
    setAbrirConBusqueda(enfocar);
    setCatalogoModalVisible(true);
  };

  const cambiarEstadoLiveMode = useCallback(
    (activo) => {
      setLiveModeVisible(activo);
      if (typeof onLiveModeChange === 'function') {
        onLiveModeChange(activo);
      }
    },
    [onLiveModeChange]
  );

  useEffect(() => {
    let montado = true;

    const inicializar = async () => {
      try {
        const [catalogoPers, draftGuardado] = await Promise.all([
          cargarCatalogoPersonalizado(),
          cargarSesionActivaDraft(),
        ]);

        if (!montado) return;

        setEjerciciosPersonalizados(catalogoPers);

        if (draftGuardado && draftGuardado.ejercicio) {
          // Spec 051: el borrador conserva su día; la vista solo se coloca en él si está en la tira.
          const hoy = obtenerFechaLocal();
          const fechaDraft = draftGuardado.fecha || hoy;
          setFechaRegistro(fechaDraft);
          if (fechaEnTira(fechaDraft, hoy)) setFechaSeleccionada(fechaDraft);
          setDraftSesion(draftGuardado);
          setEjercicioActivo({
            id: draftGuardado.idEjercicio || `draft-${Date.now()}`,
            nombre: draftGuardado.ejercicio,
            grupoMuscular: draftGuardado.grupoMuscular || 'Pecho',
            implemento: draftGuardado.implemento || 'Barra',
          });
          cambiarEstadoLiveMode(true);
        }
      } catch (err) {
        console.error('Error al inicializar EntrenamientosView:', err);
      }
    };

    inicializar();

    return () => {
      montado = false;
      if (timerAvisoRef.current) {
        clearTimeout(timerAvisoRef.current);
      }
    };
  }, [cambiarEstadoLiveMode]);

  const entrenamientosFecha = useMemo(() => {
    return entrenamientos.filter((item) => item.fecha === fechaSeleccionada);
  }, [entrenamientos, fechaSeleccionada]);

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

  const resumenDia = useMemo(
    () =>
      entrenamientosFecha.reduce(
        (acc, item) => ({
          series: acc.series + (Number(item.series) || 0),
          // Derivado de las series (peso × reps) para que los registros antiguos sin volumenTotal cuenten.
          volumen: acc.volumen + seriesDeRegistro(item).reduce((v, s) => v + s.peso * s.repeticiones, 0),
        }),
        { series: 0, volumen: 0 }
      ),
    [entrenamientosFecha]
  );

  // Spec 036/040: series de la última vez para «Repetir» y los valores en gris de Live Mode.
  const nombreActivo = ejercicioActivo?.nombre;
  // Spec 055, RF-4: al registrar un día pasado, solo cuentan las sesiones anteriores a ese día.
  // Sesiones que ve Live Mode: en un día pasado, solo las anteriores a ese día (Specs 040 y 059).
  const fuenteLiveMode = useMemo(() => {
    if (registroEditando || !nombreActivo) return null;
    const esPasado = esFechaValida(fechaRegistro) && fechaRegistro !== hoyDinamico;
    return esPasado
      ? (Array.isArray(entrenamientos) ? entrenamientos : []).filter(
          (r) => esFechaValida(r?.fecha) && r.fecha < fechaRegistro
        )
      : entrenamientos;
  }, [entrenamientos, nombreActivo, registroEditando, fechaRegistro, hoyDinamico]);
  const ultimaSesion = useMemo(
    () => (fuenteLiveMode ? ultimaSesionEjercicio(fuenteLiveMode, nombreActivo) : null),
    [fuenteLiveMode, nombreActivo]
  );
  // Spec 083: estancamiento del ejercicio activo con la misma fuente.
  const estancado = useMemo(
    () => (fuenteLiveMode ? detectarEstancamiento(historialEjercicio(fuenteLiveMode, nombreActivo)) : null),
    [fuenteLiveMode, nombreActivo]
  );

  const manejarSeleccionarEjercicio = (ejercicio) => {
    setCatalogoModalVisible(false);
    setDraftSesion(null);
    setFechaRegistro(fechaSeleccionada);
    setEjercicioActivo(ejercicio);
    cambiarEstadoLiveMode(true);
  };

  const iniciarEdicion = (registro) => {
    vibrarSeleccionBascula();
    setRegistroEditando(registro);
    setDraftSesion(null);
    setEjercicioActivo({
      id: null,
      nombre: registro.ejercicio,
      grupoMuscular: registro.grupoMuscular,
      implemento: registro.implemento,
    });
    cambiarEstadoLiveMode(true);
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

      const listaActualizada = await guardarEntrenamiento({
        ejercicio: datosEjercicio.ejercicio,
        grupoMuscular: datosEjercicio.grupoMuscular,
        implemento: datosEjercicio.implemento,
        seriesDetalle: datosEjercicio.seriesDetalle,
        fecha: fechaConsolidacion,
      });

      await eliminarSesionActivaDraft();

      cambiarEstadoLiveMode(false);
      setEjercicioActivo(null);
      setDraftSesion(null);
      setFechaRegistro(null);
      if (fechaEnTira(fechaConsolidacion, obtenerFechaLocal())) setFechaSeleccionada(fechaConsolidacion);

      // Spec 059: Live Mode ya vibra y suena al guardar. Se marca el guardado para que la meta
      // semanal no repita háptico ni sonido; el récord solo anuncia y muestra su franja.
      guardadoEnRef.current = Date.now();
      // Spec 059: aparte, para que un fallo aquí no muestre «No se pudo guardar».
      try {
        const esRecord = registroEsRecord(antes, {
          ejercicio: datosEjercicio.ejercicio,
          seriesDetalle: datosEjercicio.seriesDetalle,
          fecha: fechaConsolidacion,
        });
        if (esRecord) {
          anunciar(`Nuevo récord en ${datosEjercicio.ejercicio}`);
          setRecordReciente({
            ejercicio: datosEjercicio.ejercicio,
            marca: guardadoEnRef.current,
            fecha: fechaConsolidacion,
          });
        } else {
          setRecordReciente(null);
        }
      } catch (errorRecord) {
        console.error('Error al comprobar el récord:', errorRecord);
      }

      if (typeof onEntrenamientosActualizados === 'function') {
        onEntrenamientosActualizados(listaActualizada);
      }
      return true;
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
    setRegistroEditando(null);
    setFechaRegistro(null);
  };

  const mostrarAvisoToqueCorto = (idEntrenamiento) => {
    setAvisoBorradoId(idEntrenamiento);
    if (timerAvisoRef.current) {
      clearTimeout(timerAvisoRef.current);
    }
    timerAvisoRef.current = setTimeout(() => {
      setAvisoBorradoId(null);
    }, 2500);
  };

  const ejecutarBorradoEntrenamiento = async (idEntrenamiento) => {
    try {
      const listaActualizada = await eliminarEntrenamiento(idEntrenamiento);
      setAvisoBorradoId(null);
      if (typeof onEntrenamientosActualizados === 'function') {
        onEntrenamientosActualizados(listaActualizada);
      }
    } catch (error) {
      mostrarAlerta(
        'Error al eliminar',
        error?.message || 'No se pudo eliminar el entrenamiento.',
        [{ text: 'Entendido', style: 'cancel' }]
      );
    }
  };

  const solicitarConfirmacionBorrado = (item) => {
    setAvisoBorradoId(null);
    mostrarAlerta(
      'Eliminar entrenamiento',
      `¿Estás seguro de eliminar "${item.ejercicio}"?\n\nEsta acción borrará el registro definitivamente del historial.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => ejecutarBorradoEntrenamiento(item.id),
        },
      ]
    );
  };

  return (
    <View style={styles.contenedor}>
      <EncabezadoPantalla
        sinInsetSuperior
        titulo="Entrenos"
        subtitulo={fechaEncabezado(fechaSeleccionada)}
        accion={{
          icono: 'search',
          etiqueta: 'Buscar en catálogo de ejercicios',
          onPress: () => {
            vibrarSeleccionBascula();
            abrirCatalogoConModo(true);
          },
        }}
      />
      <SelectorSemanal
        fechaSeleccionada={fechaSeleccionada}
        onSeleccionarFecha={setFechaSeleccionada}
        diasConActividad={diasConActividad}
      />

      <FlatList
        data={entrenamientosFecha}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <TarjetaEntrenamientoItem
            item={item}
            mostrandoAviso={avisoBorradoId === item.id}
            esRecord={idsRecord.has(item.id)}
            onBorrar={solicitarConfirmacionBorrado}
            onAvisoCorto={mostrarAvisoToqueCorto}
            onVerProgreso={setProgresoDe}
            onEditar={iniciarEdicion}
          />
        )}
        contentContainerStyle={styles.listaContenido}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            {!esHoy ? (
              <BannerHistorial
                fecha={fechaSeleccionada}
                onVolverHoy={() => setFechaSeleccionada(hoyDinamico)}
                detalle="Puedes añadir o corregir registros de este día."
                style={styles.bloque}
              />
            ) : null}

            <EntradaSuave clave="entrenos-resumen" indice={0} style={styles.bloque}>
              <Tarjeta>
                <FilaMetricas
                  items={[
                    { etiqueta: 'Ejercicios', valor: String(entrenamientosFecha.length) },
                    { etiqueta: 'Series', valor: String(resumenDia.series) },
                    { etiqueta: 'Volumen', valor: formatearKg(resumenDia.volumen), unidad: 'kg' },
                  ]}
                />
                {esHoy && motivacion.cargado && motivacion.semana ? (
                  <View
                    style={styles.filaMotivacion}
                    accessible
                    accessibilityLabel={`Esta semana ${motivacion.semana.diasEntrenados} de ${
                      motivacion.semana.meta === 1 ? '1 día' : `${motivacion.semana.meta} días`
                    }. Racha de ${
                      motivacion.racha.actual === 1 ? '1 día' : `${motivacion.racha.actual} días`
                    }`}
                  >
                    <Feather name="zap" size={14} color={TOKENS.colors.textSecondary} style={{ marginRight: 6 }} />
                    <Text style={styles.textoMotivacion}>
                      {`Semana ${motivacion.semana.diasEntrenados}/${motivacion.semana.meta} · Racha ${
                        motivacion.racha.actual === 1 ? '1 día' : `${motivacion.racha.actual} días`
                      }`}
                    </Text>
                  </View>
                ) : null}
                {/* Spec 064: cada franja solo en los días a los que se refiere (el estado se conserva). */}
                {recordReciente && recordReciente.fecha === fechaSeleccionada ? (
                  <FranjaMetaCumplida key={recordReciente.marca} texto={textoNuevoRecord(recordReciente.ejercicio)} />
                ) : null}
                {celebrando && motivacion.semana?.dias?.[0]?.fecha && fechaSeleccionada >= motivacion.semana.dias[0].fecha ? (
                  <FranjaMetaCumplida />
                ) : null}
              </Tarjeta>
            </EntradaSuave>

            <Boton
              variante="primario"
              tamano="grande"
              anchoCompleto
              icono="plus"
              texto={esHoy ? 'Empezar ejercicio' : 'Añadir ejercicio'}
              etiqueta={
                esHoy
                  ? 'Iniciar nuevo ejercicio'
                  : `Añadir ejercicio al ${etiquetaFecha(fechaSeleccionada, { conAnio: false })}`
              }
              onPress={() => abrirCatalogoConModo(false)}
              style={styles.bloque}
            />

            <EncabezadoSeccion
              etiqueta={`${esHoy ? 'Hoy' : etiquetaFecha(fechaSeleccionada, { conAnio: false })} · ${textoEjercicios(entrenamientosFecha.length)}`}
              style={styles.encabezadoLista}
              accion={
                puedeCompartir && entrenamientosFecha.length > 0
                  ? {
                      texto: 'Compartir',
                      etiqueta: 'Compartir entreno del día como imagen',
                      onPress: () => setCompartiendo(true),
                    }
                  : null
              }
            />
          </View>
        }
        ListEmptyComponent={
          !cargado ? null : esHoy ? (
            <EstadoVacio
              icono="activity"
              frase="Aún no hay ejercicios hoy. Pulsa «Empezar ejercicio» para registrar el primero."
            />
          ) : (
            <EstadoVacio
              icono="activity"
              frase="Sin entrenos este día. Pulsa «Añadir ejercicio» para registrar uno."
            />
          )
        }
      />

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
      />

      <LiveModeModal
        visible={liveModeVisible}
        ejercicioActivo={ejercicioActivo}
        draftInicial={draftSesion}
        registroEditando={registroEditando}
        fechaRegistro={registroEditando ? null : fechaRegistro}
        ultimaSesion={ultimaSesion}
        estancado={estancado}
        onTerminarEjercicio={manejarTerminarLiveMode}
        onDescartarEjercicio={manejarDescartarLiveMode}
      />

      {progresoDe ? (
        <ModalProgresoEjercicio
          key={`progreso-${progresoDe}`}
          visible
          nombreEjercicio={progresoDe}
          entrenamientos={entrenamientos}
          onCerrar={() => setProgresoDe(null)}
        />
      ) : null}

      {compartiendo && entrenamientosFecha.length > 0 ? (
        <ModalCompartirEntreno
          visible
          fecha={fechaSeleccionada}
          resumen={resumenParaCompartir({
            registros: entrenamientosFecha,
            idsRecord,
            // La racha de hoy no es la de un día pasado.
            racha: esHoy && motivacion.cargado ? motivacion.racha?.actual : null,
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

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: C.canvas,
  },
  bloque: { marginBottom: TOKENS.layout.cardGap },
  filaMotivacion: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: TOKENS.spacing.ms,
    paddingTop: TOKENS.spacing.ms,
    borderTopWidth: TOKENS.borders.width,
    borderTopColor: C.borderSubtle,
  },
  textoMotivacion: { ...T.callout, color: C.textSecondary, flexShrink: 1 },
  encabezadoLista: { marginTop: TOKENS.spacing.sm },
  listaContenido: {
    paddingBottom: TOKENS.layout.bottomBarClearance + TOKENS.spacing.xl, // Spec 038: hueco para la barra de pestañas anclada
  },
  tarjetaEntrenamiento: {
    backgroundColor: C.surface,
    borderRadius: TOKENS.radii.lg,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderDefault,
    padding: TOKENS.layout.cardPadding,
    marginBottom: TOKENS.layout.cardGap,
  },
  cabeceraTarjeta: { flexDirection: 'row', alignItems: 'flex-start' },
  miniaturaTarjeta: { marginRight: TOKENS.spacing.ms },
  infoTituloEjercicio: { flex: 1 },
  filaNombre: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: TOKENS.spacing.sm },
  nombreEjercicioTarjeta: { ...T.headline, color: C.textPrimary, flexShrink: 1 },
  subtituloTarjeta: { ...T.caption, color: C.textMuted, marginTop: 2 },
  resumenTarjeta: { ...T.callout, color: C.textSecondary, marginTop: TOKENS.spacing.xs, fontVariant: ['tabular-nums'] },
  badgeRecordTarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.badgeBg,
    borderRadius: TOKENS.radii.sm,
    paddingHorizontal: TOKENS.spacing.sm,
    paddingVertical: 2,
  },
  textoBadgeRecordTarjeta: { ...T.caption, fontWeight: '700', color: C.badgeText },
  filaAccionesTarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: TOKENS.spacing.sm,
    marginTop: TOKENS.spacing.ms,
  },
  botonAccionTarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TOKENS.touchTarget.minSize,
    paddingHorizontal: TOKENS.spacing.ms,
    borderRadius: TOKENS.radii.md,
    backgroundColor: C.surfaceElevated,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderStrong,
  },
  textoAccionTarjeta: { ...T.callout, fontWeight: '600', color: C.textPrimary },
  iconoAccionTarjeta: { marginRight: TOKENS.spacing.sm },
  espaciadorAcciones: { flexGrow: 1 },
  capsulaBorradoContenedor: {
    minHeight: TOKENS.touchTarget.minSize,
    minWidth: 64,
    borderRadius: TOKENS.radii.md,
    backgroundColor: C.dangerBg,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  capsulaBorradoFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: C.danger,
    opacity: 0.35,
  },
  capsulaBorradoContenido: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: TOKENS.spacing.ms,
  },
  // Spec 054: «1s» en textPrimary; en danger sobre dangerBg no llegaba a AA.
  capsulaBorradoTexto: { ...T.caption, fontWeight: '700', color: C.textPrimary },
  seccionDesglose: {
    marginTop: TOKENS.spacing.ms,
    borderTopWidth: TOKENS.borders.width,
    borderTopColor: C.borderSubtle,
  },
  botonAlternarDesglose: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: TOKENS.touchTarget.minSize,
  },
  textoAlternarDesglose: { ...T.callout, color: C.textSecondary },
  filaChipsSeries: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, paddingBottom: TOKENS.spacing.xs },
  chipSerieDetalle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.sm,
    backgroundColor: C.surfaceElevated,
    borderRadius: TOKENS.radii.sm,
    paddingHorizontal: TOKENS.spacing.sm,
    paddingVertical: TOKENS.spacing.sm,
  },
  numeroSerieChip: { ...T.caption, color: C.textMuted, fontWeight: '700' },
  textoSerieChip: { ...T.callout, color: C.textPrimary, fontVariant: ['tabular-nums'] },
  bannerAvisoBorrado: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: TOKENS.spacing.sm,
    padding: TOKENS.spacing.sm,
    borderRadius: TOKENS.radii.sm,
    backgroundColor: C.dangerBg,
  },
  textoAvisoBorrado: { ...T.caption, color: C.danger, flexShrink: 1 },
});
