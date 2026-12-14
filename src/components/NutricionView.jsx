import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  ScrollView,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import { Text } from './base/Texto';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import SelectorSemanal from './SelectorSemanal';
import {
  BannerHistorial,
  BarraCompacta,
  Boton,
  BotonBorrar,
  BotonInfo,
  Chip,
  EncabezadoPantalla,
  EncabezadoSeccion,
  EntradaSuave,
  EstadoVacio,
  AvisoError,
  Seccion,
  Tocable,
} from './base';
import { obtenerEstadoClaveIA, releerClaveIA, useClaveIA } from '../utils/useClaveIA';
import { comidasDelDiaAnterior, comidasRecientes, diaAnterior } from '../utils/comidasRecientes';
import { etiquetaFechaConAnioSiOtro, fechaEncabezado } from '../utils/etiquetasFecha';
import { esSinCalorias, resumenSemanaNutricion } from '../utils/resumenNutricion';
import { inicioSemana } from '../utils/estadisticasEstudio';
import ModalAnalisisComida from './ModalAnalisisComida';
import ModalComidaManual from './ModalComidaManual';
import HojaAnadirReciente from './nutricion/HojaAnadirReciente';
import HojaBuscarPlato from './nutricion/HojaBuscarPlato';
import {
  AVISO_TOPE_MIS_COMIDAS,
  ErrorTopeMisComidas,
  cargarMisComidas,
  guardarEnMisComidas,
} from '../services/misComidas';
import { DETALLES_APROXIMADO, escalarPlato } from '../utils/buscarPlatos';
import { RETARDO_TRAS_ALERTA_MS } from '../utils/textosIA';
import { TIPOS_COMIDA, agruparPorMomento, momentoPorHora, ordenarComidasDelDia } from '../utils/momentoComida';
import ModalMetaNutricion from './ModalMetaNutricion';
import TarjetaAgua from './nutricion/TarjetaAgua';
import TarjetaRevisionSemanal from './nutricion/TarjetaRevisionSemanal';
import BarraAnotarComida from './nutricion/BarraAnotarComida';
import GuiaEstadoVacio from './base/GuiaEstadoVacio';
import BarraMetaNutricion from './nutricion/BarraMetaNutricion';
import HojaAnotarComida from './nutricion/HojaAnotarComida';
import { useExigirClave } from './nutricion/useExigirClave';
import { mostrarConfirmacion } from '../utils/confirmacionGuardado';
import { formatearDecimal } from '../utils/formatoNumero';
import { formatearCantidadAgua } from '../utils/formatoAgua';
import { cargarMetaAgua, guardarMetaAgua } from '../services/preferenciaMetaAgua';
import { cargarVistaKcal, guardarVistaKcal } from '../services/preferenciaVistaKcal';
import FotoPersistida from './FotoPersistida';
import { eliminarFoto, eliminarFotos, persistirFoto } from '../services/fotosStorage';
import { mostrarAlerta } from '../utils/alertUtils';
import { esToqueDemasiadoPronto } from '../utils/guardaToqueFantasma';
import {
  actualizarComida,
  cargarComidas,
  cargarComidasParaEscritura,
  cargarMetaNutricion,
  eliminarComida,
  guardarComida,
  guardarMetaNutricion,
  guardarVariasComidas,
  obtenerFechaLocal,
  restaurarComida,
} from '../services/storage';
import { ofrecerDeshacer } from '../utils/deshacer';
import { suscribirCambioHabitos } from '../utils/avisoHabitos';
import {
  TEXTO_CONSULTAR_MEDICO,
  calcularMetaNutricional,
  consultarMedico,
  resolverMetaActiva,
} from '../utils/metaNutricional';
import {
  metaAguaAutomaticaParaMostrar,
  perfilCompleto,
  resolverMetaParaMostrar,
} from '../utils/useMetaNutricionActiva';
import {
  vibrarSeleccionBascula,
  vibrarExito,
} from '../services/haptics';
import { TOKENS } from '../theme/tokens';
import { anunciar } from '../utils/accesibilidad';
import { reproducirSonido } from '../services/sonidos';
import { estadoMeta } from '../utils/estadoMeta';
import { esAproximado, textoExcesoKcal } from '../utils/textosNutricion';
import { useSafeInsets } from '../utils/useSafeInsets';
import { useFechaHoy, useFechaSeleccionadaDeHoy } from '../utils/useFechaHoy';
import { ALTO_BARRA_ACCION_FIJA, altoBarraPestanas, estiloScrollFocoWeb, useVentanaBaja } from '../utils/barraPestanas';
import { useCabeceraEncogible } from '../utils/cabeceraEncogible';

const formatearKcalMaqueta = (valor) => formatearDecimal(valor).replace(/^\d(?=\d{3}(?:,|$))/, '$&\u202F');

export default function NutricionView({
  comidasExternas,
  perfilUsuario = null,
  onComidaRegistrada,
  onAbrirEdicionPerfil,
  // Spec 054: mientras App.js no termina de leer el almacenamiento no se pinta el estado vacío.
  cargado = true,
  errorCargaRegistros = false,
  onReintentarCargaComidas,
  // Spec 069: al cambiar, se releen la meta y la meta de agua (tras «Recalcular»).
  versionMetas = 0,
  onRecalcularMetas,
  // Spec 093: sin perfil completo, «Completar perfil» abre el alta completa.
  onCompletarPerfil,
  // Spec 078: el «+» de Inicio llega con el formulario manual ya abierto (solo cuenta al montar).
  abrirAlEntrar = false,
  // Spec 102: «Ir a Configuración» abre el panel; la versión sube al cerrarlo para releer la clave.
  onAbrirConfiguracion,
  versionConfiguracion = 0,
  // Spec 168: el engranaje de la esquina abre Ajustes.
  onAbrirAjustes,
}) {
  // Spec 105c: en la web, el foco por Tab no queda detrás de la barra de pestañas.
  const insets = useSafeInsets();
  const baja = useVentanaBaja();
  // Spec 135 (D2): «hoy» cambia solo al pasar la medianoche; la fecha elegida lo sigue si estaba en hoy.
  const fechaHoy = useFechaHoy();
  const [fechaSeleccionada, setFechaSeleccionada] = useFechaSeleccionadaDeHoy(fechaHoy);
  // Spec 071: el momento del día se elige al guardar; aquí solo se guarda la sugerencia al abrir cada modal.
  const [momentoSugerido, setMomentoSugerido] = useState(() => momentoPorHora());
  const [hojaReciente, setHojaReciente] = useState({ visible: false, plato: null, fecha: null, apertura: 0 });
  const [comidasInternas, setComidasInternas] = useState([]);
  const [lecturaComidasLocal, setLecturaComidasLocal] = useState('cargando');
  const [intentoLecturaLocal, setIntentoLecturaLocal] = useState(0);
  const [reintentandoComidas, setReintentandoComidas] = useState(false);
  const [modalAnalisisVisible, setModalAnalisisVisible] = useState(false);
  // Spec 070: una clave por apertura del modal (no por foto), para que «Cambiar foto» no borre lo escrito.
  const [aperturaAnalisis, setAperturaAnalisis] = useState(0);
  // `estabaAbierto` se lee al pulsar (antes de esperar al selector): cada render crea las funciones de nuevo.
  const abrirModalAnalisis = (estabaAbierto) => {
    if (!estabaAbierto) {
      setAperturaAnalisis((n) => n + 1);
      setMomentoSugerido(momentoPorHora());
    }
    setModalAnalisisVisible(true);
  };
  const [borradorFoto, setBorradorFoto] = useState(null);
  const [modalManual, setModalManual] = useState(() => ({ visible: Boolean(abrirAlEntrar), comida: null }));
  // Spec 122: hoja «Buscar plato» (una `key` por apertura) y Mis comidas, leídas al abrirla.
  const [buscar, setBuscar] = useState({ visible: false, apertura: 0 });
  const [misComidas, setMisComidas] = useState([]);
  const [modalMetaVisible, setModalMetaVisible] = useState(false);
  const [metaGuardada, setMetaGuardada] = useState({ modo: 'auto' });
  const guardandoRecienteRef = useRef(false);
  // Spec 041: sin clave de Gemini, «Manual» pasa a ser la acción principal. null = aún cargando.
  // Spec 115: estado único de la clave (null mientras no se sabe; solo el booleano, nunca el valor).
  const claveIA = useClaveIA();
  const tieneClave = claveIA.cargando ? null : claveIA.disponible;

  const esHoy = fechaSeleccionada === fechaHoy;

  const usaComidasExternas = Array.isArray(comidasExternas);
  const listaComidas = usaComidasExternas
    ? comidasExternas
    : comidasInternas;

  useEffect(() => {
    if (usaComidasExternas) return undefined;
    let activa = true;
    let fallo = false;
    cargarComidas({ onErrorLectura: () => { fallo = true; } }).then((guardadas) => {
      if (!activa) return;
      if (!fallo) setComidasInternas(guardadas);
      setLecturaComidasLocal(fallo ? 'error' : 'lista');
      setReintentandoComidas(false);
    });
    return () => { activa = false; };
  }, [usaComidasExternas, intentoLecturaLocal]);

  const reintentarCargaComidas = async () => {
    if (reintentandoComidas) return;
    setReintentandoComidas(true);
    if (!usaComidasExternas) {
      setIntentoLecturaLocal((intento) => intento + 1);
      return;
    }
    try {
      await onReintentarCargaComidas();
    } catch (error) {
      console.error('Error al reintentar la carga de comidas:', error);
    } finally {
      setReintentandoComidas(false);
    }
  };

  // Spec 115: Configuración avisa al guardar o borrar la clave (`useClaveIA` se actualiza solo); al cerrarla se
  // relee igualmente (Spec 102), por si la clave cambió por otro camino.
  const versionConfigVistaRef = useRef(versionConfiguracion);
  useEffect(() => {
    if (versionConfigVistaRef.current === versionConfiguracion) return;
    versionConfigVistaRef.current = versionConfiguracion;
    releerClaveIA();
  }, [versionConfiguracion]);

  const abrirManualVacio = () => {
    setMomentoSugerido(momentoPorHora());
    setModalManual({ visible: true, comida: null });
  };

  useEffect(() => {
    let activo = true;
    let lectura = 0;
    const leer = () => {
      lectura += 1;
      const esta = lectura;
      cargarMetaNutricion().then((meta) => {
        if (activo && esta === lectura) setMetaGuardada(meta);
      });
    };
    leer();
    // Spec 102: guardar la meta avisa; si «Deshacer» llega cuando esta vista ya es otra instancia (se cambió de
    // pestaña y se volvió), la meta restaurada se relee aquí.
    const quitar = suscribirCambioHabitos(leer);
    return () => {
      activo = false;
      quitar();
    };
  }, [versionMetas]);

  // Spec 073: meta propia de agua (null = automática), releída al guardar o tras «Recalcular».
  const [versionAgua, setVersionAgua] = useState(0);
  const [metaAgua, setMetaAgua] = useState({ guardada: null, cargada: false });
  useEffect(() => {
    let activo = true;
    cargarMetaAgua().then((guardada) => {
      if (activo) setMetaAgua({ guardada, cargada: true });
    });
    return () => {
      activo = false;
    };
  }, [versionMetas, versionAgua]);

  // La cifra alterna entre lo comido y lo que queda; null mientras se lee la preferencia.
  const [vistaKcal, setVistaKcal] = useState(null);
  useEffect(() => {
    let activo = true;
    cargarVistaKcal().then((vista) => {
      if (activo) setVistaKcal(vista);
    });
    return () => {
      activo = false;
    };
  }, []);
  const alternarVistaKcal = () => {
    const nueva = vistaKcal === 'comidas' ? 'quedan' : 'comidas';
    setVistaKcal(nueva);
    // Si falla la escritura, la elección vale para esta sesión.
    guardarVistaKcal(nueva).catch(() => {});
  };

  // Spec 069: el editor se cierra antes de abrir el asistente (dos Modal a la vez no se presentan bien).
  const timerRecalculoRef = useRef(null);
  useEffect(() => () => clearTimeout(timerRecalculoRef.current), []);
  const recalcularDesdeEditor =
    typeof onRecalcularMetas === 'function'
      ? () => {
          setModalMetaVisible(false);
          clearTimeout(timerRecalculoRef.current);
          timerRecalculoRef.current = setTimeout(() => onRecalcularMetas(), 220);
        }
      : undefined;

  const metaActiva = useMemo(
    () => resolverMetaActiva(perfilUsuario, metaGuardada),
    [perfilUsuario, metaGuardada]
  );
  // Spec 093 (RF-4): sin perfil completo y sin meta propia no se muestra una meta calculada con el
  // perfil por defecto. `metaActiva` sigue existiendo para el editor; la vista usa `metaVisible`.
  const perfilReal = perfilCompleto(perfilUsuario);
  const metaVisible = useMemo(
    () => resolverMetaParaMostrar(perfilUsuario, metaGuardada),
    [perfilUsuario, metaGuardada]
  );
  const sinMeta = metaVisible === null;
  const metaMostrada = metaVisible ?? { calorias: 0, proteinas: 0, carbohidratos: 0, grasas: 0 };
  const metaAutomatica = useMemo(
    () => (perfilReal ? calcularMetaNutricional(perfilUsuario) : null),
    [perfilReal, perfilUsuario]
  );

  // Extraer días con comida para los puntos de actividad del selector semanal
  const diasConComida = useMemo(() => {
    return Array.from(
      new Set(listaComidas.map((item) => item.fecha).filter(Boolean))
    );
  }, [listaComidas]);

  // Spec 203 (CA-1): macros con un decimal, como se guardaron, para repetir la comida tal cual.
  const recientes = useMemo(() => comidasRecientes(listaComidas, fechaHoy, { macrosExactas: true }), [listaComidas, fechaHoy]);
  // Spec 140: lo comido en los últimos 180 días para «De tu historial»; solo se calcula con la hoja abierta.
  const historialPlatos = useMemo(
    () =>
      buscar.visible ? comidasRecientes(listaComidas, fechaHoy, { dias: 180, max: 500, macrosExactas: true, contarVeces: true }) : [],
    [buscar.visible, listaComidas, fechaHoy]
  );

  // Filtrar comidas del día seleccionado
  const comidasDelDia = useMemo(
    // Spec 211: en el orden del día (Desayuno, Comida, Snack, Cena), no de la más nueva a la más antigua.
    () => ordenarComidasDelDia(listaComidas.filter((item) => item.fecha === fechaSeleccionada)),
    [listaComidas, fechaSeleccionada]
  );
  const [verPorMomento, setVerPorMomento] = useState(false);
  const filasLista = useMemo(
    () =>
      !verPorMomento || comidasDelDia.length === 0
        ? comidasDelDia
        : agruparPorMomento(comidasDelDia).flatMap((g) => [
            { clave: `m-${g.momento}`, encabezado: true, momento: g.momento, kcal: g.kcal, vacio: g.comidas.length === 0 },
            ...g.comidas,
          ]),
    [comidasDelDia, verPorMomento]
  );

  // Spec 052: comidas del día anterior al elegido, para copiarlas si el elegido está vacío.
  const fechaAnterior = useMemo(() => diaAnterior(fechaSeleccionada), [fechaSeleccionada]);
  const comidasAnterior = useMemo(
    () => comidasDelDiaAnterior(listaComidas, fechaSeleccionada),
    [listaComidas, fechaSeleccionada]
  );
  const puedeCopiarAnterior = comidasAnterior.length > 0 && comidasDelDia.length === 0;
  const origenCopiar =
    fechaAnterior === diaAnterior(fechaHoy) ? 'de ayer' : `del ${etiquetaFechaConAnioSiOtro(fechaAnterior, fechaHoy)}`;
  // Texto visible corto («del jueves 26»): con letra grande el nombre completo cortaba el número.
  // La etiqueta accesible conserva la fecha completa.
  const origenCorto = origenCopiar.split(' de ')[0];
  const textoBotonCopiar = `Copiar comidas ${origenCorto} (${comidasAnterior.length})`;
  // Spec 108 (RF-6): empieza por el texto visible (sin el número entre paréntesis).
  const etiquetaBotonCopiar = `Copiar comidas ${origenCorto}: ${
    comidasAnterior.length === 1 ? '1 comida' : `${comidasAnterior.length} comidas`
  }${origenCorto === origenCopiar ? '' : ` ${origenCopiar}`} a este día`;

  // Totales calculados exclusivamente sobre la fecha seleccionada
  const totalesDia = useMemo(
    () =>
      comidasDelDia.reduce(
        (acc, item) => ({
          calorias: acc.calorias + (Number(item.calorias) || 0),
          proteinas:
            Math.round((acc.proteinas + (Number(item.proteinas) || 0)) * 10) /
            10,
          carbohidratos:
            Math.round(
              (acc.carbohidratos + (Number(item.carbohidratos) || 0)) * 10
            ) / 10,
          grasas:
            Math.round((acc.grasas + (Number(item.grasas) || 0)) * 10) / 10,
        }),
        { calorias: 0, proteinas: 0, carbohidratos: 0, grasas: 0 }
      ),
    [comidasDelDia]
  );

  // Spec 061: media de la semana (lunes a domingo) del día elegido, sin pasar de hoy.
  // Spec 258: solo días completos (sin hoy, sin comidas sin calorías ni días bajo el 40 % de la meta).
  const resumenSemana = useMemo(
    () => resumenSemanaNutricion(listaComidas, fechaSeleccionada, fechaHoy, { metaKcal: metaMostrada.calorias }),
    [listaComidas, fechaSeleccionada, fechaHoy, metaMostrada.calorias]
  );
  const esSemanaActual = inicioSemana(fechaSeleccionada) === inicioSemana(fechaHoy);

  // Spec 094: un toque borra; las fotos solo se borran del disco si el aviso expira sin «Deshacer».
  const aplicarListaComidas = (lista) => {
    if (typeof onComidaRegistrada === 'function') {
      onComidaRegistrada(lista);
    } else {
      setComidasInternas(lista);
    }
  };

  const borrarComida = async (item) => {
    let borrado = null;
    try {
      const listaActualizada = await eliminarComida(item.id, {
        conservarFotos: true,
        alBorrar: (datos) => {
          borrado = datos;
        },
      });
      aplicarListaComidas(listaActualizada);
    } catch (error) {
      mostrarAlerta(
        'Error al eliminar',
        error?.message || 'No se pudo eliminar la comida.',
        [{ text: 'Entendido', style: 'cancel' }]
      );
      return;
    }
    if (!borrado) return;
    const { item: comida, indice } = borrado;
    ofrecerDeshacer({
      texto: 'Comida borrada',
      onDeshacer: async () => {
        const lista = await restaurarComida(comida, indice);
        // Solo un fallo de restaurar llega al aviso; el refresco falla aparte.
        try {
          await aplicarListaComidas(lista);
        } catch (error) {
          console.error('Error al refrescar tras deshacer un borrado de comida:', error);
        }
      },
      onConfirmar: () => eliminarFotos([comida.uriFoto, comida.fotoUri]),
    });
  };

  // Spec 102: Foto y Galería leen la clave al tocar; sin ella ofrecen Configuración o registrar a mano.
  const exigirClave = useExigirClave({
    onRegistrarAMano: abrirManualVacio,
    onAbrirConfiguracion,
    // La lectura al tocar manda: si no coincide con lo que se ve, se relee para todas las vistas.
    onClaveLeida: (hay) => {
      const actual = obtenerEstadoClaveIA();
      if (actual.cargando || actual.disponible !== hay) releerClaveIA();
    },
  });

  const solicitarPermisoCamara = async () => {
    if (Platform.OS === 'web') {
      return true;
    }
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    return status === 'granted';
  };

  const capturarConCamara = async () => {
    const estabaAbierto = modalAnalisisVisible;
    const tienePermiso = await solicitarPermisoCamara();
    if (!tienePermiso) {
      mostrarAlerta(
        'Permiso denegado',
        'Se necesita acceso a la cámara para capturar tus platos.'
      );
      return;
    }

    const resultado = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
      base64: true,
    });

    if (!resultado.canceled && resultado.assets?.[0]) {
      const asset = resultado.assets[0];
      setBorradorFoto({ uri: asset.uri, base64: asset.base64, origen: 'camara' });
      abrirModalAnalisis(estabaAbierto);
    }
  };

  const elegirDeGaleria = async () => {
    const estabaAbierto = modalAnalisisVisible;
    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
      base64: true,
    });

    if (!resultado.canceled && resultado.assets?.[0]) {
      const asset = resultado.assets[0];
      setBorradorFoto({ uri: asset.uri, base64: asset.base64, origen: 'galeria' });
      abrirModalAnalisis(estabaAbierto);
    }
  };

  const tomarFoto = async () => {
    await exigirClave(capturarConCamara);
  };
  const seleccionarDeGaleria = async () => {
    await exigirClave(elegirDeGaleria);
  };

  // Spec 070: «Cambiar foto» abre el mismo origen que la primera vez; si se cancela, queda la foto anterior.
  // Spec 102: aquí no se exige clave (el análisis ya pasó por la comprobación al elegir la primera foto).
  const cambiarFoto = () => (borradorFoto?.origen === 'galeria' ? elegirDeGaleria() : capturarConCamara());

  const handleGuardarComidaDesdeModal = async (comidaNormalizada) => {
    let uriFotoPersistida = '';
    let comidaGuardada = false;
    try {
      // Copia la foto a almacenamiento permanente antes de guardar (Spec 020, plan §6).
      uriFotoPersistida = await persistirFoto(borradorFoto?.uri || '', 'comidas');
      const nuevaComida = {
        tipo: comidaNormalizada.tipo || momentoSugerido,
        nombre: comidaNormalizada.nombre,
        descripcion: comidaNormalizada.nombre,
        calorias: comidaNormalizada.calorias,
        proteinas: comidaNormalizada.proteinas,
        carbohidratos: comidaNormalizada.carbohidratos,
        grasas: comidaNormalizada.grasas,
        macros: {
          proteinas: comidaNormalizada.proteinas,
          carbohidratos: comidaNormalizada.carbohidratos,
          grasas: comidaNormalizada.grasas,
        },
        detalles: comidaNormalizada.detalles,
        // Spec 253 (CA-3): ingredientes con los gramos ajustados (storage los sanea).
        ingredientes: comidaNormalizada.ingredientes,
        uriFoto: uriFotoPersistida,
        fotoUri: uriFotoPersistida,
        fecha: obtenerFechaLocal(),
      };

      const listaActualizada = await guardarComida(nuevaComida);
      comidaGuardada = true;
      anunciar('Comida guardada en tu día');
      mostrarConfirmacion('Comida guardada');
      vibrarExito();
      reproducirSonido('exito');
      setFechaSeleccionada(obtenerFechaLocal());

      if (typeof onComidaRegistrada === 'function') {
        onComidaRegistrada(listaActualizada);
      } else {
        setComidasInternas(listaActualizada);
      }

      setModalAnalisisVisible(false);
      setBorradorFoto(null);
    } catch (error) {
      // Solo si la comida NO se guardó, la foto recién persistida queda sin dueño y se borra.
      if (!comidaGuardada && uriFotoPersistida && uriFotoPersistida !== borradorFoto?.uri) {
        eliminarFoto(uriFotoPersistida);
      }
      mostrarAlerta(
        'Error al guardar',
        error?.message || 'No se pudo guardar la comida.',
        [{ text: 'Entendido', style: 'cancel' }]
      );
    }
  };

  /**
   * Spec 041, RF-5: añade un plato reciente al día elegido, con confirmación (un toque accidental crearía un registro).
   * Spec 051: en un día pasado de la tira se guarda en ese día y el mensaje lo nombra.
   */
  // Spec 131: el segundo toque de un doble toque en «Añadir» de la hoja cae en el chip de debajo; no reabre la hoja.
  const hojaRecienteCerradaEnRef = useRef(null);
  const anadirReciente = (plato) => {
    if (esToqueDemasiadoPronto(hojaRecienteCerradaEnRef.current)) return;
    vibrarSeleccionBascula();
    // Spec 071: una hoja con el momento del día (sugerido por la hora) en lugar de la alerta.
    // Spec 203 (CA-2): con el momento de la comida original, si lo tiene.
    const momento = TIPOS_COMIDA.includes(plato.tipo) ? plato.tipo : momentoPorHora();
    setHojaReciente((h) => ({ visible: true, plato, fecha: fechaSeleccionada, apertura: h.apertura + 1, momento }));
  };

  const cerrarHojaReciente = () => {
    hojaRecienteCerradaEnRef.current = Date.now();
    setHojaReciente((h) => ({ ...h, visible: false }));
  };

  /** Spec 122 (RF-1): abre la búsqueda y relee Mis comidas. */
  const abrirBuscar = () => {
    vibrarSeleccionBascula();
    setBuscar((b) => ({ visible: true, apertura: b.apertura + 1 }));
    cargarMisComidas().then(setMisComidas);
  };
  const cerrarBuscar = () => setBuscar((b) => ({ ...b, visible: false }));

  // Las dos hojas no se apilan: la de buscar se cierra y la siguiente se abre cuando ya se fue (como la 102).
  const temporizadorBuscarRef = useRef(null);
  useEffect(() => () => clearTimeout(temporizadorBuscarRef.current), []);
  const trasCerrarBuscar = (fn) => {
    cerrarBuscar();
    clearTimeout(temporizadorBuscarRef.current);
    temporizadorBuscarRef.current = setTimeout(fn, RETARDO_TRAS_ALERTA_MS);
  };

  /** RF-3: un plato común o de Mis comidas abre la hoja con momento y porción. */
  const elegirPlato = (resultado) => {
    const fecha = fechaSeleccionada;
    trasCerrarBuscar(() =>
      setHojaReciente((h) => ({
        visible: true,
        plato: { ...resultado, calorias: resultado.kcal },
        fecha,
        apertura: h.apertura + 1,
        momento: momentoPorHora(),
        conPorcion: true,
        // Spec 159 (CA-4): «2 huevos» en la búsqueda abre la hoja con 2 porciones.
        factor: resultado.factorInicial ?? 1,
      }))
    );
  };

  /** RF-5: abre «Añadir comida a mano» con el nombre escrito; con clave, el cálculo arranca solo. */
  const calcularPlatoConIA = (texto) => {
    trasCerrarBuscar(() => {
      setMomentoSugerido(momentoPorHora());
      setModalManual({ visible: true, comida: null, nombreInicial: texto, calcular: true });
    });
  };

  /** RF-4 (M6): devuelve el mensaje que el modal muestra; el tope se avisa con una alerta. */
  const guardarComidaEnMisComidas = async (valores) => {
    try {
      const { lista, accion } = await guardarEnMisComidas(valores);
      setMisComidas(lista);
      const mensaje = accion === 'actualizada' ? 'Actualizada en Mis comidas' : 'Guardada en Mis comidas';
      anunciar(mensaje);
      vibrarExito();
      return mensaje;
    } catch (error) {
      mostrarAlerta(
        'Mis comidas',
        error instanceof ErrorTopeMisComidas ? AVISO_TOPE_MIS_COMIDAS : error?.message || 'No se pudo guardar.',
        [{ text: 'Entendido', style: 'cancel' }]
      );
      return null;
    }
  };

  const confirmarReciente = async (tipo, factor) => {
    const { plato, fecha: fechaDestino, conPorcion } = hojaReciente;
    if (!plato || guardandoRecienteRef.current) {
      cerrarHojaReciente();
      return;
    }
    guardandoRecienteRef.current = true;
    // La hoja se cierra antes de guardar: una alerta de error no queda detrás del modal en la web.
    cerrarHojaReciente();
    // Spec 122 (RF-3): la porción escala kcal y macros; un plato de la lista se marca como aproximado.
    const valores = conPorcion
      ? escalarPlato(plato, factor)
      : {
          nombre: plato.nombre,
          calorias: plato.calorias,
          proteinas: plato.proteinas,
          carbohidratos: plato.carbohidratos,
          grasas: plato.grasas,
        };
    try {
      const listaActualizada = await guardarComida({
        ...valores,
        descripcion: valores.nombre,
        tipo,
        uriFoto: '',
        fotoUri: '',
        fecha: fechaDestino,
        ...(conPorcion && plato.origen === 'comun' ? { detalles: DETALLES_APROXIMADO } : {}),
        // Spec 188 (CA-1): el editor parte de una porción real.
        ...(conPorcion ? { porcion: factor } : {}),
      });
      anunciar(`Añadido a tu día: ${plato.nombre}`);
      mostrarConfirmacion('Comida guardada');
      vibrarExito();
      reproducirSonido('exito');
      if (typeof onComidaRegistrada === 'function') {
        onComidaRegistrada(listaActualizada);
      } else {
        setComidasInternas(listaActualizada);
      }
    } catch (error) {
      mostrarAlerta('Error al guardar', error?.message || 'No se pudo guardar la comida.', [
        { text: 'Entendido', style: 'cancel' },
      ]);
    } finally {
      guardandoRecienteRef.current = false;
    }
  };

  /**
   * Spec 052, RF-3: copia las comidas del día anterior al día elegido, con confirmación y una sola escritura.
   * Sin foto ni detalles de la IA: son de la comida original.
   */
  const copiarDiaAnterior = () => {
    vibrarSeleccionBascula();
    const fechaDestino = fechaSeleccionada;
    const copias = comidasAnterior.map((c) => ({
      nombre: c.nombre,
      descripcion: c.nombre,
      tipo: c.tipo,
      calorias: c.calorias,
      proteinas: c.proteinas,
      carbohidratos: c.carbohidratos,
      grasas: c.grasas,
      uriFoto: '',
      fotoUri: '',
      detalles: '',
      fecha: fechaDestino,
    }));
    const n = copias.length;
    const totalKcal = copias.reduce((acc, c) => acc + c.calorias, 0);
    const destino = fechaDestino === obtenerFechaLocal() ? 'a hoy' : `al ${etiquetaFechaConAnioSiOtro(fechaDestino, obtenerFechaLocal())}`;
    const textoN = n === 1 ? '1 comida' : `${n} comidas`;
    mostrarAlerta(
      'Copiar comidas',
      `¿Copiar ${textoN} (${totalKcal} kcal) ${origenCopiar} ${destino}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Copiar',
          onPress: async () => {
            if (guardandoRecienteRef.current) return;
            guardandoRecienteRef.current = true;
            try {
              // Spec 055, RF-2: se relee lo guardado; si el destino ya tiene comidas (otra copia), no se duplica.
              const lista = await cargarComidasParaEscritura();
              if (lista.some((c) => c?.fecha === fechaDestino)) {
                if (typeof onComidaRegistrada === 'function') {
                  onComidaRegistrada(lista);
                } else {
                  setComidasInternas(lista);
                }
                anunciar('Este día ya tiene comidas');
                return;
              }
              const listaActualizada = await guardarVariasComidas(copias);
              anunciar(n === 1 ? '1 comida copiada' : `${n} comidas copiadas`);
              vibrarExito();
              reproducirSonido('exito');
              if (typeof onComidaRegistrada === 'function') {
                onComidaRegistrada(listaActualizada);
              } else {
                setComidasInternas(listaActualizada);
              }
            } catch (error) {
              mostrarAlerta('Error al guardar', error?.message || 'No se pudieron copiar las comidas.', [
                { text: 'Entendido', style: 'cancel' },
              ]);
            } finally {
              guardandoRecienteRef.current = false;
            }
          },
        },
      ]
    );
  };

  const handleGuardarManual = async (valores, tipo) => {
    const comidaEditada = modalManual.comida;
    try {
      const listaActualizada = comidaEditada
        ? await actualizarComida(comidaEditada.id, { ...valores, tipo })
        : await guardarComida({
            ...valores,
            descripcion: valores.nombre,
            tipo,
            uriFoto: '',
            fotoUri: '',
            // Spec 051: la comida nueva va al día elegido en la tira (hoy o uno pasado).
            fecha: fechaSeleccionada,
          });
      // Spec 102: una comida nueva sin calorías lo dice al guardarse (no sumará a la meta).
      const nuevaSinCalorias = !comidaEditada && esSinCalorias(valores ?? {});
      const confirmacion = comidaEditada
        ? 'Comida actualizada'
        : nuevaSinCalorias
          ? 'Comida guardada, sin calorías'
          : 'Comida guardada';
      anunciar(comidaEditada || nuevaSinCalorias ? confirmacion : 'Comida guardada en tu día');
      mostrarConfirmacion(confirmacion);
      vibrarExito();
      reproducirSonido('exito');
      if (typeof onComidaRegistrada === 'function') {
        onComidaRegistrada(listaActualizada);
      } else {
        setComidasInternas(listaActualizada);
      }
      setModalManual({ visible: false, comida: null });
    } catch (error) {
      mostrarAlerta(
        'Error al guardar',
        error?.message || 'No se pudo guardar la comida.',
        [{ text: 'Entendido', style: 'cancel' }]
      );
    }
  };

  /**
   * Spec 089: la revisión semanal ya guardó la meta propia; aquí se refleja y se avisa.
   * Spec 102: con «Deshacer», que vuelve a guardar la meta previa tal cual (automática o propia). El aviso ya
   * anuncia «Meta cambiada… Deshacer disponible», así que no hay `anunciar` aparte. Si se edita la meta a mano en
   * esos segundos, «Deshacer» la pisa (aceptado).
   */
  const handleMetaRevision = (guardada, previa) => {
    setMetaGuardada(guardada);
    vibrarExito();
    if (!previa) return;
    ofrecerDeshacer({
      texto: `Meta cambiada a ${guardada?.calorias} kcal`,
      textoDeshecho: 'Meta anterior recuperada',
      onDeshacer: async () => {
        const restaurada = await guardarMetaNutricion(previa);
        setMetaGuardada(restaurada);
      },
    });
  };

  /**
   * Spec 073: el editor guarda el agua y, si se tocaron, las calorías. Primero el agua y después las calorías;
   * si falla la segunda, el editor sigue abierto y el reintento repite las dos (es idempotente).
   */
  const handleGuardarMeta = async ({ meta, aguaMl }) => {
    try {
      await guardarMetaAgua(aguaMl);
      setVersionAgua((v) => v + 1);
      if (meta) {
        const guardada = await guardarMetaNutricion(meta);
        setMetaGuardada(guardada);
      }
      anunciar(meta?.modo === 'auto' ? 'Meta automática activada' : 'Meta guardada');
      vibrarExito();
      setModalMetaVisible(false);
    } catch (error) {
      mostrarAlerta(
        'Error al guardar la meta',
        error?.message || 'No se pudo guardar la meta.',
        [{ text: 'Entendido', style: 'cancel' }]
      );
    }
  };

  const estadoKcal = estadoMeta(totalesDia.calorias, metaMostrada.calorias, 'rango');
  const paleta = TOKENS.colors.maqueta;
  const acento = paleta.areas.nutricion.acento;
  // Spec 111 (RF-1): un solo mensaje, el mismo en pantalla y en el lector.
  const textoExceso = sinMeta
    ? null
    : textoExcesoKcal({ kcal: totalesDia.calorias, meta: metaMostrada.calorias, estado: estadoKcal });
  const etiquetaProgreso = sinMeta
    ? `Calorías: ${totalesDia.calorias} kilocalorías, sin meta`
    : `Calorías: ${totalesDia.calorias} de ${metaMostrada.calorias} kilocalorías${textoExceso ? `, ${textoExceso}` : ''}`;
  // Spec 293 (CA-1): lo que queda nunca baja de 0; el exceso lo dice `textoExceso`.
  const kcalQuedan = Math.max(0, metaMostrada.calorias - totalesDia.calorias);
  const verComidas = vistaKcal === 'comidas';
  // Spec 293 (CA-2): macros en una sola línea; «+N g» al pasarse, sin color de error.
  const macrosDia = [
    ['proteinas', 'Proteína', 'proteina'],
    ['carbohidratos', 'Carbos', 'carbohidratos'],
    ['grasas', 'Grasa', 'grasa'],
  ].map(([clave, corta, tono]) => {
    // Spec 092: proteína es un mínimo; carbohidratos y grasas, un rango (90–110 %).
    const estado = sinMeta ? null : estadoMeta(totalesDia[clave], metaMostrada[clave], clave === 'proteinas' ? 'minimo' : 'rango');
    const porEncima = estado === 'por-encima';
    return {
      clave,
      corta,
      color: paleta.macros[tono],
      cumplida: estado === 'cumplida',
      // Spec 106 (RF-6): gramos con coma decimal («192,5»).
      total: formatearDecimal(totalesDia[clave]),
      meta: formatearDecimal(metaMostrada[clave]),
      exceso: porEncima ? formatearDecimal(totalesDia[clave] - metaMostrada[clave]) : null,
    };
  });
  const etiquetaMacros = macrosDia
    .map(({ corta, total, meta, exceso }) =>
      sinMeta
        ? `${corta} ${total} g`
        : `${corta} ${total} de ${meta} g${exceso ? `, ${exceso} g por encima de la meta` : ''}`
    )
    .join(', ');

  const handleCerrarModal = () => {
    setModalAnalisisVisible(false);
    setBorradorFoto(null);
  };

  const deshabilitarCaptura = modalAnalisisVisible;
  const botonFoto = {
    icono: 'camera',
    texto: 'Foto de la comida',
    etiqueta: 'Foto de la comida: escanear con la cámara',
    onPress: tomarFoto,
  };
  const botonManual = {
    icono: 'edit-3',
    texto: 'Manual',
    etiqueta: 'Manual: registrar comida a mano, sin foto',
    onPress: abrirManualVacio,
  };
  const botonGaleria = {
    icono: 'image',
    texto: 'Galería',
    etiqueta: 'Galería: elegir foto de comida',
    onPress: seleccionarDeGaleria,
  };
  // Spec 051: en un día pasado solo se registra a mano (la foto es del plato de ahora).
  const botonManualPasado = {
    ...botonManual,
    texto: 'Añadir comida a mano',
    etiqueta: `Añadir comida a mano al ${etiquetaFechaConAnioSiOtro(fechaSeleccionada, fechaHoy)}`,
  };
  // Spec 054: mientras no se sabe si hay clave, el registro a mano ya se puede usar.
  // Spec 293 (CA-7): Foto, Galería y Manual viven en la hoja «Anotar comida»; en un día pasado o sin saber aún si hay
  // clave, la hoja solo ofrece Manual con el nombre de siempre.
  const claveDesconocida = tieneClave === null;
  const botonManualCargando = { ...botonManual, texto: 'Añadir comida a mano' };
  const hojaConFoto = esHoy && !claveDesconocida;
  const manualHoja = !esHoy ? botonManualPasado : claveDesconocida ? botonManualCargando : botonManual;
  const [hojaAnotarVisible, setHojaAnotarVisible] = useState(false);
  const abrirHojaAnotar = () => setHojaAnotarVisible(true);
  const cerrarHojaAnotar = () => setHojaAnotarVisible(false);
  // La hoja se cierra antes de abrir la cámara, la galería o el registro a mano (las hojas no se apilan).
  const temporizadorHojaRef = useRef(null);
  useEffect(() => () => clearTimeout(temporizadorHojaRef.current), []);
  const trasCerrarHoja = (fn) => {
    cerrarHojaAnotar();
    clearTimeout(temporizadorHojaRef.current);
    temporizadorHojaRef.current = setTimeout(fn, RETARDO_TRAS_ALERTA_MS);
  };
  // Spec 293 (CA-5): el «+» de cada momento abre la comida manual con ese momento.
  const anadirAMomento = (momento) => {
    setMomentoSugerido(momento);
    setModalManual({ visible: true, comida: null });
  };
  // Spec 293 (CA-7): la lista deja abajo el hueco de las pestañas y de la barra «Anotar comida», como Físico.
  // Spec 308 (CA-2): el alto de la barra es el medido (con letra grande crece); la constante es el inicial.
  const [altoBarraAnotar, setAltoBarraAnotar] = useState(ALTO_BARRA_ACCION_FIJA);
  const medirBarraAnotar = (e) => {
    const alto = Math.round(e.nativeEvent.layout.height);
    if (alto > 0) setAltoBarraAnotar(alto);
  };
  const altoFijoAbajo = altoBarraPestanas(insets.bottom, baja) + altoBarraAnotar;
  // Una comida manual de 0 kcal cuenta como registro. Hoy la guía abre la hoja y en un día pasado se conserva el registro a mano.
  const sinComidasDia = comidasDelDia.length === 0;
  const comidasCargadas = cargado && (usaComidasExternas || lecturaComidasLocal !== 'cargando');
  const errorComidas = errorCargaRegistros || (!usaComidasExternas && lecturaComidasLocal === 'error');
  const mostrarGuia = comidasCargadas && !errorComidas && esHoy && sinComidasDia;
  const margenMaqueta = !sinComidasDia && {
    marginLeft: Math.max(insets.left, pantalla.margenHorizontal) - Math.max(insets.left, TOKENS.layout.screenMargin),
    marginRight: Math.max(insets.right, pantalla.margenHorizontal) - Math.max(insets.right, TOKENS.layout.screenMargin),
  };
  // Spec 168 (CA-2): el enlace va junto a las calorías, en las dos ramas. Spec 314 (CA-4): «Editar meta» con icono y 44 de alto.
  const enlaceMeta = (
    <Tocable
      accessibilityRole="button"
      accessibilityLabel="Editar meta diaria"
      onPress={() => setModalMetaVisible(true)}
      style={[styles.enlaceMeta, !sinComidasDia && styles.enlaceMetaMaqueta]}
    >
      {sinComidasDia ? <Feather name="edit-2" size={TOKENS.fontSize.md} color={C.textPrimary} /> : null}
      <Text style={[styles.textoEnlaceMeta, !sinComidasDia && { color: acento }]}>{sinComidasDia ? 'Editar meta' : 'Meta'}</Text>
      {!sinComidasDia ? <Feather name="chevron-right" size={TOKENS.fontSize.lg} color={acento} /> : null}
    </Tocable>
  );

  // Spec 287: título y semana dentro de la lista; al bajar aparece la barra compacta.
  const { compacta, onScroll } = useCabeceraEncogible();
  // Spec 308 (CA-6): en Android, con el teclado abierto se oculta la barra «Anotar comida» y, si el campo
  // «Otra cantidad» de agua queda bajo el teclado, la lista se desplaza hasta que se ve con «Sumar».
  const listaRef = useRef(null);
  const offsetListaRef = useRef(0);
  const campoAguaRef = useRef(null);
  const [tecladoAbierto, setTecladoAbierto] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const alMostrar = Keyboard.addListener('keyboardDidShow', (e) => {
      setTecladoAbierto(true);
      const campo = campoAguaRef.current;
      campoAguaRef.current = null;
      const bordeTeclado = e?.endCoordinates?.screenY;
      if (!campo?.measureInWindow || !Number.isFinite(bordeTeclado)) return;
      campo.measureInWindow((_x, y, _ancho, alto) => {
        const exceso = y + alto + TOKENS.spacing.md - bordeTeclado;
        if (exceso > 0) listaRef.current?.scrollToOffset({ offset: offsetListaRef.current + exceso, animated: true });
      });
    });
    const alOcultar = Keyboard.addListener('keyboardDidHide', () => setTecladoAbierto(false));
    return () => {
      alMostrar.remove();
      alOcultar.remove();
    };
  }, []);
  const alEnfocarAgua = useCallback((vista) => {
    campoAguaRef.current = vista;
  }, []);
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
  const cabeceraPantalla = (
    <>
      <EncabezadoPantalla
        areaMaqueta="nutricion"
        sinInsetSuperior
        titulo="Nutrición"
        subtitulo={fechaEncabezado(fechaSeleccionada, fechaHoy)}
        accion={accionAjustes}
      />
      {/* Spec 141: navegable, para que el lunes se pueda volver al domingo anterior. */}
      <SelectorSemanal
        areaMaqueta="nutricion"
        fechaSeleccionada={fechaSeleccionada}
        onSeleccionarFecha={setFechaSeleccionada}
        diasConActividad={diasConComida}
        navegable
      />
    </>
  );

  const agua = (
    <TarjetaAgua
      maqueta
      botellaVisible={sinComidasDia}
      fecha={fechaSeleccionada}
      perfil={perfilUsuario}
      metaGuardada={metaAgua.guardada}
      metaCargada={metaAgua.cargada}
      onEnfocarOtraCantidad={alEnfocarAgua}
    />
  );

  const infoMeta = (
    <BotonInfo
      etiqueta="Más información sobre tu meta"
      titulo="Sobre tu meta"
      textoBoton="Sobre tu meta"
      style={styles.infoMeta}
      texto={`${
        !perfilReal
          ? `${metaActiva.modo === 'manual' ? 'Calorías propias' : 'Sin meta de calorías'}; agua ${metaAgua.guardada !== null ? 'propia' : '2 L por defecto'}.`
          : metaActiva.modo === 'manual' || metaAgua.guardada !== null
            ? `${metaActiva.modo === 'manual' ? 'Calorías propias' : 'Calorías según tu perfil'}; agua ${metaAgua.guardada !== null ? 'propia' : 'según tu perfil'}.`
            : 'Meta automática según tu perfil.'
      } Estimación orientativa, no es consejo médico.`}
    />
  );

  const enlaceSinMeta = (
    <View style={styles.bloqueSinMeta}>
      <Text style={styles.textoMetaKcal}>Sin meta de calorías</Text>
      {typeof onCompletarPerfil === 'function' ? (
        <Tocable
          accessibilityRole="button"
          accessibilityLabel="Completar perfil"
          style={styles.enlaceSinMeta}
          onPress={onCompletarPerfil}
        >
          <Text style={styles.textoEnlaceSinMeta}>Completar perfil</Text>
        </Tocable>
      ) : null}
    </View>
  );

  const mediaSemana = resumenSemana.dias >= 2 ? (
    <Text style={styles.textoMediaSemana}>
      {`Media de ${esSemanaActual ? 'esta' : 'esa'} semana: ${String(resumenSemana.mediaCalorias)} kcal y ${String(
        resumenSemana.mediaProteinas
      )} g de proteína (${resumenSemana.dias} días)`}
    </Text>
  ) : null;

  const fondoTarjeta = { backgroundColor: paleta.tarjeta };
  const atajosComidas = (
    <>
      {recientes.length > 0 ? (
        <>
          <EncabezadoSeccion etiqueta="Recientes" style={styles.encabezadoSeccion} />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filaRecientes}
            style={styles.scrollRecientes}
          >
            {recientes.map((plato) => (
              <Chip
                key={plato.nombre}
                rol="button"
                icono="plus"
                // Spec 203 (CA-3): espacio duro para que «kcal» no se separe del número.
                etiqueta={`${plato.nombre} · ${plato.calorias}\u00A0kcal`}
                etiquetaAccesible={`Añadir ${plato.nombre}, ${plato.calorias} kilocalorías`}
                onPress={() => anadirReciente(plato)}
                lineas={2}
                style={styles.chipReciente}
              />
            ))}
          </ScrollView>
        </>
      ) : null}

      {puedeCopiarAnterior ? (
        <View style={styles.bloqueCopiar}>
          <Boton
            variante="secundario"
            tamano="mediano"
            anchoCompleto
            icono="copy"
            texto={textoBotonCopiar}
            etiqueta={etiquetaBotonCopiar}
            onPress={copiarDiaAnterior}
          />
        </View>
      ) : null}
    </>
  );

  const cabeceraLista = (
    <View>
      {cabeceraPantalla}
      {comidasCargadas && errorComidas ? (
        <View style={styles.bloque}>
          <AvisoError mensaje="No se pudieron cargar tus comidas." />
          {!usaComidasExternas || onReintentarCargaComidas ? (
            <Boton
              variante="secundario"
              texto={reintentandoComidas ? 'Reintentando…' : 'Reintentar'}
              onPress={reintentarCargaComidas}
              deshabilitado={reintentandoComidas}
            />
          ) : null}
        </View>
      ) : null}
      {mostrarGuia ? (
        <GuiaEstadoVacio
          area="nutricion"
          icono="pie-chart"
          titulo="Aún no hay comidas hoy."
          descripcion="Anota lo que comiste para ver tus calorías y macros del día."
          accion={{ icono: 'camera', texto: 'Anotar comida', onPress: abrirHojaAnotar, deshabilitada: deshabilitarCaptura }}
        />
      ) : null}
      {!esHoy ? (
        <BannerHistorial
          fecha={fechaSeleccionada}
          onVolverHoy={() => setFechaSeleccionada(fechaHoy)}
          detalle="Puedes añadir o corregir registros de este día."
          style={styles.bloque}
        />
      ) : null}

      {sinComidasDia ? (
        <EntradaSuave clave="nutricion-resumen" indice={0} style={[styles.bloque, mostrarGuia && styles.resumenConGuia]}>
          <View testID="nutricion-sin-comidas">
            <View style={styles.filaCalorias}>
              <Text style={styles.etiquetaSinComidas}>Calorías</Text>
              {enlaceMeta}
            </View>
            {comidasCargadas && !errorComidas && !esHoy ? (
              <Tocable
                accessibilityRole="button"
                accessibilityLabel={`Sin comidas este día. ${botonManualPasado.etiqueta}`}
                aria-disabled={deshabilitarCaptura}
                disabled={deshabilitarCaptura}
                onPress={abrirManualVacio}
                style={styles.accionSinComidas}
              >
                <Text style={styles.textoSinComidas}>Sin comidas este día</Text>
              </Tocable>
            ) : null}
            {sinMeta ? enlaceSinMeta : (
              <Text style={styles.textoMetaKcal}>{`Meta: ${metaMostrada.calorias} kcal`}</Text>
            )}
          </View>
          {mediaSemana}
          {agua}
          {infoMeta}
        </EntradaSuave>
      ) : (
        <>
          <EntradaSuave clave="nutricion-resumen" indice={0}>
            <View testID="nutricion-tarjeta-calorias" style={[styles.tarjetaResumen, { backgroundColor: paleta.tarjeta }]}>
              <View style={styles.filaTituloTarjeta}>
                <Text accessibilityRole="header" aria-level={2} style={[styles.tituloTarjeta, { color: paleta.tinta }]}>Calorías</Text>
                {enlaceMeta}
              </View>
              {sinMeta ? (
                <View
                  testID="hero-nutricion"
                  accessible
                  {...(Platform.OS === 'web' ? { role: 'img' } : { accessibilityRole: 'text' })}
                  accessibilityLabel={`Calorías del día: ${totalesDia.calorias} kilocalorías`}
                  style={styles.filaCifraKcal}
                >
                  <Text style={[styles.cifraKcal, { color: acento }]}>{formatearDecimal(totalesDia.calorias)}</Text>
                  <Text style={[styles.unidadKcal, { color: paleta.tintaSecundaria }]}>kcal comidas</Text>
                </View>
              ) : vistaKcal === null ? (
                <View testID="hero-nutricion-cargando" style={styles.reservaCifraKcal} />
              ) : (
                <Tocable
                  testID="hero-nutricion"
                  accessibilityRole="button"
                  accessibilityLabel={
                    `${
                      verComidas
                        ? `Comiste ${totalesDia.calorias} de ${metaMostrada.calorias} kcal`
                        : `Te quedan ${kcalQuedan} de ${metaMostrada.calorias} kcal`
                    }${estadoKcal === 'cumplida' && !textoExceso ? ', en tu rango' : ''}. ${
                      verComidas ? 'Toca para ver lo que te queda' : 'Toca para ver lo comido'
                    }`
                  }
                  onPress={alternarVistaKcal}
                  style={styles.filaCifraKcal}
                >
                  <Text style={[styles.cifraKcal, { color: acento }]}>
                    {formatearDecimal(verComidas ? totalesDia.calorias : kcalQuedan)}
                  </Text>
                  {estadoKcal === 'cumplida' && !textoExceso ? (
                    <Feather name="check" size={TOKENS.fontSize.lg} color={acento} />
                  ) : null}
                  <Text style={[styles.unidadKcal, { color: paleta.tintaSecundaria }]}>
                    {verComidas ? `/ ${formatearKcalMaqueta(metaMostrada.calorias)} kcal` : 'kcal te quedan'}
                  </Text>
                </Tocable>
              )}
              {sinMeta ? enlaceSinMeta : null}
              {!sinMeta && !verComidas && vistaKcal !== null ? (
                <Text style={[styles.unidadKcal, { color: paleta.tintaSecundaria }]}>
                  {`Comiste ${totalesDia.calorias} de ${metaMostrada.calorias}`}
                </Text>
              ) : null}
              <BarraMetaNutricion
                valor={totalesDia.calorias}
                meta={metaMostrada.calorias}
                etiqueta={etiquetaProgreso}
                altura={barras.altoCalorias}
                color={acento}
                cumplida={estadoKcal === 'cumplida'}
                style={styles.barraKcal}
              />
              {textoExceso ? <Text style={[styles.textoExceso, { color: paleta.tintaSecundaria }]}>{textoExceso}</Text> : null}
              <View
                testID="linea-macros"
                style={styles.lineaMacros}
                accessible
                accessibilityRole="image"
                accessibilityLabel={etiquetaMacros}
              >
                {macrosDia.map(({ clave, corta, total, meta, exceso, cumplida, color }) => (
                  <View
                    key={clave}
                    testID={`nutricion-macro-${clave}`}
                    style={styles.columnaMacro}
                    aria-hidden
                    importantForAccessibility="no-hide-descendants"
                    accessibilityElementsHidden
                  >
                    <View style={styles.filaCifraMacro}>
                      <Text style={[styles.nombreMacro, { color: paleta.tinta }]}>{corta}</Text>
                      {cumplida ? (
                        <Feather name="check" size={TOKENS.fontSize.sm} color={color} testID={`check-${clave}`} />
                      ) : null}
                    </View>
                    {sinMeta ? null : (
                      <BarraMetaNutricion
                        valor={totalesDia[clave]}
                        meta={metaMostrada[clave]}
                        color={color}
                        altura={barras.altoMacro}
                        cumplida={cumplida}
                        style={styles.barraMacro}
                      />
                    )}
                    <Text style={[styles.textoCifraMacro, { color: paleta.tintaSecundaria }]}>
                      {sinMeta ? `${total} g` : `${total} / ${meta} g`}
                      {exceso ? ' ' : null}
                      {exceso ? <Text>{`+${exceso} g`}</Text> : null}
                    </Text>
                  </View>
                ))}
              </View>
              {!sinMeta && consultarMedico(perfilUsuario) ? (
                <Text style={[styles.textoConsultarMedico, { color: paleta.tintaSecundaria }]}>{TEXTO_CONSULTAR_MEDICO}</Text>
              ) : null}
            </View>
          </EntradaSuave>
          {agua}
        </>
      )}

      {sinComidasDia ? atajosComidas : (
        <View testID="nutricion-tarjeta-comidas" style={[styles.bloqueComidas, styles.inicioComidas, styles.filaTituloTarjeta, fondoTarjeta]}>
          <Text accessibilityRole="header" aria-level={2} style={[styles.tituloTarjeta, { color: paleta.tinta }]}>
            {esHoy ? 'Hoy' : 'Comidas del día'}
          </Text>
          <Text style={[styles.textoCifraMacro, { color: paleta.tintaSecundaria }]}>{`${formatearKcalMaqueta(totalesDia.calorias)} kcal`}</Text>
        </View>
      )}
    </View>
  );

  // Spec 285: apartado «Tus metas» al final de Nutrición (antes «Recalcular mis metas» vivía en Configuración).
  const metaPropia = metaActiva.modo === 'manual' || metaAgua.guardada !== null;
  const textoFilaMetas = sinMeta
    ? 'Aún sin meta'
    : `${metaMostrada.calorias} kcal · P ${formatearDecimal(metaMostrada.proteinas)} g · C ${formatearDecimal(
        metaMostrada.carbohidratos
      )} g · G ${formatearDecimal(metaMostrada.grasas)} g`;
  const subtextoFilaMetas = `Agua ${formatearCantidadAgua(metaAgua.guardada ?? metaAguaAutomaticaParaMostrar(perfilUsuario))} · ${
    metaPropia ? 'Propia' : perfilReal ? 'Automática según tu perfil' : 'Sin perfil completo'
  }`;
  const pieLista = (
    <View style={styles.pieMetas}>
      {!sinComidasDia ? (
        <>
          <Text style={styles.pistaComidas}>Toca una comida para editarla o guardarla en Mis comidas.</Text>
          <Boton
            variante="fantasma"
            texto={verPorMomento ? 'Ver lista compacta' : 'Ver por momento'}
            onPress={() => setVerPorMomento((actual) => !actual)}
          />
          {atajosComidas}
          {mediaSemana}
          {infoMeta}
        </>
      ) : null}
      {/* Spec 089: gasto real estimado y meta propuesta, solo viendo hoy. Spec 293 (CA-4): sección propia sin caja,
          después de las comidas; el título lo pinta la propia revisión. */}
      {esHoy ? (
        <Seccion primera style={styles.seccionRevision}>
          <TarjetaRevisionSemanal
            comidas={listaComidas}
            perfil={perfilUsuario}
            metaActiva={metaActiva}
            fechaHoy={fechaHoy}
            onMetaGuardada={handleMetaRevision}
          />
        </Seccion>
      ) : null}
      <EncabezadoSeccion etiqueta="Tus metas" />
      <Tocable
        accessibilityRole="button"
        accessibilityLabel={`Calorías y macros: ${textoFilaMetas}. ${subtextoFilaMetas}`}
        onPress={() => setModalMetaVisible(true)}
        style={styles.filaMeta}
      >
        <View style={styles.cuerpoFilaMeta}>
          <Text style={styles.tituloFilaMeta}>Calorías y macros</Text>
          <Text style={styles.textoFilaMeta}>{textoFilaMetas}</Text>
          <Text style={styles.subtextoFilaMeta}>{subtextoFilaMetas}</Text>
        </View>
        <Feather name="chevron-right" size={16} color={TOKENS.colors.textMuted} />
      </Tocable>
      {perfilReal && typeof onRecalcularMetas === 'function' ? (
        <Tocable
          accessibilityRole="button"
          accessibilityLabel="Recalcular mis metas"
          onPress={onRecalcularMetas}
          style={styles.filaMeta}
        >
          <View style={styles.cuerpoFilaMeta}>
            <Text style={styles.tituloFilaMeta}>Recalcular mis metas</Text>
            <Text style={styles.subtextoFilaMeta}>Con preguntas sobre tu actividad y tu objetivo</Text>
          </View>
          <Feather name="chevron-right" size={16} color={TOKENS.colors.textMuted} />
        </Tocable>
      ) : null}
    </View>
  );

  return (
    <View style={[styles.contenedor, margenMaqueta]}>
      <FlatList
        ref={listaRef}
        testID="lista-nutricion"
        data={filasLista}
        keyExtractor={(item) => item.clave ?? String(item.id)}
        style={estiloScrollFocoWeb(altoFijoAbajo)}
        // Spec 293 (CA-7): hueco para las pestañas y la barra «Anotar comida».
        contentContainerStyle={{ paddingBottom: altoFijoAbajo + TOKENS.spacing.xl }}
        showsVerticalScrollIndicator={false}
        onScroll={alDesplazarLista}
        scrollEventThrottle={16}
        ListHeaderComponent={cabeceraLista}
        ListFooterComponent={pieLista}
        renderItem={({ item, index }) => {
          // La superficie continúa entre celdas para conservar la virtualización de los registros.
          const superficie = [styles.bloqueComidas, fondoTarjeta, index === filasLista.length - 1 && styles.finComidas];
          // Spec 293 (CA-5): encabezado de cada momento con su total y un «+» (no en «Otras», que no es un momento).
          if (item.encabezado) {
            const conAnadir = TIPOS_COMIDA.includes(item.momento);
            return (
              <View style={superficie}>
                <View style={styles.filaMomento}>
                  <Text style={[styles.tituloMomento, { color: item.vacio ? paleta.tintaSecundaria : paleta.tinta }]} accessibilityRole="header" aria-level={3}>
                    {item.vacio ? item.momento : `${item.momento} · ${item.kcal} kcal`}
                  </Text>
                  {conAnadir ? (
                    <Boton
                      variante="fantasma"
                      tamano="mediano"
                      icono="plus"
                      etiqueta={`Añadir a ${item.momento}`}
                      onPress={() => anadirAMomento(item.momento)}
                    />
                  ) : null}
                </View>
              </View>
            );
          }
          const foto = item.uriFoto || item.fotoUri;
          const tituloComida = item.nombre || item.descripcion || item.tipo;
          const prot = item.proteinas ?? item.macros?.proteinas ?? 0;
          const carb = item.carbohidratos ?? item.macros?.carbohidratos ?? 0;
          const gras = item.grasas ?? item.macros?.grasas ?? 0;
          // Spec 102: sin kcal ni macros, la tarjeta lo dice en vez de «P 0 g · … · 0 kcal».
          const sinCalorias = esSinCalorias({ calorias: item.calorias, proteinas: prot, carbohidratos: carb, grasas: gras });
          // Spec 312 (CA-8b): con calorías pero sin macros, «Sin macros» en vez de «P 0 · C 0 · G 0».
          const sinMacros = ![prot, carb, gras].some((v) => Number(v) > 0);
          // Solo el cuerpo es táctil: el botón «Borrar» queda fuera para no anidar botones (Spec 028).
          // Spec 051: editable en cualquier día de la tira.
          const CuerpoTarjeta = Tocable;
          const propsCuerpo = {
            accessibilityRole: 'button',
            accessibilityLabel: sinCalorias ? `Editar ${tituloComida}, sin calorías` : `Editar ${tituloComida}`,
            accessibilityHint: 'Abre el formulario para corregir nombre, tipo, calorías y macros',
            onPress: () => setModalManual({ visible: true, comida: item }),
          };

          return (
            <View style={[verPorMomento && styles.tarjetaComida, superficie]}>
              <View testID={`nutricion-fila-comida-${item.id}`} style={styles.filaTarjeta}>
                <CuerpoTarjeta style={[styles.cuerpoTarjetaComida, !verPorMomento && styles.cuerpoComidaCompacta]} {...propsCuerpo}>
                  {verPorMomento && foto ? (
                    <FotoPersistida uri={foto} style={styles.miniaturaComida} resizeMode="cover" />
                  ) : null}
                  <View style={styles.infoTarjetaComida}>
                    {/* Spec 305 (CA-8): un nombre largo ocupa hasta dos líneas y luego «…». */}
                    <Text style={[styles.descripcionComida, { color: paleta.tinta }]} numberOfLines={2} ellipsizeMode="tail">
                      {tituloComida}
                    </Text>
                    {verPorMomento || sinCalorias || sinMacros || Number(item.calorias) === 0 ? (
                      <Text style={styles.textoMacrosDesglose}>
                        {sinCalorias
                          ? 'Sin calorías'
                          : sinMacros
                          ? 'Sin macros'
                          : `P ${formatearDecimal(prot)} · C ${formatearDecimal(carb)} · G ${formatearDecimal(gras)}`}
                      </Text>
                    ) : null}
                  </View>
                  {sinCalorias ? null : (
                    <Text style={[styles.valorKcalComida, { color: paleta.tintaSecundaria }]}>
                      {`${formatearKcalMaqueta(item.calorias)}\u00A0`}<Text>kcal</Text>
                    </Text>
                  )}
                </CuerpoTarjeta>
                <BotonBorrar soloIcono que={tituloComida || 'comida'} onBorrar={() => borrarComida(item)} style={!verPorMomento && styles.borrarCompacto} />
              </View>

              {/* Spec 122 (M5): un plato de la lista lleva «aproximado» en vez de la nota de la IA. */}
              {esAproximado(item.detalles) ? (
                <Text style={styles.etiquetaAproximado}>aproximado</Text>
              ) : item.detalles && String(item.detalles).trim().length > 0 ? (
                <View style={styles.bloqueDetallesIA}>
                  <Text style={styles.etiquetaDetallesIA}>Nota de la IA</Text>
                  <Text style={styles.textoDetallesIA}>{String(item.detalles).trim()}</Text>
                </View>
              ) : null}
            </View>
          );
        }}
        ListEmptyComponent={
          comidasCargadas && !errorComidas && !esHoy ? (
            <EstadoVacio
              icono="pie-chart"
              frase={`Sin comidas este día. Pulsa «Anotar comida» para registrar una.`}
            />
          ) : null
        }
      />
      {!tecladoAbierto ? (
        <BarraAnotarComida
          maqueta={!sinComidasDia}
          onAnotar={mostrarGuia ? undefined : abrirHojaAnotar}
          onBuscar={abrirBuscar}
          deshabilitado={deshabilitarCaptura || errorComidas}
          onLayout={medirBarraAnotar}
        />
      ) : null}
      <BarraCompacta titulo="Nutrición" visible={compacta} accion={accionAjustes} />

      <HojaAnotarComida
        visible={hojaAnotarVisible}
        onCerrar={cerrarHojaAnotar}
        conFoto={hojaConFoto}
        tieneClave={tieneClave}
        foto={{ ...botonFoto, onPress: () => trasCerrarHoja(tomarFoto) }}
        galeria={{ ...botonGaleria, onPress: () => trasCerrarHoja(seleccionarDeGaleria) }}
        manual={{ ...manualHoja, onPress: () => trasCerrarHoja(abrirManualVacio) }}
        onIrAConfiguracion={() => trasCerrarHoja(() => onAbrirConfiguracion?.())}
      />

      <ModalComidaManual
        key={`manual-${modalManual.comida?.id ?? 'nueva'}-${modalManual.visible}`}
        visible={modalManual.visible}
        comidaInicial={modalManual.comida}
        tipoInicial={momentoSugerido}
        conIA={tieneClave === true}
        perfilUsuario={perfilUsuario}
        nombreInicial={modalManual.nombreInicial}
        calcularAlAbrir={Boolean(modalManual.calcular)}
        onCerrar={() => setModalManual({ visible: false, comida: null })}
        onGuardar={handleGuardarManual}
        onGuardarEnMisComidas={guardarComidaEnMisComidas}
      />

      <HojaBuscarPlato
        key={`buscar-${buscar.apertura}`}
        visible={buscar.visible}
        misComidas={misComidas}
        historial={historialPlatos}
        onCerrar={cerrarBuscar}
        onElegir={elegirPlato}
        onCalcularConIA={calcularPlatoConIA}
        onIrAConfiguracion={() => trasCerrarBuscar(() => onAbrirConfiguracion?.())}
        onCambioMisComidas={setMisComidas}
      />

      <ModalMetaNutricion
        key={`meta-${modalMetaVisible}`}
        visible={modalMetaVisible}
        // Spec 093: sin perfil real ni meta propia el editor abre vacío (no con el perfil por defecto).
        metaActiva={metaVisible}
        metaAutomatica={metaAutomatica}
        metaAguaGuardada={metaAgua.guardada}
        metaAguaAutomatica={metaAguaAutomaticaParaMostrar(perfilUsuario)}
        metaAguaCargada={metaAgua.cargada}
        onCerrar={() => setModalMetaVisible(false)}
        onGuardar={handleGuardarMeta}
        onRecalcular={recalcularDesdeEditor}
        perfilUsuario={perfilUsuario}
      />

      <ModalAnalisisComida
        key={`analisis-${aperturaAnalisis}`}
        visible={modalAnalisisVisible}
        fotoUri={borradorFoto?.uri}
        fotoBase64={borradorFoto?.base64}
        momentoSugerido={momentoSugerido}
        perfilUsuario={perfilUsuario}
        onCambiarFoto={cambiarFoto}
        onCerrar={handleCerrarModal}
        onGuardar={handleGuardarComidaDesdeModal}
      />

      <HojaAnadirReciente
        key={`reciente-${hojaReciente.apertura}`}
        visible={hojaReciente.visible}
        plato={hojaReciente.plato}
        momentoSugerido={hojaReciente.momento}
        conPorcion={Boolean(hojaReciente.conPorcion)}
        factorInicial={hojaReciente.factor}
        textoDia={
          hojaReciente.fecha && hojaReciente.fecha !== obtenerFechaLocal()
            ? ` · el ${etiquetaFechaConAnioSiOtro(hojaReciente.fecha, obtenerFechaLocal())}`
            : ''
        }
        onCancelar={cerrarHojaReciente}
        onAnadir={confirmarReciente}
      />
    </View>
  );
}

// Spec 041: estilos v2 (diseno.md §5 Nutrición).
const C = TOKENS.colors;
const T = TOKENS.typography;
const { barras, botones, pantalla, tarjeta, tipografia } = TOKENS.maqueta;

const styles = StyleSheet.create({
  contenedor: { flex: 1 },
  bloque: { marginBottom: TOKENS.layout.cardGap },
  resumenConGuia: { marginTop: tarjeta.separacion },
  // Spec 093: texto y «Completar perfil» cuando no hay meta que mostrar.
  bloqueSinMeta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: TOKENS.spacing.ms },
  enlaceSinMeta: { minHeight: TOKENS.touchTarget.minSize, minWidth: TOKENS.touchTarget.minSize, justifyContent: 'center' },
  textoEnlaceSinMeta: { ...T.callout, color: C.textSecondary, fontWeight: '600', textDecorationLine: 'underline' },
  // Spec 160 (CA-1): estado sin comidas del día.
  etiquetaSinComidas: { ...T.label, color: C.textSecondary },
  filaCalorias: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  tarjetaResumen: {
    marginTop: tarjeta.separacion,
    borderRadius: tarjeta.radio,
    padding: tarjeta.relleno,
  },
  filaTituloTarjeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: botones.separacionAcciones },
  tituloTarjeta: { ...T.callout, fontSize: tipografia.nutricion.textoTarjeta, fontWeight: '700', flexShrink: 1 },
  filaCifraKcal: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: TOKENS.spacing.xs,
    marginTop: tipografia.nutricion.margenCifra,
    minHeight: TOKENS.touchTarget.minSize,
    minWidth: TOKENS.touchTarget.minSize,
  },
  cifraKcal: { ...T.metricXL, fontSize: tipografia.cifra, lineHeight: tipografia.cifra * 1.05, fontVariant: [], letterSpacing: 0, flexShrink: 1 },
  unidadKcal: { ...T.callout, fontSize: tipografia.nutricion.textoTarjeta, fontVariant: ['tabular-nums'], flexShrink: 1 },
  reservaCifraKcal: { marginTop: tipografia.nutricion.margenCifra, minHeight: tipografia.cifra * 1.05 },
  enlaceMeta: {
    marginLeft: TOKENS.spacing.ms,
    minHeight: TOKENS.touchTarget.minSize,
    minWidth: TOKENS.touchTarget.minSize,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: botones.separacionEnlace,
  },
  enlaceMetaMaqueta: { marginVertical: (T.callout.lineHeight - TOKENS.touchTarget.minSize) / 2 },
  textoEnlaceMeta: { ...T.callout, fontWeight: '600', color: C.textPrimary },
  accionSinComidas: { minHeight: TOKENS.touchTarget.minSize, justifyContent: 'center', marginTop: TOKENS.spacing.xs },
  textoSinComidas: { ...T.headline, color: C.textPrimary },
  textoMetaKcal: { ...T.callout, color: C.textSecondary, marginTop: 2, fontVariant: ['tabular-nums'] },
  barraKcal: { marginTop: barras.margenSuperior },
  textoExceso: { ...T.caption, color: C.textSecondary, marginTop: TOKENS.spacing.xs },
  // Spec 144: nota «Consúltalo con tu médico» bajo los macros.
  textoConsultarMedico: { ...T.caption, color: C.textSecondary, marginTop: TOKENS.spacing.sm },
  lineaMacros: { flexDirection: 'row', gap: barras.separacionMacros, marginTop: barras.margenBloqueMacros },
  columnaMacro: { flex: 1, minWidth: 0 },
  nombreMacro: { ...T.callout, lineHeight: T.label.lineHeight, fontWeight: '700', flexShrink: 1 },
  filaCifraMacro: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: TOKENS.spacing.xs },
  barraMacro: { marginTop: barras.margenSuperiorMacro, marginBottom: barras.margenInferior },
  textoCifraMacro: { ...T.label, lineHeight: TOKENS.spacing.md, fontWeight: '400', fontVariant: ['tabular-nums'], flexShrink: 1 },
  infoMeta: { alignSelf: 'flex-end', marginTop: TOKENS.spacing.sm, marginBottom: -TOKENS.spacing.sm },
  textoMediaSemana: { ...T.caption, color: C.textSecondary, marginTop: TOKENS.spacing.md },
  // Spec 293 (CA-6): «aproximado» como texto, sin borde.
  etiquetaAproximado: { ...T.caption, color: C.textMuted, marginTop: TOKENS.spacing.xs },
  encabezadoSeccion: { marginTop: TOKENS.spacing.xs },
  pistaComidas: { ...T.caption, color: C.textSecondary, marginBottom: TOKENS.spacing.sm },
  scrollRecientes: { marginBottom: TOKENS.layout.cardGap },
  bloqueCopiar: { marginBottom: TOKENS.layout.cardGap },
  chipReciente: { maxWidth: 240 },
  // Spec 110: los chips pueden ocupar dos líneas; cada uno con su alto, sin estirar al resto.
  filaRecientes: { gap: TOKENS.spacing.sm, paddingRight: TOKENS.spacing.md, alignItems: 'flex-start' },
  // Spec 285: filas de lista (sin tarjeta) del apartado «Tus metas».
  pieMetas: { marginTop: TOKENS.spacing.lg },
  seccionRevision: { marginBottom: TOKENS.layout.sectionGap },
  filaMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.sm,
    minHeight: TOKENS.touchTarget.minSize,
    paddingVertical: TOKENS.spacing.sm,
  },
  cuerpoFilaMeta: { flex: 1, minWidth: 0 },
  tituloFilaMeta: { ...T.callout, fontWeight: '600', color: C.textPrimary },
  textoFilaMeta: { ...T.callout, color: C.textSecondary, fontVariant: ['tabular-nums'] },
  subtextoFilaMeta: { ...T.caption, color: C.textSecondary },
  bloqueComidas: { paddingHorizontal: tarjeta.relleno },
  inicioComidas: { marginTop: tarjeta.separacion, paddingTop: tarjeta.relleno, borderTopLeftRadius: tarjeta.radio, borderTopRightRadius: tarjeta.radio },
  finComidas: { paddingBottom: tarjeta.relleno, borderBottomLeftRadius: tarjeta.radio, borderBottomRightRadius: tarjeta.radio },
  filaMomento: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: TOKENS.spacing.sm },
  tituloMomento: { ...T.callout, fontWeight: '600', flexShrink: 1, fontVariant: ['tabular-nums'] },
  tarjetaComida: { paddingTop: TOKENS.spacing.xs },
  filaTarjeta: { flexDirection: 'row', alignItems: 'center', gap: TOKENS.spacing.sm },
  cuerpoTarjetaComida: {
    flex: 1,
    minWidth: TOKENS.touchTarget.minSize,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TOKENS.touchTarget.minSize,
  },
  cuerpoComidaCompacta: { alignItems: 'flex-start', paddingTop: TOKENS.spacing.xs },
  borrarCompacto: { justifyContent: 'flex-start', paddingTop: TOKENS.spacing.xs },
  miniaturaComida: {
    width: 52,
    height: 52,
    borderRadius: TOKENS.radii.md,
    marginRight: TOKENS.spacing.ms,
    backgroundColor: C.surfaceElevated,
  },
  infoTarjetaComida: { flex: 1, minWidth: 0 },
  descripcionComida: { ...T.callout, fontSize: tipografia.nutricion.textoTarjeta, lineHeight: T.label.lineHeight },
  textoMacrosDesglose: { ...T.caption, color: C.textSecondary, marginTop: 2, fontVariant: ['tabular-nums'] },
  valorKcalComida: { ...T.label, fontWeight: '400', fontVariant: ['tabular-nums'], marginLeft: TOKENS.spacing.sm },
  bloqueDetallesIA: { marginTop: TOKENS.spacing.sm, paddingLeft: TOKENS.spacing.md },
  etiquetaDetallesIA: { ...T.label, color: C.textMuted, marginBottom: 4 },
  textoDetallesIA: { ...T.callout, color: C.textSecondary },
});
