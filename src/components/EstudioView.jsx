import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Text } from './base/Texto';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import {
  ALTO_BARRA_ACCION_FIJA,
  altoBarraPestanas,
  estiloScrollFocoWeb,
  paddingBarraAccion,
  useVentanaBaja,
} from '../utils/barraPestanas';
import { TOKENS } from '../theme/tokens';
import {
  BannerHistorial,
  BarraCompacta,
  BarraProgreso,
  Boton,
  CifraHeroe,
  EncabezadoPantalla,
  EncabezadoSeccion,
  Esqueleto,
  EstadoVacio,
  AvisoError,
  Pulsable,
  Seccion,
  Tocable,
} from './base';
import { etiquetaFechaConAnioSiOtro, fechaCortaDiaMes, fechaEncabezado } from '../utils/etiquetasFecha';
import { anunciar } from '../utils/accesibilidad';
import { mostrarAlerta } from '../utils/alertUtils';
import { mostrarConfirmacion } from '../utils/confirmacionGuardado';
import { OLVIDO_MS, TEXTO_AVISO_OLVIDO, ultimaMateriaUsada } from '../utils/cronometroEstudio';
import BarraCronometroEstudio from './estudio/BarraCronometroEstudio';
import GuiaEstadoVacio from './base/GuiaEstadoVacio';
import { vibrarSeleccionBascula } from '../services/haptics';
import { useSafeInsets } from '../utils/useSafeInsets';
import { useCabeceraEncogible } from '../utils/cabeceraEncogible';
import { useEscalaEfectiva } from '../utils/escalaTexto';
import { useEstudio } from '../utils/useEstudio';
import SelectorSemanal from './SelectorSemanal';
import TarjetaSesionEstudio from './TarjetaSesionEstudio';
import SesionEstudioModal from './SesionEstudioModal';
import DetalleSesionEstudioModal from './DetalleSesionEstudioModal';
import GestionMateriasModal from './GestionMateriasModal';
import ResumenEstudioCard from './ResumenEstudioCard';
import { hayApuntesHoy } from '../utils/resumenEstudio';
import TarjetaPlanRepaso from './estudio/TarjetaPlanRepaso';
import EstadisticasEstudioCard from './EstadisticasEstudioCard';
import HojaMetaEstudio from './estudio/HojaMetaEstudio';
import HojaMateriaCronometro from './estudio/HojaMateriaCronometro';
import { materiasActivas } from '../utils/validacionEstudio';
import { META_ESTUDIO_POR_DEFECTO, minutosDelDia } from '../utils/metaEstudio';

// En una barra estrecha, «Crono» cabe con letra normal y los dos textos completos caben apilados con letra grande.
const ANCHO_MIN_BARRA_EN_FILA = 340;
const B = TOKENS.maqueta.botones;

function BotonAccionEstudio({ primario = false, icono, texto, etiqueta, onPress, style }) {
  const { maqueta } = TOKENS.colors;
  const tinta = primario ? maqueta.tintaSobreAcento : maqueta.tinta;
  return (
    <Pulsable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      onPress={onPress}
      contenedorStyle={style}
      style={({ pressed }) => [
        styles.botonAccion,
        primario && styles.accionPrimaria,
        {
          backgroundColor: primario ? maqueta.areas.estudio.acento : maqueta.botonSecundario,
          borderColor: pressed ? tinta : 'transparent',
        },
      ]}
    >
      <Feather name={icono} size={TOKENS.fontSize.base} color={tinta} />
      <Text style={[styles.textoAccion, primario && styles.textoAccionPrimaria, { color: tinta }]}>{texto}</Text>
    </Pulsable>
  );
}

// Spec 157 (CA-1): mismo resorte que `Pulsable`, sin rebote (antes damping 15 / stiffness 250, ~540 ms).
const CONFIG_RESORTE = {
  damping: 20,
  stiffness: 300,
  overshootClamping: true,
};

/**
 * Pastilla animada con resorte para la barra horizontal de filtros por materia.
 */
const PastillaFiltro = React.memo(function PastillaFiltro({
  etiqueta,
  esActiva,
  onPress,
}) {
  const scale = useSharedValue(1);

  const handlePressIn = () => {
    scale.value = withSpring(0.94, CONFIG_RESORTE);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1.0, CONFIG_RESORTE);
  };

  const estiloAnimado = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    vibrarSeleccionBascula();
    onPress();
  };

  return (
    <Animated.View style={estiloAnimado}>
      <Tocable
        accessibilityLabel={`Filtrar por ${etiqueta}`}
        style={styles.pastillaFiltro}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
        accessibilityRole="tab"
        aria-selected={esActiva}
        hitSlop={{ top: 4, bottom: 4, left: 0, right: 0 }}
      >
        <Text
          style={[
            styles.textoPastillaFiltro,
            esActiva && styles.textoPastillaFiltroActiva,
          ]}
          numberOfLines={1}
        >
          {etiqueta}
        </Text>
        {/* Spec 291 (CA-2): la pestaña elegida lleva una raya salvia de 2 px debajo. */}
        {esActiva ? <View style={styles.indicadorPestana} /> : null}
      </Tocable>
    </Animated.View>
  );
});

export default function EstudioView({
  sesionesExternas = [],
  materiasExternas = [],
  datosCargados = false,
  errorCargaRegistros = false,
  onSesionesActualizadas,
  onMateriasActualizadas,
  // Spec 078: el «+» de Inicio llega con «Nueva sesión» ya abierta (solo cuenta al montar).
  abrirAlEntrar = false,
  // Spec 114 (B1): la instancia única de `useCronometroEstudio` vive en App (la comparte la franja de Inicio).
  crono,
  // Spec 114 (RF-1): meta diaria de estudio; la guarda App (`onCambiarMetaEstudio`) e Inicio se actualiza al momento.
  metaEstudioMin = META_ESTUDIO_POR_DEFECTO,
  onCambiarMetaEstudio,
  // Spec 115: «Ir a Configuración» desde el botón de IA sin clave.
  onAbrirConfiguracion,
  // Spec 168: el engranaje de la esquina abre Ajustes.
  onAbrirAjustes,
}) {
  const insets = useSafeInsets();
  // Spec 269 (CA-9): ventana baja en la web (horizontal): barras compactas y cabecera dentro de la lista.
  const baja = useVentanaBaja();

  const {
    fechaHoy,
    fechaSeleccionada,
    setFechaSeleccionada,
    materiaFiltro,
    setMateriaFiltro,
    diasConSesiones,
    sesionesDelDia,
    sesionesDeMateria,
    conteoPorMateria,
    obtenerMateriaPorId,
    crearSesion,
    actualizarSesion,
    borrarSesion,
    crearNuevaMateria,
    editarMateria,
    borrarMateria,
    cambiarArchivadaMateria,
    entradaResumen,
    analizando,
    progreso,
    manejarAnalizar,
  } = useEstudio({
    sesionesExternas,
    materiasExternas,
    onSesionesActualizadas,
    onMateriasActualizadas,
    onAbrirConfiguracion,
  });

  // Modales
  const [modalSesionVisible, setModalSesionVisible] = useState(() => Boolean(abrirAlEntrar));
  const [sesionEditando, setSesionEditando] = useState(null);
  const [modalDetalleVisible, setModalDetalleVisible] = useState(false);
  const [sesionSeleccionadaDetalle, setSesionSeleccionadaDetalle] = useState(null);
  const [modalGestionMateriasVisible, setModalGestionMateriasVisible] = useState(false);
  const [hojaMetaVisible, setHojaMetaVisible] = useState(false);
  // Spec 114 (B3): los filtros no muestran las archivadas.
  const materiasFiltro = useMemo(() => materiasActivas(materiasExternas), [materiasExternas]);
  // Spec 100: «Terminar» abre «Nueva sesión» con los minutos medidos y la fecha de inicio.
  const [desdeCronometro, setDesdeCronometro] = useState(null);
  // Spec 108 (I8): solo el arranque que hace el usuario manda el foco a «Pausar» (la barra lo limpia).
  const [enfocarPausa, setEnfocarPausa] = useState(false);
  const iniciarCrono = crono.iniciar;
  // Spec 269 (CA-1, CA-2): con materias activas se elige la materia antes de arrancar; sin ellas, arranca directo.
  const [hojaMateriaVisible, setHojaMateriaVisible] = useState(false);
  const iniciarCronometro = useCallback(() => {
    if (materiasFiltro.length > 0) {
      setHojaMateriaVisible(true);
      return;
    }
    setEnfocarPausa(true);
    iniciarCrono();
  }, [iniciarCrono, materiasFiltro.length]);
  // En la web se arranca cuando la hoja termina de cerrarse: si no, el foco que el modal devuelve al cerrarse
  // pisa el que la barra manda a «Pausar» (Spec 108, riesgo del plan de la 269).
  const materiaPendienteRef = useRef(null);
  const onEmpezarCronometro = useCallback(
    (id) => {
      setHojaMateriaVisible(false);
      if (Platform.OS === 'web') {
        materiaPendienteRef.current = id;
        return;
      }
      setEnfocarPausa(true);
      iniciarCrono(id);
    },
    [iniciarCrono]
  );
  const onHojaMateriaCerrada = useCallback(() => {
    const id = materiaPendienteRef.current;
    materiaPendienteRef.current = null;
    if (!id) return;
    setEnfocarPausa(true);
    iniciarCrono(id);
  }, [iniciarCrono]);
  const limpiarEnfocarPausa = useCallback(() => setEnfocarPausa(false), []);
  // Funciones estables del hook: los manejadores no cambian cuando cambia el estado del cronómetro.
  const {
    terminar: terminarCrono,
    descartar: descartarCrono,
    limpiar: limpiarCrono,
    transcurridoAhora: transcurridoCrono,
  } = crono;
  // Candado de «Terminar»: un doble toque no repite háptico ni escritura; se suelta al cerrar el formulario.
  const terminandoRef = useRef(false);

  // El hueco de la lista y el scroll-padding usan el alto medido de la barra (ALTO_BARRA_ACCION_FIJA hasta medirla).
  const escalaTexto = useEscalaEfectiva();
  const [medidaBarra, setMedidaBarra] = useState({ ancho: 0, alto: 0 });
  const medidaBarraRef = useRef({ ancho: 0, alto: 0 });
  const medirBarra = useCallback((e) => {
    const ancho = Math.round(e?.nativeEvent?.layout?.width ?? 0);
    const alto = Math.round(e?.nativeEvent?.layout?.height ?? 0);
    const previa = medidaBarraRef.current;
    if (alto > 0 && (ancho !== previa.ancho || alto !== previa.alto)) {
      medidaBarraRef.current = { ancho, alto };
      setMedidaBarra({ ancho, alto });
    }
  }, []);
  const barraEstrecha = medidaBarra.ancho > 0 && medidaBarra.ancho < ANCHO_MIN_BARRA_EN_FILA;
  const apilarBarra = barraEstrecha && escalaTexto > 1;
  const cronoAbreviado = !apilarBarra && (barraEstrecha || escalaTexto > 1);
  const altoBarraFija = medidaBarra.alto > 0 ? medidaBarra.alto : ALTO_BARRA_ACCION_FIJA;

  const esHoy = fechaSeleccionada === fechaHoy;
  const materiaFiltroObj = useMemo(
    () => (materiaFiltro ? obtenerMateriaPorId(materiaFiltro) : null),
    [materiaFiltro, obtenerMateriaPorId]
  );

  const sesionesAMostrar = materiaFiltro ? sesionesDeMateria : sesionesDelDia;
  const mostrarGuia = datosCargados && !errorCargaRegistros && esHoy && !materiaFiltro
    && !crono.estado && sesionesAMostrar.length === 0;
  const mostrarBarra = !mostrarGuia || crono.cargado;
  // Spec 291 (CA-1): la cifra del día son los minutos estudiados en el día elegido.
  const minutosDia = useMemo(() => minutosDelDia(sesionesDelDia, fechaSeleccionada), [sesionesDelDia, fechaSeleccionada]);
  const metaCumplida = metaEstudioMin > 0 && minutosDia >= metaEstudioMin;
  const fechaCortaDia = fechaCortaDiaMes(fechaSeleccionada);


  // Manejadores
  const handleAbrirNuevaSesion = useCallback(() => {
    vibrarSeleccionBascula();
    setSesionEditando(null);
    setModalSesionVisible(true);
  }, []);

  const handleSeleccionarSesion = useCallback((sesion) => {
    setSesionSeleccionadaDetalle(sesion);
    setModalDetalleVisible(true);
  }, []);

  const handleIniciarEditarDesdeDetalle = useCallback((sesion) => {
    setModalDetalleVisible(false);
    setSesionEditando(sesion);
    setModalSesionVisible(true);
  }, []);

  const handleGuardarSesion = useCallback(
    async (datos) => {
      if (sesionEditando) {
        await actualizarSesion(sesionEditando.id, sesionEditando.fecha, datos);
        return;
      }
      await crearSesion(datos);
      // Spec 100: guardada en un día distinto del que se ve (p. ej. cruzó la medianoche): se avisa.
      if (datos?.fecha && datos.fecha !== fechaSeleccionada) {
        const texto = `Guardada el ${etiquetaFechaConAnioSiOtro(datos.fecha, fechaHoy, { conDiaSemana: false })}`;
        anunciar(texto);
        mostrarConfirmacion(texto);
      }
      if (desdeCronometro) {
        // La sesión ya está guardada: un fallo al borrar el cronómetro no debe hacer creer lo contrario.
        try {
          await limpiarCrono();
        } catch (err) {
          mostrarAlerta(
            'No se pudo borrar el cronómetro',
            err?.marcaGuardada
              ? 'La sesión se guardó. El cronómetro se ocultó y se borrará la próxima vez que abras Estudio.'
              : 'La sesión se guardó. Si el cronómetro vuelve a aparecer, descártalo para no registrarla dos veces.'
          );
        }
      }
    },
    [sesionEditando, actualizarSesion, crearSesion, desdeCronometro, limpiarCrono, fechaSeleccionada, fechaHoy]
  );

  const handleTerminarCronometro = useCallback(async () => {
    if (terminandoRef.current) return;
    terminandoRef.current = true;
    let r = null;
    try {
      r = await terminarCrono();
    } finally {
      if (!r) terminandoRef.current = false;
    }
    if (!r) return;
    setDesdeCronometro(r);
    setSesionEditando(null);
    setModalSesionVisible(true);
  }, [terminarCrono]);

  const handleDescartarCronometro = useCallback(() => {
    vibrarSeleccionBascula();
    // Spec 307 (CA-6c): aquí no se redondea hacia arriba (a los 2:34, «2 min»); el formulario redondea como siempre.
    const minutosMedidos = Math.floor((Number(transcurridoCrono()) || 0) / 60000);
    mostrarAlerta('¿Descartar el cronómetro?', `Se perderán ${minutosMedidos} min medidos.`, [
      { text: 'Seguir', style: 'cancel' },
      { text: 'Descartar', style: 'destructive', onPress: () => descartarCrono() },
    ]);
  }, [transcurridoCrono, descartarCrono]);

  const claveTransicion = materiaFiltro
    ? `materia-${materiaFiltro}`
    : `dia-${fechaSeleccionada}`;

  // Spec 287: la cabecera va dentro de la lista; al cambiar de día o de materia la lista vuelve arriba.
  const { compacta, onScroll, reiniciar } = useCabeceraEncogible();
  const listaRef = useRef(null);
  useEffect(() => {
    listaRef.current?.scrollToOffset({ offset: 0, animated: false });
    reiniciar();
  }, [claveTransicion, reiniciar]);
  // Spec 308 (CA-2): si el resultado de IA queda bajo la barra fija al llegar, la lista se desplaza hasta él.
  const resumenRef = useRef(null);
  const offsetListaRef = useRef(0);
  const analizandoPrevioRef = useRef(analizando);
  const altoOcultoAbajo = altoBarraPestanas(insets.bottom, baja) + altoBarraFija;
  useEffect(() => {
    const termino = analizandoPrevioRef.current && !analizando;
    analizandoPrevioRef.current = analizando;
    if (!termino || !entradaResumen) return undefined;
    const id = setTimeout(() => {
      const lista = listaRef.current?.getNativeScrollRef?.();
      const tarjeta = resumenRef.current;
      if (!lista?.measureInWindow || !tarjeta?.measureInWindow) return;
      lista.measureInWindow((_x, yLista, _ancho, altoLista) => {
        tarjeta.measureInWindow((_x2, yTarjeta, _ancho2, altoTarjeta) => {
          const exceso = yTarjeta + altoTarjeta + TOKENS.spacing.md - (yLista + altoLista - altoOcultoAbajo);
          // Sin pasar el borde de arriba de la tarjeta por encima de la lista.
          const desplazar = Math.min(exceso, yTarjeta - yLista);
          if (desplazar > 0) {
            listaRef.current?.scrollToOffset({ offset: offsetListaRef.current + desplazar, animated: true });
          }
        });
      });
    }, 0);
    return () => clearTimeout(id);
  }, [analizando, entradaResumen, altoOcultoAbajo]);
  const alDesplazarLista = useCallback(
    (evento) => {
      offsetListaRef.current = evento.nativeEvent.contentOffset.y;
      onScroll(evento);
    },
    [onScroll]
  );
  const accionAjustes =
    typeof onAbrirAjustes === 'function'
      ? { icono: 'settings', etiqueta: 'Abrir configuración', onPress: onAbrirAjustes }
      : undefined;

  // Spec 291: arriba, título y semana; las pestañas de materia van debajo de la cifra del día.
  const cabeceraArriba = (
    <>
        {/* 1. Cabecera (Spec 043) */}
        <EncabezadoPantalla
          sinInsetSuperior
          areaMaqueta="estudio"
          titulo="Estudio"
          subtitulo={materiaFiltroObj ? `Materia: ${materiaFiltroObj.nombre}` : fechaEncabezado(fechaSeleccionada, fechaHoy)}
          accion={accionAjustes}
        />

        {/* 2. Selector Semanal (Visible en modo por día) */}
        {!materiaFiltro ? (
          <SelectorSemanal
            areaMaqueta="estudio"
            fechaSeleccionada={fechaSeleccionada}
            onSeleccionarFecha={setFechaSeleccionada}
            diasConActividad={diasConSesiones}
            navegable
          />
        ) : null}
    </>
  );

  const pestanasMaterias = (
    <>
        {/* 3. Filtros Horizontales por Materia. Spec 109: sus pestañas van en un tablist (flechas). */}
        <View
          style={styles.contenedorFiltros}
          accessibilityRole="tablist"
          aria-orientation="horizontal"
          accessibilityLabel="Filtrar por materia"
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.scrollFiltrosContent}
          >
            <PastillaFiltro
              etiqueta="Todas"
              esActiva={!materiaFiltro}
              onPress={() => setMateriaFiltro(null)}
            />

            {materiasFiltro.map((mat) => (
              <PastillaFiltro
                key={mat.id}
                etiqueta={mat.nombre}
                esActiva={materiaFiltro === mat.id}
                onPress={() => setMateriaFiltro(mat.id)}
              />
            ))}

            {/* Spec 168 (CA-2): la gestión de materias deja la esquina y cierra la fila de materias. */}
            <Tocable
              accessibilityRole="button"
              accessibilityLabel="Abrir gestión de materias"
              hitSlop={{ top: 4, bottom: 4, left: 0, right: 0 }}
              style={styles.pastillaFiltro}
              onPress={() => {
                vibrarSeleccionBascula();
                setModalGestionMateriasVisible(true);
              }}
            >
              <Text style={styles.textoPastillaFiltro} numberOfLines={1}>
                Materias
              </Text>
              <Feather name="chevron-right" size={14} color={TOKENS.colors.textSecondary} />
            </Tocable>
          </ScrollView>
        </View>
    </>
  );

  return (
    <View style={styles.contenedor}>
      {/* 1-3. Cabecera, semana y filtros. Spec 287: mientras carga van sobre el esqueleto; luego, dentro de la lista. */}
      {!datosCargados ? (
        <>
          {cabeceraArriba}
          {pestanasMaterias}
        </>
      ) : null}

      {/* 4. Cuerpo de Sesiones con FadeIn */}
      {!datosCargados ? (
        // Spec 162 (CA-1): esqueleto con la forma de las tarjetas de sesión; el lector oye «Cargando sesiones».
        <View style={styles.estadoCargando}>
          <Esqueleto forma="lista" testID="esqueleto-estudio" />
          <Text accessibilityLiveRegion="polite" aria-live="polite" style={styles.soloLector}>
            Cargando sesiones
          </Text>
        </View>
      ) : (
        // Spec 287: sin key para no remontar la cabecera.
        <Animated.View
          entering={FadeIn.duration(180)}
          style={styles.areaListaAnimada}
        >
          <FlatList
            ref={listaRef}
            testID="lista-estudio"
            data={sesionesAMostrar}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => {
              const mat = obtenerMateriaPorId(item.materiaId);
              return (
                <TarjetaSesionEstudio
                  sesion={item}
                  nombreMateria={mat.nombre}
                  categoriaMateria={mat.categoria}
                  mostrarFecha={Boolean(materiaFiltro)}
                  fechaFormateada={fechaEncabezado(item.fecha, fechaHoy)}
                  onPress={handleSeleccionarSesion}
                />
              );
            }}
            // Spec 180 (R2, F4): el aviso de día pasado y la meta se desplazan con la lista,
            // para dejar sitio a las sesiones en pantallas pequeñas o con letra grande.
            ListHeaderComponent={
              <>
                {cabeceraArriba}
                {mostrarGuia ? (
                  <GuiaEstadoVacio
                    area="estudio"
                    icono="book-open"
                    titulo="Aún no hay sesiones hoy."
                    descripcion="Registra qué estudiaste y cuánto tiempo le dedicaste."
                    accion={{
                      icono: 'plus', texto: 'Nueva sesión', etiqueta: 'Nueva sesión de estudio',
                      onPress: handleAbrirNuevaSesion, haptico: false,
                    }}
                  />
                ) : null}
                {/* Spec 114 (RF-1) y Spec 291 (CA-1): minutos del día con su meta propia. */}
                {!materiaFiltro ? (
                  <View style={styles.bloqueMeta} testID="fila-meta-estudio">
                    <CifraHeroe
                      testID="hero-estudio"
                      valor={String(minutosDia)}
                      unidad={esHoy ? 'min hoy' : `min el ${fechaCortaDia}`}
                      cumplida={metaCumplida}
                    />
                    <View style={styles.filaMeta}>
                      <Text style={styles.textoMeta}>{`de ${metaEstudioMin} min`}</Text>
                      <Boton
                        variante="fantasma"
                        tamano="pequeno"
                        texto="Cambiar"
                        etiqueta="Cambiar meta diaria de estudio"
                        onPress={() => {
                          vibrarSeleccionBascula();
                          setHojaMetaVisible(true);
                        }}
                      />
                    </View>
                    <BarraProgreso
                      valor={minutosDia}
                      meta={metaEstudioMin}
                      cumplida={metaCumplida}
                      etiquetaAccesible="Meta diaria de estudio"
                    />
                  </View>
                ) : null}
                {pestanasMaterias}
                {!materiaFiltro && !esHoy ? (
                  <BannerHistorial
                    fecha={fechaSeleccionada}
                    onVolverHoy={() => setFechaSeleccionada(fechaHoy)}
                    detalle="Puedes añadir o corregir sesiones de este día."
                    style={styles.banner}
                  />
                ) : null}
                {/* Spec 291 (CA-5) y Spec 317 (CA-1): resumen del día y plan de repaso como filas bajo «Con IA», antes de las sesiones. */}
                {!materiaFiltro ? (
                  <Seccion titulo="Con IA">
                    {/* Spec 043 y Spec 317 (CA-2): solo con resumen guardado o, hoy, con apuntes que analizar. */}
                    {entradaResumen || (esHoy && hayApuntesHoy(sesionesDelDia)) ? (
                    <View ref={resumenRef} collapsable={false}>
                    <ResumenEstudioCard
                      esHoy={esHoy}
                      hayDatos={datosCargados}
                      sesionesHoy={sesionesDelDia}
                      entradaResumen={entradaResumen}
                      analizando={analizando}
                      progreso={progreso}
                      onAnalizar={manejarAnalizar}
                      onAbrirConfiguracion={onAbrirConfiguracion}
                    />
                    </View>
                    ) : null}
                    {/* Spec 117 (I5): plan de repaso de 14 días. */}
                    <TarjetaPlanRepaso
                      fechaHoy={fechaHoy}
                      sesiones={sesionesExternas}
                      materias={materiasExternas}
                      onIrAConfiguracion={onAbrirConfiguracion}
                    />
                  </Seccion>
                ) : null}
                <EncabezadoSeccion
                  etiqueta={materiaFiltro ? 'Sesiones' : esHoy ? 'Sesiones de hoy' : `Sesiones del ${fechaCortaDia}`}
                />
                {errorCargaRegistros ? (
                  <AvisoError mensaje="No se pudieron cargar tus sesiones de estudio." />
                ) : null}
              </>
            }
            ListEmptyComponent={errorCargaRegistros || mostrarGuia ? null : (
              <EstadoVacio
                icono="book-open"
                frase={
                  materiaFiltro
                    ? 'Aún no hay sesiones de esta materia. Pulsa «Nueva sesión» para registrar una.'
                    : esHoy ? 'Aún no hay sesiones hoy.' : 'Sin sesiones este día. Pulsa «Nueva sesión» para registrar una.'
                }
              />
            )}
            ListFooterComponent={
              !materiaFiltro ? (
                <>
                  {/* Spec 033: estadísticas con todo el historial. */}
                  <EstadisticasEstudioCard
                    sesiones={sesionesExternas}
                    obtenerMateriaPorId={obtenerMateriaPorId}
                    fechaHoy={fechaHoy}
                    fechaReferencia={fechaSeleccionada}
                  />
                </>
              ) : null
            }
            contentContainerStyle={[
              // Spec 309 (CA-6): sin el salto de 4 px; la cabecera queda como en Entrenos.
              // Spec 093: hueco = bottom de la barra + su alto + spacing.md, para que nada quede detrás.
              // Spec 105g: el alto es el medido (con letra grande la barra crece).
              // Spec 304 (CA-2): el aire pasa a spacing.xl, como en Nutrición.
              { paddingBottom: altoBarraPestanas(insets.bottom, baja) + (mostrarBarra ? altoBarraFija : 0) + TOKENS.spacing.xl },
            ]}
            // Spec 105c: en la web, el foco por Tab no queda detrás de la barra fija ni de las pestañas.
            style={estiloScrollFocoWeb(altoBarraPestanas(insets.bottom, baja) + (mostrarBarra ? altoBarraFija : 0))}
            showsVerticalScrollIndicator={false}
            onScroll={alDesplazarLista}
            scrollEventThrottle={16}
          />
        </Animated.View>
      )}
      <BarraCompacta titulo="Estudio" visible={compacta} accion={accionAjustes} />

      {mostrarBarra ? <View
        testID="barra-nueva-sesion"
        onLayout={medirBarra}
        style={[
          styles.stickyFooterThumbZone,
          { bottom: altoBarraPestanas(insets.bottom, baja), paddingVertical: paddingBarraAccion(baja) },
        ]}
      >
        {crono.cargado && crono.estado ? (
          <BarraCronometroEstudio
            estado={crono.estado}
            marcaMs={crono.marcaMs}
            reanudarDeshabilitado={crono.enTope}
            notaTope={crono.enTope ? 'Llegaste al máximo de 12 horas' : ''}
            onPausar={crono.pausar}
            onReanudar={crono.reanudar}
            onTerminar={handleTerminarCronometro}
            onDescartar={handleDescartarCronometro}
            enfocarPausa={enfocarPausa}
            onPausaEnfocada={limpiarEnfocarPausa}
          />
        ) : (
          <View testID="fila-barra-estudio" style={[styles.filaBarra, esHoy && crono.cargado && apilarBarra && styles.filaBarraApilada]}>
            {!mostrarGuia ? <BotonAccionEstudio
              primario
              icono="plus"
              texto="Nueva sesión"
              etiqueta={
                esHoy
                  ? 'Nueva sesión de estudio'
                  : `Nueva sesión de estudio el ${etiquetaFechaConAnioSiOtro(fechaSeleccionada, fechaHoy)}`
              }
              onPress={handleAbrirNuevaSesion}
              style={styles.botonNuevaSesion}
            /> : null}
            {esHoy && crono.cargado ? (
              <BotonAccionEstudio
                icono="play"
                texto={cronoAbreviado ? 'Crono' : 'Cronómetro'}
                etiqueta="Cronómetro de estudio: iniciar"
                onPress={iniciarCronometro}
              />
            ) : null}
          </View>
        )}
      </View> : null}

      {/* Modal Crear / Editar Sesión */}
      {modalSesionVisible ? (
        <SesionEstudioModal
          visible={modalSesionVisible}
          esEdicion={Boolean(sesionEditando)}
          sesionInicial={sesionEditando}
          fechaSeleccionada={desdeCronometro?.fecha ?? fechaSeleccionada}
          fechaHoy={fechaHoy}
          materias={materiasExternas}
          minutosIniciales={desdeCronometro?.minutos ?? null}
          // Spec 310 (CA-5): al terminar un cronómetro de más de 3 h, aviso sobre el campo de minutos.
          avisoMinutos={desdeCronometro?.minutos > OLVIDO_MS / 60000 ? TEXTO_AVISO_OLVIDO : null}
          materiaInicial={desdeCronometro?.materiaId ?? null}
          onCerrar={() => {
            setModalSesionVisible(false);
            setSesionEditando(null);
            // Spec 100: cerrar sin guardar deja el cronómetro en pausa con el mismo tiempo.
            setDesdeCronometro(null);
            terminandoRef.current = false;
          }}
          onGuardar={handleGuardarSesion}
          onCrearMateria={crearNuevaMateria}
        />
      ) : null}

      {/* Modal Detalle Sesión */}
      <DetalleSesionEstudioModal
        visible={modalDetalleVisible}
        sesion={sesionSeleccionadaDetalle}
        materia={
          sesionSeleccionadaDetalle
            ? obtenerMateriaPorId(sesionSeleccionadaDetalle.materiaId)
            : null
        }
        onCerrar={() => {
          setModalDetalleVisible(false);
          setSesionSeleccionadaDetalle(null);
        }}
        onEditar={handleIniciarEditarDesdeDetalle}
        onBorrar={borrarSesion}
      />

      {/* Modal Gestión de Materias */}
      <GestionMateriasModal
        visible={modalGestionMateriasVisible}
        materias={materiasExternas}
        conteoPorMateria={conteoPorMateria}
        onCerrar={() => setModalGestionMateriasVisible(false)}
        onCrearMateria={crearNuevaMateria}
        onEditarMateria={editarMateria}
        onBorrarMateria={borrarMateria}
        onArchivarMateria={cambiarArchivadaMateria}
      />

      <HojaMetaEstudio
        visible={hojaMetaVisible}
        metaActual={metaEstudioMin}
        onGuardar={onCambiarMetaEstudio}
        onCerrar={() => setHojaMetaVisible(false)}
      />

      <HojaMateriaCronometro
        visible={hojaMateriaVisible}
        materias={materiasFiltro}
        materiaInicial={hojaMateriaVisible ? ultimaMateriaUsada(sesionesExternas, materiasFiltro) : null}
        onEmpezar={onEmpezarCronometro}
        onCerrar={() => setHojaMateriaVisible(false)}
        onCerrada={onHojaMateriaCerrada}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
  },
  contenedorFiltros: {
    marginBottom: TOKENS.spacing.sm,
    marginTop: TOKENS.spacing.xs,
  },
  // Spec 291 (CA-2): pestañas de texto, sin fondo ni borde.
  scrollFiltrosContent: {
    gap: TOKENS.spacing.md,
  },
  pastillaFiltro: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TOKENS.touchTarget.minSize,
  },
  indicadorPestana: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: TOKENS.borders.widthFocus,
    backgroundColor: TOKENS.colors.accent,
  },
  textoPastillaFiltro: {
    ...TOKENS.typography.callout,
    fontWeight: '600',
    color: TOKENS.colors.textSecondary,
  },
  textoPastillaFiltroActiva: {
    color: TOKENS.colors.textPrimary,
  },
  banner: { marginBottom: TOKENS.spacing.sm },
  bloqueMeta: { marginTop: TOKENS.spacing.sm, marginBottom: TOKENS.spacing.md },
  filaMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: TOKENS.spacing.sm, marginBottom: TOKENS.spacing.sm },
  textoMeta: { ...TOKENS.typography.callout, color: TOKENS.colors.textSecondary, flexShrink: 1 },
  filaBarra: { flexDirection: 'row', alignItems: 'center', gap: B.separacionAcciones },
  filaBarraApilada: { flexDirection: 'column', alignItems: 'stretch' },
  botonNuevaSesion: { flexGrow: 1, flexShrink: 1, minWidth: 0 },
  botonAccion: {
    minHeight: B.altoSecundario,
    borderRadius: B.radio,
    borderWidth: TOKENS.borders.width,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: B.separacionIcono,
    paddingHorizontal: TOKENS.spacing.md,
  },
  accionPrimaria: { minHeight: B.altoPrimario },
  textoAccion: { ...TOKENS.typography.callout, fontWeight: '600', flexShrink: 1, textAlign: 'center' },
  textoAccionPrimaria: { ...TOKENS.typography.headline, fontSize: TOKENS.fontSize.base },
  areaListaAnimada: {
    flex: 1,
  },
  estadoCargando: {
    flex: 1,
    paddingHorizontal: TOKENS.spacing.md,
    paddingTop: TOKENS.spacing.sm,
  },
  // Texto solo para el lector de pantalla: no ocupa sitio ni se ve.
  soloLector: {
    position: 'absolute',
    width: 1,
    height: 1,
    overflow: 'hidden',
    color: 'transparent', // sin opacity 0: VoiceOver no lee vistas con opacidad 0 (revisión Spec 162)
  },
  // Spec 093: barra opaca a todo lo ancho, igual que la de «Registrar» de Inicio.
  stickyFooterThumbZone: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 10,
    paddingVertical: TOKENS.spacing.md,
    backgroundColor: TOKENS.colors.canvas,
    borderTopWidth: TOKENS.borders.width,
    borderTopColor: TOKENS.colors.borderSubtle,
  },
});
