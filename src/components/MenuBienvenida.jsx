import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import DaySummaryModal from './heatmap/DaySummaryModal';
import CalendarioInicio from './inicio/CalendarioInicio';
import { TOKENS } from '../theme/tokens';
import { ICONOS } from '../theme/iconos';
import MetaSemanalConstancia from './inicio/MetaSemanalConstancia';
import { useMotivacionEntrenos } from '../utils/useMotivacionEntrenos';
import { useMetaNutricionActiva, perfilCompleto } from '../utils/useMetaNutricionActiva';
import { useAguaHoy } from '../utils/useAguaHoy';
import { formatearCantidadAgua } from './nutricion/TarjetaAgua';
import { estadoAgua } from '../utils/formatoAgua';
import { MAX_AGUA_ML, cargarSesionActivaDraft } from '../services/storage';
import { fechaEncabezado } from '../utils/etiquetasFecha';
import { BarraCompacta, Boton, EncabezadoPantalla, EntradaSuave, FilaLista, Seccion, Text, Tocable } from './base';
import { useTarjetaDelDia } from '../utils/useTarjetaDelDia';
import AnillosDelDia from './inicio/AnillosDelDia';
import TarjetaConstancia from './inicio/TarjetaConstancia';
import TarjetaSiguienteAccion from './inicio/TarjetaSiguienteAccion';
import BotonRegistrar, { ALTO_BARRA_REGISTRAR } from './inicio/BotonRegistrar';
import HojaRegistro from './inicio/HojaRegistro';
import { useSafeInsets } from '../utils/useSafeInsets';
import { useCabeceraEncogible } from '../utils/cabeceraEncogible';
import { altoBarraPestanas, estiloScrollFocoWeb, useVentanaBaja } from '../utils/barraPestanas';
import TarjetaConsejoDelDia, { TarjetaConsejoSinClave } from './inicio/TarjetaConsejoDelDia';
import { useClaveIA } from '../utils/useClaveIA';
import { construirContextoConsejo, franjaDelDia } from '../utils/consejoDiario';
import { useEstadoConsejoDelDia } from '../utils/useConsejoDelDia';
import { entrenaDesdeAntes, progresoPerfil, siguienteAccion } from '../utils/siguienteAccion';
import { diasSinActividad, hayActividad } from '../utils/actividadDias';
import { ejercicioEstancado } from '../utils/objetivoSerie';
import TarjetaCheckin from './inicio/TarjetaCheckin';
import { ETIQUETAS_ANIMO, textoSueno } from '../utils/textosCheckin';
import { hayCheckinRegistrado } from '../services/checkin';
import { HORAS_SUENO_AREA } from '../utils/waterGlassEngine';
import TarjetaDescubrimientos from './inicio/TarjetaDescubrimientos';
import { useCheckins } from '../utils/useCheckins';
import { usePreferenciaMovimiento } from '../utils/movimiento';
import { calcularDescubrimientos } from '../utils/descubrimientos';
import { estadoMeta, estadoSueno } from '../utils/estadoMeta';
import { textoEjercicios, textoEntrenoDia } from '../utils/cardio';
import { formatoCaloriasAnillo, textoCifraAnillo } from '../utils/anillosInicio';
import { enfocarPorIdDiferido, enfocarRespaldo } from '../utils/focoRespaldo';
import FranjaCronometro from './inicio/FranjaCronometro';
import { META_ESTUDIO_POR_DEFECTO } from '../utils/metaEstudio';
import TarjetaRegreso from './inicio/TarjetaRegreso';
import TarjetaSemanaPasada from './inicio/TarjetaSemanaPasada';
import HojaResumenDia from './inicio/HojaResumenDia';
import { datosResumenDia, textoResumenDia } from '../utils/resumenDia';
import { useAreasActivas } from '../utils/useAreasActivas';
import { usePestanasOcultas } from '../utils/usePestanasOcultas';
import { firmaExplicacionSemana } from '../utils/explicacionSemana';
import { useConstancia } from '../utils/useConstancia';
import { seriePeso } from '../utils/evolucionPeso';
import { diasEntre } from '../utils/tendenciaPeso';
// Spec 143: caminar con un toque desde Inicio.
import { anotarCaminata, caminoHoy as hayCaminataHoy, textoCaminataAnotada } from '../services/caminata';
import { AVISO_AREA_ENTRENO } from '../services/preferenciaAreas';
// Spec 282 (CA-1): el día de descanso del plan en casa.
import { cargarPlanCero } from '../services/planCero';
import { resumenPlan } from '../utils/planCero';
// Spec 294 (CA-2): «Hoy te falta».
import { pendientesDeHoy } from '../utils/pendientesHoy';
import { mostrarAlerta } from '../utils/alertUtils';
import { anunciar } from '../utils/accesibilidad';
import { mostrarConfirmacion } from '../utils/confirmacionGuardado';
import {
  cambioTendencia,
  datosSemanaPasada,
  fechasConActividad,
  hoyActivoEnAreas,
  lineasSemanaPasada,
  logrosRegreso,
  minutosEstudioMes,
  sugerenciaSemana,
  ultimaActividadAntesDe,
  ultimoRecord,
} from '../utils/constancia';

const M = TOKENS.maqueta;
const ICONO_ACCION = TOKENS.spacing.md + TOKENS.spacing.xs;
const TEXTO_EMPEZAR = 'Empezar ejercicio';

/** Spec 114: `nativeID` del título del registro de ánimo y sueño (destino del foco desde «Registrar»). */
const ID_TITULO_CHECKIN = 'titulo-checkin-inicio';

/**
 * Inicio (Spec 076, Q4 del dueño): saludo, anillos del día tocables (cada uno lleva a su área),
 * accesos rápidos, el mes y las sugerencias. Sin metas inventadas si falta el perfil.
 */
export default function MenuBienvenida({
  fechaHoy,
  // Spec 187: abre «Recalcular mis metas» desde la Siguiente acción.
  onRecalcularMetas,
  totalEjerciciosHoy = 0,
  caloriasHoy = 0,
  // Spec 111: número de comidas de hoy; null mientras App no termina de leer los datos.
  comidasHoy = null,
  proteinasHoy = 0,
  minutosEstudioHoy = 0,
  // Spec 114 (RF-1): meta diaria de estudio propia (App la carga; 60 por defecto).
  metaEstudioMin = META_ESTUDIO_POR_DEFECTO,
  // Spec 114 (RF-5): la instancia única del cronómetro de estudio (vive en App).
  crono = null,
  resumenAnual = {},
  // Spec 116 (B1): año actual y, en los primeros 21 días de enero, también el anterior. Sin él, `resumenAnual`.
  resumenReciente = null,
  // Spec 116 (B2): `{ total, primera, hoyContado }` de todo el historial (App), o null mientras carga.
  actividadTotal = null,
  // Spec 116: los cambios físicos que ya tiene App (para la tendencia de peso).
  cambiosFisicos = [],
  // Spec 116: App lo sube tras restaurar un respaldo o borrar todo; la clave de constancia se relee.
  versionConstancia = 0,
  contextoHabitos = null,
  // Spec 123: áreas de «Qué cuenta en tu día» (App). Sin la prop, se leen aquí.
  areasActivas,
  perfilUsuario = null,
  entrenamientos,
  onAlternarDescanso,
  onIrAFitnessTracker,
  onIrANutricion,
  onIrAEstudio,
  onRegistrar,
  // Spec 079: el consejo del día se pide cuando App terminó de leer los datos.
  datosCargados = false,
  onIrAHeatmap,
  // Spec 150: tocar «Tu constancia» abre el mapa de calor (App); sin la prop, `onIrAHeatmap`.
  onAbrirConstancia,
  onAbrirConfiguracion,
  // Spec 115: «Ir a Configuración» con la sección de Gemini abierta (el engranaje sigue con `onAbrirConfiguracion`).
  onAbrirConfiguracionIA,
  onAbrirEdicionPerfil,
  // Spec 093: sin perfil completo, «Completa tu perfil» abre el alta completa.
  onCompletarPerfil,
  // Spec 143: tras anotar una caminata desde Inicio, la lista nueva de entrenamientos.
  onEntrenamientosActualizados,
}) {
  const areasLeidas = useAreasActivas();
  // Spec 265 (CA-7): la explicación de la semana depende de si Físico se ve.
  const pestanasOcultas = usePestanasOcultas();
  const areas = Array.isArray(areasActivas) ? areasActivas : areasLeidas.areas;
  // Spec 254 (revisión): el consejo espera a las áreas reales (App las pasa solo ya cargadas).
  const areasCargadas = Array.isArray(areasActivas) || areasLeidas.cargado;
  // Spec 034: semana de entrenos frente a la meta. Spec 123: o de estudio o cualquier área (resumen reciente).
  const motivacion = useMotivacionEntrenos({
    entrenamientos,
    fechaHoy,
    resumenHabitos: resumenReciente && typeof resumenReciente === 'object' ? resumenReciente : resumenAnual,
  });
  // Spec 088 y 090: ánimo y sueño (áreas del día) y los descubrimientos.
  const checkin = useCheckins(fechaHoy);
  const checkinHoy = checkin.checkins[checkin.hoy];
  // Los anillos de ánimo y sueño llevan a la tarjeta: desplazamiento y apertura en edición.
  const scrollRef = useRef(null);
  // Spec 108 (I7): «Ver año» cambia de pantalla y su botón desaparece; el foco va al título del mapa anual.
  const irAlAnio = () => {
    onIrAHeatmap();
    enfocarRespaldo({ siempre: true });
  };
  const yCheckinRef = useRef(0);
  const [pedirEdicionCheckin, setPedirEdicionCheckin] = useState(0);
  // Spec 103: con «Quitar animaciones» (o el sistema) el salto es directo.
  const { reducir } = usePreferenciaMovimiento();
  // Spec 158: el check-in vive en la tarjeta del día; pedirlo lo pone ahí (anulación de la sesión) sin mirar la prioridad.
  const [anulacionCheckin, setAnulacionCheckin] = useState(false);
  const irACheckin = () => {
    setAnulacionCheckin(true);
    // Spec 314 (CA-6): resta también la cabecera compacta para que el título de la tarjeta quede visible.
    scrollRef.current?.scrollTo?.({
      y: Math.max(0, yCheckinRef.current - TOKENS.touchTarget.barHeight - TOKENS.spacing.md),
      animated: !reducir,
    });
    setPedirEdicionCheckin((n) => n + 1);
  };
  const descubrimientos = useMemo(
    () =>
      datosCargados && checkin.cargado
        ? calcularDescubrimientos({ checkins: checkin.checkins, resumenPorFecha: resumenAnual, hoy: fechaHoy })
        : null,
    [datosCargados, checkin.cargado, checkin.checkins, resumenAnual, fechaHoy]
  );
  const meta = useMetaNutricionActiva(perfilUsuario);
  // Spec 073: el agua de hoy y su meta (automática según el perfil o propia).
  const agua = useAguaHoy(perfilUsuario, fechaHoy);
  // Mes y año de fechaHoy (YYYY-MM-DD local), no de new Date(): así coinciden con el resto de la pantalla.
  const [anioHoy, mesHoy] = String(fechaHoy || '').split('-').map(Number);
  const anioActual = Number.isInteger(anioHoy) ? anioHoy : new Date().getFullYear();
  const mesActualIndex = Number.isInteger(mesHoy) && mesHoy >= 1 && mesHoy <= 12 ? mesHoy - 1 : new Date().getMonth();
  const [fechaSeleccionada, setFechaSeleccionada] = useState(null);
  const [hojaRegistroVisible, setHojaRegistroVisible] = useState(false);
  // Spec 114 (RF-4): «Ánimo y sueño» de la hoja abre el registro cuando la hoja termina de cerrarse.
  const checkinPendienteRef = useRef(false);
  const temporizadorCheckinRef = useRef(null);
  const abrirCheckinPendiente = () => {
    if (!checkinPendienteRef.current) return;
    checkinPendienteRef.current = false;
    if (temporizadorCheckinRef.current) clearTimeout(temporizadorCheckinRef.current);
    temporizadorCheckinRef.current = null;
    irACheckin();
    // En la web RNW devuelve el foco a «Registrar» al cerrar: se lleva al título del registro.
    enfocarPorIdDiferido(ID_TITULO_CHECKIN, { esperas: [60, 250] });
  };
  useEffect(
    () => () => {
      if (temporizadorCheckinRef.current) clearTimeout(temporizadorCheckinRef.current);
    },
    []
  );

  const nombreLimpio = String(perfilUsuario?.nombre || '').trim();
  const titulo = nombreLimpio ? `Hola, ${nombreLimpio}` : 'Inicio';
  const subtitulo = fechaEncabezado(fechaHoy, fechaHoy);
  const tienePerfil = perfilCompleto(perfilUsuario);
  const metaKcal = Number(meta?.calorias) > 0 ? Number(meta.calorias) : 0;
  const ejercicios = Number(totalEjerciciosHoy) || 0;
  const kcal = Math.round(Number(caloriasHoy) || 0);
  const estadoKcal = estadoMeta(kcal, metaKcal, 'rango');
  const minutos = Math.round(Number(minutosEstudioHoy) || 0);
  const abrirEdicion = typeof onAbrirEdicionPerfil === 'function' ? onAbrirEdicionPerfil : onAbrirConfiguracion;
  const abrirPerfil = !tienePerfil && typeof onCompletarPerfil === 'function' ? onCompletarPerfil : abrirEdicion;

  // Spec 143: perfil que dice que no entrena (un perfil sin el dato no cuenta) y caminata de hoy.
  const sinEntreno = Number.isInteger(perfilUsuario?.diasEntrenoSemana) && perfilUsuario.diasEntrenoSemana === 0;
  const caminoHoy = useMemo(() => hayCaminataHoy(entrenamientos, fechaHoy), [entrenamientos, fechaHoy]);
  // Candado síncrono (CA-5): un doble toque rápido no guarda dos caminatas.
  const caminandoRef = useRef(false);
  /** Guarda la caminata y avisa a App. Devuelve `{ lista, entrenoMarcado }` o null si no guardó. */
  const caminar = async (minutosCaminata) => {
    if (caminandoRef.current) return null;
    caminandoRef.current = true;
    try {
      const r = await anotarCaminata(minutosCaminata, fechaHoy);
      Promise.resolve(onEntrenamientosActualizados?.(r.lista)).catch(() => {});
      return r;
    } catch (error) {
      mostrarAlerta('No se pudo guardar', error?.message || 'Inténtalo de nuevo.');
      return null;
    } finally {
      caminandoRef.current = false;
    }
  };
  // La tarjeta: ignora el evento del botón y anuncia (la hoja «Registrar» muestra su propio mensaje).
  const caminarDesdeTarjeta = async () => {
    const r = await caminar(10);
    if (!r) return;
    const texto = textoCaminataAnotada(10);
    mostrarConfirmacion(texto);
    anunciar(r.entrenoMarcado ? `${texto}. ${AVISO_AREA_ENTRENO}` : texto);
  };
  // Spec 093: hueco = barra de pestañas real + barra «Registrar» + aire (igual que Estudio).
  // Spec 304 (CA-2): el aire pasa a spacing.xl para que el último elemento se vea entero.
  // Spec 308 (CA-2): el alto de la barra es el medido (con letra grande crece); la constante es el inicial.
  const insets = useSafeInsets();
  const baja = useVentanaBaja();
  const [altoBarraRegistrar, setAltoBarraRegistrar] = useState(ALTO_BARRA_REGISTRAR);
  const medirBarraRegistrar = (e) => {
    const alto = Math.round(e.nativeEvent.layout.height);
    if (alto > 0) setAltoBarraRegistrar(alto);
  };

  const metaProteinas = Number(meta?.proteinas) > 0 ? Number(meta.proteinas) : 0;

  const animoHoy = Number.isInteger(checkinHoy?.animo) ? checkinHoy.animo : null;
  const suenoHoy = Number(checkinHoy?.suenoHoras) > 0 ? Number(checkinHoy.suenoHoras) : null;

  // Spec 097: «2 ejercicios», «30 min de cardio» o los dos; la cifra sigue contando registros.
  // Sin la lista (p. ej. aún cargando), se usa el contador que manda App.
  const entrenamientosHoy = useMemo(
    () => (Array.isArray(entrenamientos) ? entrenamientos : []).filter((e) => e?.fecha === fechaHoy),
    [entrenamientos, fechaHoy]
  );
  const textoEntrenoHoy = entrenamientosHoy.length > 0 ? textoEntrenoDia(entrenamientosHoy) : textoEjercicios(ejercicios);

  // Spec 117 (RF-1, I1): el resumen del día sale de los mismos valores que pintan los anillos.
  const [resumenDiaVisible, setResumenDiaVisible] = useState(false);
  const datosDia = useMemo(
    () =>
      datosResumenDia({
        entrenamientosHoy,
        ejercicios,
        kcal,
        metaKcal,
        aguaMl: agua.ml,
        metaAgua: agua.meta,
        suenoHoras: suenoHoy,
        animo: animoHoy,
        minutosEstudio: minutos,
        metaEstudio: metaEstudioMin,
        // Spec 281 (CA-5): proteína y objetivo para el resumen con IA.
        proteinas: proteinasHoy,
        metaProteinas,
        objetivo: perfilUsuario?.objetivo ?? null,
        // Spec 123 (CA-10): el resumen (y su lectura en voz) solo nombra las áreas marcadas.
        areas,
      }),
    [entrenamientosHoy, ejercicios, kcal, metaKcal, agua.ml, agua.meta, suenoHoy, animoHoy, minutos, metaEstudioMin, proteinasHoy, metaProteinas, perfilUsuario?.objetivo, areas]
  );
  const textoDia = textoResumenDia(datosDia);

  // Spec 202 (CA-1) y 217 (va antes de los anillos): ¿hay un entreno a medias? Inicio se monta en cada visita, así que basta leerlo al montar.
  const [entrenoEnCurso, setEntrenoEnCurso] = useState(null);
  // Spec 294 (CA-2): «Hoy te falta» espera a que el borrador y el plan estén leídos.
  const [enCursoLeido, setEnCursoLeido] = useState(false);
  const [planLeido, setPlanLeido] = useState(false);
  useEffect(() => {
    let vivo = true;
    cargarSesionActivaDraft()
      .then((b) => {
        if (vivo && String(b?.ejercicio ?? '').trim()) setEntrenoEnCurso({ ejercicio: b.ejercicio, rutina: b.rutina ?? null });
        if (vivo) setEnCursoLeido(true);
      })
      .catch(() => {
        if (vivo) setEnCursoLeido(true);
      });
    return () => {
      vivo = false;
    };
  }, []);
  // Spec 282 (CA-1): el plan en casa (solo lectura); Inicio se monta en cada visita, así que basta leerlo al montar.
  const [planCero, setPlanCero] = useState(null);
  useEffect(() => {
    let vivo = true;
    cargarPlanCero()
      .then((e) => {
        if (vivo) setPlanCero(e);
        if (vivo) setPlanLeido(true);
      })
      .catch(() => {
        if (vivo) setPlanLeido(true);
      });
    return () => {
      vivo = false;
    };
  }, []);
  const anillos = [
    {
      clave: 'entreno',
      etiqueta: 'Entreno',
      icono: 'activity',
      valor: ejercicios,
      meta: 1,
      // Spec 104: sin meta numérica; «Hecho» con al menos un registro hoy.
      // Spec 217: con un entreno a medias, «En curso» y sin check.
      cifra: entrenoEnCurso ? 'En curso' : textoCifraAnillo('entreno', { valor: ejercicios }).valor,
      cumplida: entrenoEnCurso ? false : undefined,
      listo: datosCargados,
      etiquetaAccesible: `Entreno: ${entrenoEnCurso ? 'en curso, ' : ''}${textoEntrenoHoy}. Abrir Entrenos`,
      onPress: onIrAFitnessTracker,
    },
    {
      clave: 'calorias',
      etiqueta: 'Calorías',
      icono: ICONOS.calorias,
      valor: kcal,
      meta: metaKcal,
      // Spec 092: en rango (90–110 %) cuenta como cumplida; por encima, sin check.
      cumplida: estadoKcal === 'cumplida',
      cifra: kcal,
      formato: formatoCaloriasAnillo,
      listo: datosCargados,
      metaTexto: textoCifraAnillo('calorias', { valor: kcal, meta: metaKcal }).meta,
      etiquetaAccesible: metaKcal
        ? `Calorías: ${kcal} de ${metaKcal} kilocalorías${
            estadoKcal === 'por-encima' ? ', por encima de la meta' : ''
          }. Abrir Nutrición`
        : `Calorías: ${kcal} kilocalorías. Abrir Nutrición`,
      onPress: onIrANutricion,
    },
    {
      clave: 'animo',
      etiqueta: 'Ánimo',
      icono: 'smile',
      valor: animoHoy ?? 0,
      meta: 5,
      cifra: textoCifraAnillo('animo', { valor: animoHoy }).valor,
      listo: checkin.cargado,
      metaTexto: textoCifraAnillo('animo', { valor: animoHoy }).meta,
      etiquetaAccesible:
        animoHoy === null
          ? 'Anotar ánimo'
          : `Ánimo: ${animoHoy} de 5, ${ETIQUETAS_ANIMO[animoHoy - 1]}. Registrar ánimo y sueño`,
      onPress: irACheckin,
    },
    {
      clave: 'estudio',
      etiqueta: 'Estudio',
      icono: 'book-open',
      valor: minutos,
      meta: metaEstudioMin,
      cifra: minutos,
      listo: datosCargados,
      metaTexto: textoCifraAnillo('estudio', { valor: minutos, meta: metaEstudioMin }).meta,
      etiquetaAccesible: `Estudio: ${minutos} de ${metaEstudioMin} minutos. Abrir Estudio`,
      onPress: onIrAEstudio,
    },
    {
      clave: 'sueno',
      etiqueta: 'Sueño',
      icono: 'moon',
      valor: suenoHoy ?? 0,
      meta: HORAS_SUENO_AREA,
      // Spec 232: check solo de 7 a 10 h; con más, anillo lleno sin check.
      cumplida: estadoSueno(suenoHoy) === 'cumplida',
      cifra: textoCifraAnillo('sueno', { valor: suenoHoy }).valor,
      listo: checkin.cargado,
      etiquetaAccesible:
        suenoHoy === null
          ? 'Anotar sueño'
          : `Sueño: ${textoSueno(suenoHoy).replace(' h', suenoHoy === 1 ? ' hora' : ' horas')}. Registrar ánimo y sueño`,
      onPress: irACheckin,
    },
    {
      clave: 'agua',
      etiqueta: 'Agua',
      icono: 'droplet',
      valor: agua.ml,
      meta: agua.meta ?? 0,
      // Spec 111 (D3): el check, igual que en Nutrición (sin él desde el doble de la meta y en el tope).
      cumplida: estadoAgua({ ml: agua.ml, meta: agua.meta, tope: MAX_AGUA_ML }) === 'cumplida',
      cifra: formatearCantidadAgua(agua.ml),
      listo: agua.cargado,
      metaTexto: textoCifraAnillo('agua', { valor: agua.ml, meta: agua.meta }).meta,
      etiquetaAccesible: agua.meta
        ? `Agua: ${formatearCantidadAgua(agua.ml)} de ${formatearCantidadAgua(agua.meta)}. Abrir Nutrición`
        : `Agua: ${formatearCantidadAgua(agua.ml)}. Abrir Nutrición`,
      onPress: onIrANutricion,
    },
  ];

  // Spec 116 (B1): la ventana, la semana pasada y el regreso miran también diciembre en enero.
  const resumenRec = resumenReciente && typeof resumenReciente === 'object' ? resumenReciente : resumenAnual;
  const diasSinActividadHoy = useMemo(() => {
    if (!datosCargados) return null;
    const enResumen = diasSinActividad(resumenRec, fechaHoy);
    if (enResumen !== null) return enResumen;
    // Spec 116: del 22 al 31 de enero el resumen ya no trae diciembre; la última actividad sale del historial.
    const ultima = actividadTotal?.ultimaAntesDeHoy;
    return typeof ultima === 'string' && ultima < fechaHoy ? diasEntre(ultima, fechaHoy) : null;
  }, [datosCargados, resumenRec, fechaHoy, actividadTotal]);
  // Spec 082: los datos de hoy llegan en vivo; el resumen anual solo se mira para días anteriores.
  const hoyHayActividad =
    ejercicios > 0 ||
    kcal > 0 ||
    agua.ml > 0 ||
    minutos > 0 ||
    hayCheckinRegistrado(checkinHoy) ||
    hayActividad(resumenAnual?.[fechaHoy]);

  // Spec 083: el ejercicio reciente que lleva 3 sesiones sin mejorar.
  const ejercicioEstancadoHoy = useMemo(() => ejercicioEstancado(entrenamientos, fechaHoy), [entrenamientos, fechaHoy]);

  // Spec 152 (CA-1): barra de avance del perfil (solo lo que dio el usuario; ver `progresoPerfil`).
  const hayPesoRegistrado = Array.isArray(cambiosFisicos) && cambiosFisicos.some((c) => Number(c?.pesoKg) > 0);
  const sugerencia = siguienteAccion(
    {
      perfilCompleto: tienePerfil,
      hayMeta: Boolean(meta),
      progresoPerfil: progresoPerfil({ perfil: perfilUsuario, hayPeso: hayPesoRegistrado }),
      ejerciciosHoy: ejercicios,
      // Spec 123: «Aún no entrenas hoy» solo cuando la meta cuenta entrenos.
      diasEntrenadosSemana: motivacion.cuenta === 'entreno' ? motivacion.semana?.diasEntrenados ?? 0 : 0,
      metaSemanal: motivacion.cuenta === 'entreno' ? motivacion.meta : 0,
      // Spec 263 (CA-11): con meta de estudio no hay «primer entreno».
      metaCuenta: motivacion.cuenta,
      areas,
      proteinas: Math.round(Number(proteinasHoy) || 0),
      metaProteinas,
      aguaMl: agua.ml,
      metaAgua: agua.meta,
      hoyHayActividad,
      diasSinActividad: diasSinActividadHoy,
      estancado: ejercicioEstancadoHoy,
      // Spec 176 (CA-1): sin ningún entreno en el historial, la sugerencia es el plan en casa.
      totalEntrenos: Array.isArray(entrenamientos) ? entrenamientos.length : undefined,
      // Spec 204: quien ya entrenaba recibe «Registrar entreno» en lugar del plan en casa.
      entrenaDesdeAntes: entrenaDesdeAntes(perfilUsuario, fechaHoy),
      // Spec 111 (RF-2): «Vas al día» solo con comida anotada y sin pasarse de la meta.
      comidasHoy,
      kcal,
      metaKcal,
      // Spec 143: invitación a caminar.
      sinEntreno,
      caminoHoy,
      // Spec 187 (CA-3)
      metasPendientes: perfilUsuario?.metasPendientes === true,
      // Spec 202: entreno a medias.
      entrenoEnCurso,
      // Spec 282 (CA-1, CA-2): día de descanso del plan y días que quedan en la semana (hoy incluido).
      descansoPlanHoy: resumenPlan(planCero, fechaHoy)?.descansoHoy === true,
      diasQuedanSemana: Array.isArray(motivacion.semana?.dias)
        ? motivacion.semana.dias.filter((x) => x.fecha >= fechaHoy).length
        : undefined,
    },
    new Date().getHours()
  );

  const puedeRegistrar = typeof onRegistrar === 'function';
  const altoFijoAbajo = altoBarraPestanas(insets.bottom, baja) + (puedeRegistrar ? altoBarraRegistrar : 0);

  // Spec 116 (RF-1): «Activo 9 de los últimos 14 días»; hoy cuenta en vivo.
  // Spec 136 (I3): solo cuentan las áreas marcadas, como la meta («Activo» y «0 de 3 días» no se contradicen).
  const hoyActivoAreas = hoyActivoEnAreas({
    ejercicios,
    kcal,
    aguaMl: agua.ml,
    minutos,
    checkin: checkinHoy,
    resumenHoy: resumenAnual?.[fechaHoy],
    areas,
  });
  // Spec 150: los mismos días activos alimentan la ventana y «Tu constancia» (mapa de 8 semanas y días activos).
  const fechasActivas = useMemo(() => {
    if (!datosCargados) return null;
    const fechas = fechasConActividad(resumenRec, fechaHoy, { areas }).filter((f) => f < fechaHoy);
    if (hoyActivoAreas) fechas.push(fechaHoy);
    return fechas;
  }, [datosCargados, resumenRec, fechaHoy, hoyActivoAreas, areas]);
  // Spec 158: la ventana («Activo 9 de los últimos 14 días») ya no se repite en otra tarjeta: la dice «Tu constancia»
  // (cifra y resumen accesible, de las mismas `fechasActivas`).

  // Spec 116 (RF-2): «Bienvenido de vuelta» cuando Siguiente acción da el regreso, con hasta 2 logros reales.
  const constancia = useConstancia(versionConstancia);
  const esRegreso = motivacion.cargado && datosCargados && sugerencia.id === 'regreso';
  const ultimaActividad = esRegreso ? ultimaActividadAntesDe(fechaHoy, diasSinActividadHoy) : null;
  const puntosPeso = useMemo(() => seriePeso(cambiosFisicos, { hoy: fechaHoy }), [cambiosFisicos, fechaHoy]);
  const logros = useMemo(() => {
    if (!esRegreso || !actividadTotal) return [];
    const diasTotales = actividadTotal.total + (hoyHayActividad && !actividadTotal.hoyContado ? 1 : 0);
    return logrosRegreso({
      diasTotales,
      record: ultimoRecord(entrenamientos),
      cambioPesoKg: cambioTendencia(puntosPeso),
      objetivo: perfilUsuario?.objetivo ?? null,
      minutosMes: minutosEstudioMes(resumenRec, fechaHoy),
    });
  }, [esRegreso, actividadTotal, hoyHayActividad, entrenamientos, puntosPeso, perfilUsuario, resumenRec, fechaHoy]);
  const mostrarRegreso =
    constancia.cargado && logros.length > 0 && ultimaActividad !== null && constancia.regresoCerradoTrasActividad !== ultimaActividad;

  // Spec 116 (RF-3): «Tu semana pasada», de lunes a domingo hasta «Saltar» o «Listo». El regreso gana.
  const semanaPasada = useMemo(
    () =>
      datosCargados
        ? datosSemanaPasada({
            resumenPorFecha: resumenRec,
            metaKcal,
            puntosPeso,
            hoy: fechaHoy,
            primeraActividad: actividadTotal?.primera ?? null,
            // Spec 265 (CA-5, CA-6): agua frente a su meta, récords y la meta semanal de estudio.
            metaAgua: agua.meta,
            entrenamientos,
            metaDiasEstudio: motivacion.cuenta === 'estudio' ? motivacion.meta : null,
            // Spec 277 (CA-4): la meta semanal de entreno.
            metaDiasEntreno: motivacion.cuenta === 'entreno' ? motivacion.meta : null,
          })
        : null,
    [datosCargados, resumenRec, metaKcal, puntosPeso, fechaHoy, actividadTotal, agua.meta, entrenamientos, motivacion.cuenta, motivacion.meta]
  );
  // Spec 158: el regreso sigue ganando por la prioridad de la tarjeta del día (una sola a la vez).
  const mostrarSemana =
    constancia.cargado && semanaPasada !== null && constancia.semanaSaltada !== semanaPasada.lunes;

  // Spec 079: consejo del día (una llamada al día; sin clave o sin red no aparece).
  const contextoConsejo = useMemo(
    () =>
      construirContextoConsejo({
        fechaHoy,
        resumenAnual,
        hoy: { ejercicios, kcal, proteinas: proteinasHoy, aguaMl: agua.ml, minutosEstudio: minutos },
        metas: { kcal: metaKcal, proteinas: metaProteinas, agua: agua.meta, diasSemana: motivacion.meta },
        perfil: perfilUsuario,
        hora: new Date().getHours(),
        // Spec 254 (CA-3, CA-4): áreas activas, sueño y ánimo de hoy y check-ins para los días de uso.
        areas,
        checkinHoy,
        checkins: checkin.checkins,
        // Spec 263 (CA-1, CA-7): comidas de hoy para los hitos y lo que cuenta la meta semanal.
        comidasHoy,
        metaCuenta: motivacion.cuenta,
      }),
    [fechaHoy, resumenAnual, ejercicios, kcal, proteinasHoy, agua.ml, agua.meta, minutos, metaKcal, metaProteinas, motivacion.meta, perfilUsuario, areas, checkinHoy, checkin.checkins, comidasHoy, motivacion.cuenta]
  );
  // Spec 254 (CA-2): franja del día en el render; al abrir Inicio en otra franja se pide un consejo nuevo.
  const franja = franjaDelDia(new Date().getHours());
  // Spec 115 (B2): sin clave, una tarjeta compacta con el botón de IA apagado en lugar del consejo.
  const claveIA = useClaveIA();
  const sinClaveIA = !claveIA.cargando && !claveIA.disponible;
  // Spec 263 (CA-4): el consejo solo se pide cuando es la tarjeta del día que se ve.
  const [consejoVisible, setConsejoVisible] = useState(false);
  // Spec 155: `cargando` muestra el esqueleto de la tarjeta mientras llega el consejo.
  const {
    consejo,
    cargando: cargandoConsejo,
    sinConexion: consejoSinConexion,
    vacio: vacioConsejo,
  } = useEstadoConsejoDelDia({
    // Spec 115: con `claveIA.disponible`, guardar la clave con Inicio montado pide el consejo al momento.
    habilitado: Boolean(
      datosCargados &&
        agua.cargado &&
        motivacion.cargado &&
        checkin.cargado &&
        areasCargadas &&
        claveIA.disponible &&
        consejoVisible
    ),
    fechaHoy,
    franja,
    contexto: contextoConsejo,
  });
  // Spec 158 (CA-2): una sola tarjeta del día, estable durante el día (`useTarjetaDelDia`).
  // Spec 263 (CA-4): candidato mientras haya clave y no haya resuelto vacío, aunque aún no se haya pedido.
  const consejoDisponible = Boolean(datosCargados && (sinClaveIA || (claveIA.disponible && !vacioConsejo)));
  // Spec 198: pendiente mientras falte el ánimo o el sueño de un área activa (no basta con uno de los dos).
  const faltaAnimo = areas.includes('animo') && !Number.isInteger(checkinHoy?.animo);
  const faltaSueno = areas.includes('sueno') && !(Number(checkinHoy?.suenoHoras) > 0);
  // Spec 294 (CA-2): «Hoy te falta», con los mismos datos y manejadores que los anillos.
  const pendientes = pendientesDeHoy({
    areas,
    cargado: datosCargados && checkin.cargado && areasCargadas && enCursoLeido && planLeido,
    entrenoHecho: ejercicios > 0 || Boolean(entrenoEnCurso),
    descansoPlanHoy: resumenPlan(planCero, fechaHoy)?.descansoHoy === true,
    comidasHoy,
    faltaAnimo,
    faltaSueno,
  });
  // Spec 302 (CA-3): cada fila lleva el icono de su anillo.
  const filasPendientes = {
    entreno: { titulo: 'Entreno', icono: 'activity', etiqueta: 'Falta entreno: ir a Entrenos', onPress: onIrAFitnessTracker },
    comida: { titulo: 'Comida', icono: ICONOS.comida, etiqueta: 'Falta comida: ir a Nutrición', onPress: onIrANutricion },
    animo: { titulo: 'Ánimo', icono: 'smile', etiqueta: 'Falta ánimo: anotar ánimo y sueño', onPress: irACheckin },
    sueno: { titulo: 'Sueño', icono: 'moon', etiqueta: 'Falta sueño: anotar ánimo y sueño', onPress: irACheckin },
  };
  const contextoDia = {
    hoy: fechaHoy,
    regreso: mostrarRegreso,
    // Spec 301 (CA-1): el check-in ya no sale solo por estar pendiente; se pide desde «Hoy te falta» o su anillo.
    checkinPendiente: false,
    semanaPasada: mostrarSemana,
    consejo: consejoDisponible,
    descubrimientos: Boolean(descubrimientos?.lista.length),
  };
  const dia = useTarjetaDelDia({
    hoy: fechaHoy,
    listo: Boolean(
      datosCargados && checkin.cargado && constancia.cargado && motivacion.cargado && agua.cargado && !claveIA.cargando
    ),
    contexto: contextoDia,
    disponibles: [
      mostrarRegreso && 'regreso',
      anulacionCheckin && checkin.cargado && 'checkin',
      mostrarSemana && 'semana',
      consejoDisponible && 'consejo',
      contextoDia.descubrimientos && 'descubrimientos',
    ].filter(Boolean),
    anulacion: anulacionCheckin,
    quitarAnulacion: () => setAnulacionCheckin(false),
  });
  const tarjetaHoy = anulacionCheckin && checkin.cargado ? 'checkin' : dia.visible;
  // eslint-disable-next-line react-hooks/set-state-in-effect -- spec 263: el consejo se pide un render después de elegirse
  useEffect(() => setConsejoVisible(tarjetaHoy === 'consejo' && !sinClaveIA), [tarjetaHoy, sinClaveIA]);
  // Spec 287: al bajar, el título grande deja paso a la barra compacta.
  const { compacta, onScroll } = useCabeceraEncogible();
  const accionAjustes =
    typeof onAbrirConfiguracion === 'function'
      ? { icono: 'settings', etiqueta: 'Abrir configuración', onPress: onAbrirConfiguracion }
      : undefined;
  const irARegistro = (tipo, alternativa) => () => {
    if (puedeRegistrar) onRegistrar(tipo);
    else alternativa?.();
  };
  const paleta = TOKENS.colors.maqueta;
  const estilosMargen = {
    marginLeft: Math.max(insets.left, M.pantalla.margenHorizontal) - Math.max(insets.left, TOKENS.layout.screenMargin),
    marginRight: Math.max(insets.right, M.pantalla.margenHorizontal) - Math.max(insets.right, TOKENS.layout.screenMargin),
  };
  const puedeEmpezarEjercicio =
    (puedeRegistrar || typeof onIrAFitnessTracker === 'function') && areas.includes('entreno') && !pestanasOcultas.includes('tracker') && !sinEntreno;
  const entrenoEnSiguienteAccion = puedeEmpezarEjercicio && sugerencia.accion.texto === TEXTO_EMPEZAR
    ? undefined
    : onIrAFitnessTracker;

  return (
    <View style={[styles.raiz, estilosMargen]}>
    <ScrollView ref={scrollRef} testID="scroll-inicio" style={[styles.scrollView, estiloScrollFocoWeb(altoFijoAbajo)]} contentContainerStyle={{ paddingBottom: altoFijoAbajo + TOKENS.spacing.xl }} showsVerticalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={16}>
      <EncabezadoPantalla
        sinInsetSuperior
        areaMaqueta="inicio"
        titulo={titulo}
        subtitulo={subtitulo}
        accion={accionAjustes}
      />

      {crono?.cargado && crono.estado ? (
        <View style={styles.cronometro}>
          <FranjaCronometro
            estado={crono.estado}
            marcaMs={crono.marcaMs}
            enTope={crono.enTope}
            onPausar={crono.pausar}
            onReanudar={crono.reanudar}
            onAbrirEstudio={onIrAEstudio}
          />
        </View>
      ) : null}

      <EntradaSuave clave="inicio-anillos" indice={0} style={styles.anillos}>
        <AnillosDelDia anillos={anillos} areas={areas} />
      </EntradaSuave>

      {datosCargados || puedeEmpezarEjercicio ? (
        <View style={styles.accionesRapidas}>
          {datosCargados ? (
            <Tocable accessibilityRole="button" accessibilityLabel="Resumen del día" onPress={() => setResumenDiaVisible(true)} style={styles.enlaceResumen}>
              <Feather name="file-text" size={ICONO_ACCION} color={paleta.areas.inicio.acento} />
              <Text style={[styles.textoAccion, { color: paleta.areas.inicio.acento }]}>Resumen del día</Text>
            </Tocable>
          ) : null}
          {puedeEmpezarEjercicio ? (
            <Tocable accessibilityRole="button" accessibilityLabel={TEXTO_EMPEZAR} onPress={irARegistro('entreno', onIrAFitnessTracker)} style={[styles.empezarEjercicio, { backgroundColor: paleta.botonSecundario }]}>
              <Feather name="activity" size={ICONO_ACCION} color={paleta.tinta} />
              <Text style={[styles.textoAccion, { color: paleta.tinta }]}>{TEXTO_EMPEZAR}</Text>
            </Tocable>
          ) : null}
        </View>
      ) : null}

      <CalendarioInicio
        anio={anioActual}
        mes={mesActualIndex}
        resumenAnual={resumenAnual}
        fechaHoy={fechaHoy}
        onSelectDay={setFechaSeleccionada}
        areas={areas}
        onVerAnio={typeof onIrAHeatmap === 'function' ? irAlAnio : undefined}
      />

      <EntradaSuave clave="inicio-accion" indice={1} style={styles.siguienteAccion}>
        {/* Sin la meta semanal ni los datos de App cargados no se decide (evita mostrar «Vas al día» un instante). */}
        {motivacion.cargado && datosCargados ? (
        <TarjetaSiguienteAccion
          sugerencia={sugerencia}
          fechaHoy={fechaHoy}
          onAguaSumada={agua.fijarMl}
          manejadores={{
            perfil: abrirPerfil,
            entreno: entrenoEnSiguienteAccion,
            comida: onIrANutricion,
            nutricion: onIrANutricion,
            semana: onIrAHeatmap,
            // Spec 123: acciones del regreso cuando Agua está desmarcada.
            estudio: onIrAEstudio,
            checkin: irACheckin,
            // Spec 176 (CA-1): abre Entrenos con «Rutinas» (y sus planes «Empiezo de cero») ya abierto.
            planes: puedeRegistrar ? () => onRegistrar('planes') : onIrAFitnessTracker,
            // Spec 143: «Caminé 10 min».
            caminar: caminarDesdeTarjeta,
            // Spec 187 (CA-3): «Terminar mis metas».
            metas: onRecalcularMetas,
          }}
        />
        ) : null}
      </EntradaSuave>

      {pendientes.length > 0 ? (
        <EntradaSuave clave="inicio-pendientes" indice={2} style={styles.bloque}>
          <Seccion titulo="Hoy te falta" testID="hoy-te-falta" primera>
            {pendientes.map((clave, i) => (
              <FilaLista
                key={clave}
                titulo={filasPendientes[clave].titulo}
                icono={filasPendientes[clave].icono}
                etiqueta={filasPendientes[clave].etiqueta}
                onPress={filasPendientes[clave].onPress}
                ultima={i === pendientes.length - 1}
              />
            ))}
          </Seccion>
        </EntradaSuave>
      ) : null}

      {fechasActivas ? (
        <EntradaSuave clave="inicio-constancia" indice={3} style={styles.bloque}>
          {/* Spec 150: «Tu constancia» debajo de los anillos; tocarla abre el mapa de calor completo. */}
          <TarjetaConstancia
            fechas={fechasActivas}
            hoy={fechaHoy}
            primera={actividadTotal?.primera ?? null}
            listo={agua.cargado && checkin.cargado}
            onAbrir={onAbrirConstancia ?? onIrAHeatmap}
            pie={<MetaSemanalConstancia {...motivacion} />}
          />
        </EntradaSuave>
      ) : null}

      {/* Spec 158 (CA-1, CA-2): bloque 4, una sola tarjeta del día (la elige `useTarjetaDelDia`). */}
      {checkin.cargado ? (
        <View
          onLayout={(e) => {
            yCheckinRef.current = e.nativeEvent.layout.y;
          }}
        >
          {!dia.listo && !anulacionCheckin ? (
            <View
              testID="reserva-tarjeta-del-dia"
              style={[styles.bloque, styles.reservaDia]}
              aria-hidden
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            />
          ) : null}
          {tarjetaHoy ? (
            <EntradaSuave clave={`inicio-dia-${tarjetaHoy}`} indice={4} style={styles.bloque}>
              {tarjetaHoy === 'regreso' ? (
                <TarjetaRegreso logros={logros} onGracias={() => constancia.gracias(ultimaActividad)} />
              ) : null}
              {tarjetaHoy === 'semana' ? (
                <TarjetaSemanaPasada
                  datos={semanaPasada}
                  lineas={lineasSemanaPasada(semanaPasada)}
                  sugerencia={sugerenciaSemana(semanaPasada)}
                  explicacion={
                    // Spec 265 (CA-7): solo la pedida con las áreas y la visibilidad de Físico actuales.
                    constancia.explicaciones[semanaPasada.lunes]?.firma ===
                    firmaExplicacionSemana(areas, !pestanasOcultas.includes('fisico'))
                      ? constancia.explicaciones[semanaPasada.lunes]
                      : null
                  }
                  objetivo={perfilUsuario?.objetivo ?? null}
                  onSaltar={constancia.saltar}
                  onExplicada={constancia.fijarExplicacion}
                  onIrAConfiguracion={onAbrirConfiguracionIA ?? onAbrirConfiguracion}
                />
              ) : null}
              {tarjetaHoy === 'checkin' ? (
                <TarjetaCheckin
                  checkinHoy={checkinHoy}
                  fechaHoy={fechaHoy}
                  onGuardar={checkin.guardar}
                  pedirEdicion={pedirEdicionCheckin}
                  abrirAlMontar={anulacionCheckin}
                  idTitulo={ID_TITULO_CHECKIN}
                  areas={areas}
                />
              ) : null}
              {tarjetaHoy === 'consejo' && sinClaveIA ? (
                <TarjetaConsejoSinClave onIrAConfiguracion={onAbrirConfiguracionIA ?? onAbrirConfiguracion} />
              ) : null}
              {tarjetaHoy === 'consejo' && !sinClaveIA ? (
                <TarjetaConsejoDelDia
                  consejo={consejo}
                  cargando={cargandoConsejo}
                  sinConexion={consejoSinConexion}
                  fechaHoy={fechaHoy}
                  onAguaSumada={agua.fijarMl}
                  manejadores={{
                    entreno: puedeEmpezarEjercicio ? undefined : onIrAFitnessTracker,
                    comida: irARegistro('comida', onIrANutricion),
                    estudio: irARegistro('estudio', onIrAEstudio),
                    semana: onIrAHeatmap,
                  }}
                  accionVecina={motivacion.cargado && datosCargados ? sugerencia.accion.texto : null}
                />
              ) : null}
              {tarjetaHoy === 'descubrimientos' ? <TarjetaDescubrimientos descubrimientos={descubrimientos} /> : null}
              {dia.hayOtra ? (
                <Boton
                  variante="fantasma"
                  tamano="mediano"
                  icono="refresh-cw"
                  texto="Ver otro consejo" // Spec 312 (CA-4): dice qué cambia
                  etiqueta="Ver otro consejo del día"
                  onPress={dia.otra}
                  style={styles.botonOtra}
                />
              ) : null}
            </EntradaSuave>
          ) : null}
        </View>
      ) : null}

      {/* Spec 117: montada siempre (como la hoja de registro), así «Ir a Configuración» sobrevive al cierre. */}
      <HojaResumenDia
        visible={resumenDiaVisible}
        fecha={fechaHoy}
        datos={datosDia}
        texto={textoDia}
        onCerrar={() => setResumenDiaVisible(false)}
        onIrAConfiguracion={onAbrirConfiguracionIA ?? onAbrirConfiguracion}
      />

      {/* Modal de desglose del día al tocar una celda */}
      {fechaSeleccionada ? (
        <DaySummaryModal
          visible={Boolean(fechaSeleccionada)}
          fechaStr={fechaSeleccionada}
          resumen={resumenAnual[fechaSeleccionada] || null}
          contextoHabitos={contextoHabitos}
          areasActivas={areas}
          fechaHoy={fechaHoy}
          onClose={() => setFechaSeleccionada(null)}
          onAlternarDescanso={onAlternarDescanso}
          onIrAEntrenos={onIrAFitnessTracker}
          onIrANutricion={onIrANutricion}
        />
      ) : null}
    </ScrollView>
    <BarraCompacta titulo={titulo} visible={compacta} accion={accionAjustes} />

    {/* Spec 078 y 093: barra fija «Registrar» y su hoja de registro rápido. */}
    {puedeRegistrar ? <BotonRegistrar onPress={() => setHojaRegistroVisible(true)} onLayout={medirBarraRegistrar} /> : null}
    {puedeRegistrar ? (
      <HojaRegistro
        visible={hojaRegistroVisible}
        fechaHoy={fechaHoy}
        aguaMl={agua.ml}
        metaAgua={agua.meta}
        onAguaSumada={agua.fijarMl}
        // Spec 143: fila «Caminé» si Entreno cuenta en tu día o el perfil dice que no entrenas.
        mostrarCaminar={(Array.isArray(areas) && areas.includes('entreno')) || sinEntreno}
        onCaminata={caminar}
        onCerrar={() => setHojaRegistroVisible(false)}
        checkinDisponible={checkin.cargado}
        onDismiss={abrirCheckinPendiente}
        onElegir={(tipo) => {
          setHojaRegistroVisible(false);
          if (tipo === 'checkin') {
            // Se abre al terminar el cierre (onDismiss); si la plataforma no lo avisa, al poco.
            checkinPendienteRef.current = true;
            // En la web el respaldo espera más: RNW devuelve el foco al terminar el fundido.
            clearTimeout(temporizadorCheckinRef.current);
            temporizadorCheckinRef.current = setTimeout(abrirCheckinPendiente, Platform.OS === 'web' ? 1200 : 450);
            return;
          }
          onRegistrar(tipo);
        }}
      />
    ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  raiz: { flex: 1 },
  scrollView: { flex: 1 },
  bloque: { marginBottom: TOKENS.layout.cardGap },
  cronometro: { marginTop: M.tarjeta.separacion },
  anillos: { marginTop: M.anillos.margenSuperior },
  accionesRapidas: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between',
    gap: M.botones.separacionAcciones, marginTop: M.tarjeta.separacion,
  },
  enlaceResumen: {
    minHeight: TOKENS.touchTarget.minSize, flexDirection: 'row', alignItems: 'center', gap: M.botones.separacionEnlace,
  },
  empezarEjercicio: {
    minHeight: M.botones.altoSecundario, minWidth: M.botones.anchoRapido, maxWidth: '100%',
    borderRadius: M.botones.radio, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: M.botones.separacionIcono, paddingHorizontal: TOKENS.spacing.sm,
  },
  textoAccion: { fontSize: TOKENS.fontSize.md, fontWeight: '600', flexShrink: 1 },
  siguienteAccion: { marginTop: M.tarjeta.separacion, marginBottom: TOKENS.layout.cardGap },
  // Spec 158: «Otra» pequeño, a la derecha, debajo de la tarjeta del día (44 de alto).
  botonOtra: { alignSelf: 'flex-end', marginTop: TOKENS.spacing.xs },
  // Mientras se decide la tarjeta del día se reserva su alto (sin salto al llegar los datos).
  reservaDia: { minHeight: 160 },
});
