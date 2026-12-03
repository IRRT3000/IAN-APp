import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Dimensions,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import ModalAccesible from './ModalAccesible';
import { Text, TextInput } from './base/Texto';
import { Feather } from '@expo/vector-icons';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import * as Clipboard from 'expo-clipboard';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import {
  cargarApiKeyGemini,
  eliminarApiKeyGemini,
  guardarApiKeyGemini,
  esFormatoApiKeyValido,
} from '../services/apiKeyStorage';
import {
  PERFIL_USUARIO_BASE,
  calcularEdadExacta,
  calcularTiempoEntrenando,
} from '../services/storage';
import { validarApiKeyGemini } from '../services/gemini';
import { recargarMetaCuenta, recargarMetaSemanal } from '../services/preferenciaMetaSemanal';
import { recargarAreas } from '../services/preferenciaAreas';
import { recargarPestanas } from '../services/preferenciaPestanas';
import { cargarAnotarRPE, guardarAnotarRPE } from '../services/preferenciaRPE';
import { cargarHapticos, guardarHapticos, hapticosActivos } from '../services/preferenciaHapticos';
import { mostrarAlerta } from '../utils/alertUtils';
import {
  vibrarConfirmacionBorrado,
  vibrarEjercicioCompletado,
  vibrarError,
  vibrarInicioPresionBorrado,
  vibrarToqueLigero,
} from '../services/haptics';
import { TOKENS } from '../theme/tokens';
import { useSafeInsets } from '../utils/useSafeInsets';
import { anunciar } from '../utils/accesibilidad';
import {
  establecerSonidosActivos,
  cargarPreferenciaSonidos,
  obtenerSonidosActivos,
  reproducirSonido,
} from '../services/sonidos';
import SeccionRespaldo from './SeccionRespaldo';
import HojaGlosario, { BotonGlosario } from './base/HojaGlosario';
import SeccionRecordatorios from './configuracion/SeccionRecordatorios';
import SeccionRecordatoriosHabito from './configuracion/SeccionRecordatoriosHabito';
import { avisosWebDisponibles } from '../services/notificacionesWeb';
import SeccionPantalla from './configuracion/SeccionPantalla';
import SeccionBorrarDatos from './configuracion/SeccionBorrarDatos';
import SeccionInforme from './configuracion/SeccionInforme';
import SeccionAreasDia from './configuracion/SeccionAreasDia';
import { InterruptorFila, Pulsable, Tocable } from './base';
import { cargarPreferenciasPantalla } from '../services/preferenciasPantalla';
import { usePreferenciaMovimiento } from '../utils/movimiento';
import EncabezadoSeccion from './base/EncabezadoSeccion';
import { perfilCompleto } from '../utils/useMetaNutricionActiva';
import { hayPesoRegistrado, pesoActualConocido } from '../utils/pesoActual';
import { formatearDecimal } from '../utils/formatoNumero';
import { etiquetaObjetivo } from '../utils/textosObjetivo';

// Spec 058: en la web la clave se guarda en el navegador sin cifrar (apiKeyStorage); los textos no deben decir lo contrario.
const ES_WEB = Platform.OS === 'web';
// Spec 262 (CA-3): en la web la clave vive en el navegador.
export const TEXTO_CLAVE_GUARDADA = ES_WEB
  ? 'Clave validada y guardada en este navegador.'
  : 'Clave validada y guardada en el almacenamiento seguro de tu teléfono.';
// Spec 137 (W3): duración del cierre animado del panel (deslizamiento y fundido del fondo).
const DURACION_CIERRE_MS = 200;

export default function PanelConfiguracionLateral({
  visible,
  onCerrar,
  perfilUsuario = null,
  onEditarPerfil,
  onAbrirOnboardingPerfil,
  onAbrirEdicionPerfil,
  onDatosRestaurados,
  onRecalcularMetas,
  // Spec 093: sin alta completa, «Completar perfil» abre el alta completa.
  onCompletarPerfil,
  horaRecordatorioAutomatica,
  onCambioRecordatorios,
  // Spec 103: 'gemini' abre la sección de la clave desplegada y desplaza la lista hasta ella.
  seccionInicial = null,
  // Spec 103: tras «Borrar todos los datos» (con éxito o no), App vuelve a leerlo todo.
  onDatosBorrados,
  // Spec 106 (RF-5): los registros de Físico, para mostrar el mismo peso que la celda de Físico.
  // Sin valor por defecto `= []`: con él, React Compiler deja de memorizar el componente (lint).
  cambiosFisicos,
}) {
  const insets = useSafeInsets();
  const { reducir } = usePreferenciaMovimiento();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  // Spec 046: en Android (edge-to-edge) la ventana del Modal no incluye la barra de navegación; en web
  // e iOS la pantalla puede ser más alta que lo visible, así que allí se usa la ventana.
  const altoPantalla = Platform.OS === 'android' ? Dimensions.get('screen').height : windowHeight;
  // Spec 046: pantalla completa (antes un panel del 85 % del ancho, máximo 380).
  const ANCHO_DRAWER = windowWidth;

  const [montado, setMontado] = useState(visible);
  // Spec 024 (RF-5): interruptor de sonidos de la interfaz.
  // null = sin cambio local: se lee del servicio en cada render, porque la preferencia guardada
  // puede cargarse después de montar el panel.
  const [sonidosActivosUI, setSonidosActivosUI] = useState(null);
  // Spec 087: sube al restaurar un respaldo para que el recordatorio se relea.
  const [versionRecordatoriosUI, setVersionRecordatoriosUI] = useState(0);
  const sonidosActivos = sonidosActivosUI ?? obtenerSonidosActivos();
  const alternarSonidos = async (valor) => {
    setSonidosActivosUI(valor);
    await establecerSonidosActivos(valor);
    if (valor) reproducirSonido('toque');
  };
  // Spec 075: «Vibraciones» apaga todos los hápticos de la app.
  const [hapticosUI, setHapticosUI] = useState(null);
  // Spec 114 (RF-6): «¿Qué significa?» en la sección Ayuda, con su propia hoja.
  const [glosarioVisible, setGlosarioVisible] = useState(false);
  // Spec 121 (RF-5): término al que se desplaza la hoja (el «¿Qué significa?» del RPE abre en «RPE»).
  const [glosarioEnfoque, setGlosarioEnfoque] = useState(null);
  // Spec 121 (RF-5): «Anotar esfuerzo (RPE)», apagado por defecto; se relee al abrir el panel.
  const [anotarRPE, setAnotarRPE] = useState(false);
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
  const alternarAnotarRPE = async (valor) => {
    setAnotarRPE(valor);
    try {
      await guardarAnotarRPE(valor);
    } catch {
      setAnotarRPE(!valor);
      mostrarAlerta('No se pudo guardar', 'Inténtalo de nuevo en un momento.');
    }
  };
  // Si el padre se cierra con el glosario abierto, no debe reaparecer al reabrirlo (ajuste durante el render).
  const [visibleAnterior, setVisibleAnterior] = useState(visible);
  if (visible !== visibleAnterior) {
    setVisibleAnterior(visible);
    if (!visible) setGlosarioVisible(false);
  }
  const vibracionesActivas = hapticosUI ?? hapticosActivos();
  const alternarVibraciones = async (valor) => {
    setHapticosUI(valor);
    try {
      await guardarHapticos(valor);
      if (valor) vibrarToqueLigero();
    } catch {
      setHapticosUI(!valor);
      mostrarAlerta('No se pudo guardar', 'Inténtalo de nuevo en un momento.');
    }
  };
  const [claveInput, setClaveInput] = useState('');
  const [finClaveGuardada, setFinClaveGuardada] = useState(null);
  const textoPegadoRef = useRef(null);
  const [mostrarClave, setMostrarClave] = useState(false);
  const [inputEnfocado, setInputEnfocado] = useState(false);
  const [validando, setValidando] = useState(false);
  const [mensajeEstado, setMensajeEstado] = useState(null);
  // Spec 103 (RF-5): la sección de Gemini se pliega en cada apertura (salvo si se abre para ella).
  const [geminiAbierta, setGeminiAbierta] = useState(seccionInicial === 'gemini');
  // Spec 251: «Más opciones» empieza plegado en cada apertura.
  const [masOpciones, setMasOpciones] = useState(false);
  const scrollRef = useRef(null);
  const desplazarAGeminiRef = useRef(false);

  const cerrandoRef = useRef(false);
  const translateX = useSharedValue(ANCHO_DRAWER);
  const opacityBackdrop = useSharedValue(0);

  const cargarEstadoClave = useCallback(async () => {
    const clave = await cargarApiKeyGemini();
    setFinClaveGuardada(clave ? clave.slice(-4) : null);
    setClaveInput('');
    setMostrarClave(false);
    textoPegadoRef.current = null;
    setMensajeEstado(null);
  }, []);

  const finalizarCierre = useCallback(() => {
    cerrandoRef.current = false;
    setMontado(false);
    if (typeof onCerrar === 'function') {
      onCerrar();
    }
  }, [onCerrar]);

  const cerrarDrawer = useCallback(() => {
    if (cerrandoRef.current) return;
    cerrandoRef.current = true;

    // Spec 103: sin animaciones el cierre no espera al callback del resorte.
    if (reducir) {
      opacityBackdrop.set(0);
      translateX.set(ANCHO_DRAWER);
      finalizarCierre();
      return;
    }

    // Spec 137 (W3): el cierre dura 200 ms (antes un resorte que tardaba ~850 ms en asentarse). Mientras el
    // modal sigue montado, #root está inerte y el fondo invisible se comía los toques en las pestañas.
    // eslint-disable-next-line react-hooks/immutability -- spec futura
    opacityBackdrop.value = withTiming(0, { duration: DURACION_CIERRE_MS });
    // eslint-disable-next-line react-hooks/immutability -- spec futura
    translateX.value = withTiming(
      ANCHO_DRAWER,
      { duration: DURACION_CIERRE_MS },
      (finished) => {
        if (finished) {
          runOnJS(finalizarCierre)();
        }
      }
    );
  }, [ANCHO_DRAWER, translateX, opacityBackdrop, finalizarCierre, reducir]);

  useEffect(() => {
    if (!visible) return;
    const suscripcion = AppState.addEventListener('change', (siguienteEstado) => {
      if (siguienteEstado !== 'active') {
        setMostrarClave(false);
      }
    });
    return () => {
      suscripcion.remove();
    };
  }, [visible]);

  useEffect(() => {
    if (visible) {
      cerrandoRef.current = false;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- spec futura
      setMontado(true);
      cargarEstadoClave();
      // eslint-disable-next-line react-hooks/immutability -- spec futura
      translateX.value = ANCHO_DRAWER;
      // eslint-disable-next-line react-hooks/immutability -- spec futura
      opacityBackdrop.value = 0;
      // Spec 157 (CA-1): apertura en ~260 ms (antes damping 20 / stiffness 140, ~320 ms).
      translateX.value = withSpring(0, {
        damping: 25,
        stiffness: 220,
        mass: 0.8,
      });
      opacityBackdrop.value = withTiming(0.72, { duration: 240 });
    } else if (montado && !cerrandoRef.current) {
      cerrarDrawer();
    }
  }, [visible, montado, cargarEstadoClave, cerrarDrawer, translateX, opacityBackdrop, ANCHO_DRAWER]);

  // Spec 103 (RF-5): en cada apertura (paso de cerrado a abierto) Gemini empieza plegada, salvo que
  // se abra para ella. `seccionInicial` solo cuenta al abrir.
  const visibleAnteriorRef = useRef(false);
  useEffect(() => {
    if (visible && !visibleAnteriorRef.current) {
      setGeminiAbierta(seccionInicial === 'gemini');
      desplazarAGeminiRef.current = seccionInicial === 'gemini';
      setMasOpciones(false);
    }
    visibleAnteriorRef.current = visible;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // Gesto Pan swipe a la derecha en UI Thread
  const gestoSwipe = Gesture.Pan()
    .cancelsTouchesInView(false)
    .activeOffsetX(25)
    .failOffsetY([-15, 15])
    .onUpdate((event) => {
      if (event.translationX > 0) {
        // eslint-disable-next-line react-hooks/immutability -- spec futura
        translateX.value = event.translationX;
        const progreso = Math.max(0, 1 - event.translationX / ANCHO_DRAWER);
        // eslint-disable-next-line react-hooks/immutability -- spec futura
        opacityBackdrop.value = progreso * 0.72;
      }
    })
    // eslint-disable-next-line react-hooks/refs -- spec futura
    .onEnd((event) => {
      if (event.translationX > ANCHO_DRAWER * 0.25 || event.velocityX > 600) {
        runOnJS(cerrarDrawer)();
      } else {
        // eslint-disable-next-line react-hooks/immutability -- spec futura
        translateX.value = withSpring(0, { damping: 25, stiffness: 220, mass: 0.8 });
        // eslint-disable-next-line react-hooks/immutability -- spec futura
        opacityBackdrop.value = withTiming(0.72, { duration: 150 });
      }
    });

  const estiloAnimadoDrawer = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const estiloAnimadoBackdrop = useAnimatedStyle(() => ({
    opacity: opacityBackdrop.value,
  }));

  const handleProbarYGuardar = async () => {
    const claveLimpia = claveInput.trim();
    if (!claveLimpia) {
      if (finClaveGuardada) {
        setMensajeEstado({
          tipo: 'info',
          texto:
            'Ya tienes una clave guardada. Pega una clave nueva solo si quieres reemplazarla.',
        });
        return;
      }
      setMensajeEstado({
        tipo: 'error',
        texto: 'Pega tu clave de Gemini antes de guardar.',
      });
      return;
    }

    setValidando(true);
    setMensajeEstado(null);
    vibrarInicioPresionBorrado();

    const resultado = await validarApiKeyGemini(claveLimpia);
    setValidando(false);

    if (resultado.valida) {
      const guardado = await guardarApiKeyGemini(claveLimpia);
      if (guardado) {
        setFinClaveGuardada(claveLimpia.slice(-4));
        setClaveInput('');
        setMostrarClave(false);
        if (textoPegadoRef.current === claveLimpia) {
          try {
            await Clipboard.setStringAsync('');
          } catch {}
        }
        textoPegadoRef.current = null;
        setMensajeEstado({
          tipo: 'exito',
          texto: TEXTO_CLAVE_GUARDADA,
        });
        vibrarEjercicioCompletado();
        anunciar('Clave de Gemini guardada');
        reproducirSonido('exito');
      } else {
        setMensajeEstado({
          tipo: 'error',
          texto: 'No se pudo guardar la clave en el almacenamiento seguro del dispositivo.',
        });
      }
    } else {
      setMensajeEstado({
        tipo: 'error',
        texto: resultado.error || 'La clave ingresada no es válida.',
      });
      vibrarError();
      reproducirSonido('error');
    }
  };

  const handleEliminarClave = () => {
    mostrarAlerta(
      'Eliminar clave',
      `¿Eliminar tu clave de Gemini de este ${ES_WEB ? 'navegador' : 'teléfono'}? Para volver a analizar fotos tendrás que pegarla otra vez.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            const eliminado = await eliminarApiKeyGemini();
            if (!eliminado) {
              await cargarEstadoClave();
              setMensajeEstado({
                tipo: 'error',
                texto: 'No se pudo eliminar la clave por completo. Intenta de nuevo.',
              });
              return;
            }
            setFinClaveGuardada(null);
            setClaveInput('');
            setMostrarClave(false);
            textoPegadoRef.current = null;
            setMensajeEstado({
              tipo: 'info',
              texto: 'Clave eliminada del dispositivo.',
            });
            vibrarConfirmacionBorrado();
            reproducirSonido('borrado');
          },
        },
      ]
    );
  };

  const handlePegarPortapapeles = async () => {
    try {
      const textoPegado = await Clipboard.getStringAsync();
      const limpio = typeof textoPegado === 'string' ? textoPegado.trim() : '';

      if (limpio && esFormatoApiKeyValido(limpio)) {
        setClaveInput(limpio);
        textoPegadoRef.current = limpio;
        setMensajeEstado({
          tipo: 'info',
          texto: 'Texto pegado desde el portapapeles.',
        });
        vibrarInicioPresionBorrado();
      } else {
        mostrarAlerta(
          'Portapapeles',
          'El portapapeles no contiene una clave con formato válido.'
        );
      }
    } catch {
      mostrarAlerta(
        'Portapapeles',
        'No se pudo acceder al portapapeles en este dispositivo.'
      );
    }
  };

  const handleAbrirGoogleAIStudio = async () => {
    try {
      await Linking.openURL('https://aistudio.google.com/app/apikey');
    } catch {
      mostrarAlerta(
        'Enlace externo',
        'No se pudo abrir el navegador para acceder a Google AI Studio.'
      );
    }
  };

  // Crédito obligatorio de la licencia free tier de RepDB (Spec 014, CA-10)
  const handleAbrirRepDB = async () => {
    try {
      await Linking.openURL('https://repdb.co');
    } catch {
      mostrarAlerta('Enlace externo', 'No se pudo abrir el navegador para acceder a RepDB.');
    }
  };

  if (!montado) {
    return null;
  }

  const tieneClaveConfigurada = Boolean(finClaveGuardada);
  const mascaraClave = tieneClaveConfigurada
    ? `••••••••${finClaveGuardada}`
    : '';

  const perfilActivo = perfilUsuario || PERFIL_USUARIO_BASE;
  // Spec 093 (RF-4): sin alta completa no se muestran los datos del perfil por defecto.
  const perfilReal = perfilCompleto(perfilActivo);
  const completarPerfilDisponible = !perfilReal && typeof onCompletarPerfil === 'function';
  const nombrePasaporte = String(perfilActivo?.nombre || '').trim() || 'Atleta';
  const sexoPasaporte = perfilActivo?.sexo || PERFIL_USUARIO_BASE.sexo;
  const alturaPasaporte =
    Number(perfilActivo?.alturaCm) || PERFIL_USUARIO_BASE.alturaCm;
  // Spec 106 (RF-5): el mismo peso que Físico y la gráfica; null pinta «—».
  const pesoActualPasaporte = pesoActualConocido(cambiosFisicos, perfilActivo, { perfilReal });
  const pieRegistrado = hayPesoRegistrado(cambiosFisicos);
  const piePesoPasaporte =
    pesoActualPasaporte === null ? '' : pieRegistrado ? 'Último registro' : 'Del perfil';
  const objetivoPasaporte =
    perfilActivo?.objetivo || PERFIL_USUARIO_BASE.objetivo;
  const edadPasaporte = calcularEdadExacta(
    new Date(),
    perfilActivo?.fechaNacimiento || PERFIL_USUARIO_BASE.fechaNacimiento
  );
  const tiempoEntrenoPasaporte = calcularTiempoEntrenando(
    new Date(),
    perfilActivo?.fechaInicioEntreno || PERFIL_USUARIO_BASE.fechaInicioEntreno
  );

  // Spec 103: al abrir desde «Ir a Configuración» de Nutrición, la lista baja hasta Gemini una vez.
  const alMedirGemini = (evento) => {
    if (!desplazarAGeminiRef.current) return;
    const y = evento?.nativeEvent?.layout?.y;
    if (typeof y !== 'number') return;
    desplazarAGeminiRef.current = false;
    scrollRef.current?.scrollTo?.({ y, animated: !reducir });
  };

  const alBorrarDatos = () => {
    setSonidosActivosUI(null);
    setHapticosUI(null);
    setGeminiAbierta(false);
    cerrarDrawer();
    onDatosBorrados?.();
  };

  const handleRecalibrarPasaporte = () => {
    vibrarInicioPresionBorrado();
    const callbackEdicion =
      onEditarPerfil || onAbrirOnboardingPerfil || onAbrirEdicionPerfil;
    if (typeof callbackEdicion === 'function') {
      callbackEdicion();
    } else {
      cerrarDrawer();
    }
  };

  return (
    <ModalAccesible
      visible={montado}
      transparent
      statusBarTranslucent
      animationType="none"
      onRequestClose={cerrarDrawer}
      cerrarConEscape
    >
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View style={StyleSheet.absoluteFillObject} pointerEvents="box-none">
          {/* 1. Backdrop Oscuro con Fade */}
          <Animated.View style={[styles.backdrop, estiloAnimadoBackdrop]}>
            <Pressable
              accessibilityRole="button"
              style={StyleSheet.absoluteFillObject}
              onPress={cerrarDrawer}
              accessibilityLabel="Cerrar panel de configuración"
            />
          </Animated.View>

          {/* 2. Drawer Lateral Desplegable con Físicas de Resorte */}
          <GestureDetector gesture={gestoSwipe}>
            <Animated.View
              style={[
                styles.drawerContenedor,
                {
                  width: ANCHO_DRAWER,
                  // Spec 046: altura de la pantalla entera (no de la ventana) para cubrir también la barra de navegación.
                  height: altoPantalla,
                  paddingTop: insets.headerPaddingTop,
                },
                estiloAnimadoDrawer,
              ]}
            >
              {/* Cabecera del Panel */}
              <View style={styles.cabeceraDrawer}>
                <Tocable
                  accessibilityRole="button" accessibilityLabel="Cerrar configuración"
                  style={styles.botonCerrar}
                  onPress={cerrarDrawer}
                >
                  <Feather name="arrow-left" size={20} color={TOKENS.colors.textPrimary} />
                </Tocable>
                <Text style={styles.tituloDrawer} accessibilityRole="header" aria-level={2}>Configuración</Text>
              </View>

              <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              >
                <ScrollView
                  ref={scrollRef}
                  style={styles.cuerpoScroll}
                  contentContainerStyle={[
                    styles.cuerpoScrollContenido,
                    { paddingBottom: insets.bottom + 40 },
                  ]}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  {/* Tarjeta Pasaporte Biométrico (Spec 010) */}
                  <EncabezadoSeccion etiqueta="Perfil" />
                  <View style={styles.tarjetaPasaporte}>
                    <View style={styles.filaPasaporteHeader}>
                      <View style={styles.iconoPasaporteCirculo}>
                        <Feather
                          name="user"
                          size={14}
                          color={TOKENS.colors.textPrimary}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.etiquetaPasaporteDrawer}>
                          Tu perfil
                        </Text>
                        <Text
                          style={styles.nombrePasaporteDrawer}
                          numberOfLines={2} // Spec 054: a 130 % el nombre no se corta en una línea
                        >
                          {perfilReal ? `${nombrePasaporte} · ${sexoPasaporte}` : nombrePasaporte}
                        </Text>
                      </View>
                      <View style={styles.badgeObjetivoPasaporte}>
                        {/* Spec 131: con el alta saltada no hay objetivo elegido; «—» como el resto (Spec 093). */}
                        <Text
                          style={styles.textoBadgeObjetivoPasaporte}
                          numberOfLines={1}
                          accessibilityLabel={perfilReal ? undefined : 'Objetivo: sin dato'}
                        >
                          {perfilReal ? String(etiquetaObjetivo(objetivoPasaporte)) : '—'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.gridMetricasPasaporte}>
                      <View
                        style={styles.celdaMetricaPasaporte}
                        // Spec 093: el «—» se lee como «sin dato».
                        accessible={!perfilReal}
                        accessibilityLabel={perfilReal ? undefined : 'Estatura: sin dato'}
                      >
                        <Text style={styles.valorMetricaPasaporte}>
                          {perfilReal ? `${alturaPasaporte} cm` : '—'}
                        </Text>
                        <Text style={styles.etiquetaMetricaPasaporte}>
                          Estatura
                        </Text>
                      </View>
                      <View style={styles.divisorVerticalPasaporte} />
                      <View
                        style={styles.celdaMetricaPasaporte}
                        // Spec 093: el «—» se lee como «sin dato». Spec 106 (I1): depende del peso, no del perfil.
                        accessible
                        accessibilityLabel={
                          pesoActualPasaporte === null
                            ? 'Peso: sin dato'
                            : `Peso: ${formatearDecimal(pesoActualPasaporte)} kilos, ${piePesoPasaporte.toLowerCase()}`
                        }
                      >
                        <Text style={styles.valorMetricaPasaporte}>
                          {pesoActualPasaporte === null ? '—' : `${formatearDecimal(pesoActualPasaporte)} kg`}
                        </Text>
                        <Text style={styles.etiquetaMetricaPasaporte}>
                          Peso
                        </Text>
                        {piePesoPasaporte ? (
                          <Text style={styles.etiquetaMetricaPasaporte}>{piePesoPasaporte}</Text>
                        ) : null}
                      </View>
                      <View style={styles.divisorVerticalPasaporte} />
                      <View
                        style={styles.celdaMetricaPasaporte}
                        // Spec 093: el «—» se lee como «sin dato».
                        accessible={!perfilReal}
                        accessibilityLabel={perfilReal ? undefined : 'Edad: sin dato'}
                      >
                        <Text style={styles.valorMetricaPasaporte}>
                          {perfilReal ? edadPasaporte.texto : '—'}
                        </Text>
                        <Text style={styles.etiquetaMetricaPasaporte}>
                          Edad
                        </Text>
                      </View>
                    </View>

                    <Text
                      style={styles.subtextoExperienciaPasaporte}
                      accessibilityLabel={perfilReal ? undefined : 'Experiencia entrenando: sin dato'}
                    >
                      {perfilReal
                        ? textoExperiencia(tiempoEntrenoPasaporte)
                        : 'Experiencia entrenando: —'}
                    </Text>

                    {completarPerfilDisponible ? (
                      <Tocable
                        accessibilityRole="button"
                        accessibilityLabel="Completar perfil"
                        style={styles.botonRecalibrarPasaporte}
                        onPress={() => {
                          vibrarInicioPresionBorrado();
                          onCompletarPerfil();
                        }}
                      >
                        <Feather
                          name="user-plus"
                          size={14}
                          color={TOKENS.colors.textPrimary}
                          style={{ marginRight: 8 }}
                        />
                        <Text style={styles.textoBotonRecalibrarPasaporte}>
                          Completar perfil
                        </Text>
                      </Tocable>
                    ) : (
                    <Tocable
                      accessibilityRole="button" accessibilityLabel="Editar perfil"
                      style={styles.botonRecalibrarPasaporte}
                      onPress={handleRecalibrarPasaporte}
                    >
                      <Feather
                        name="sliders"
                        size={14}
                        color={TOKENS.colors.textPrimary}
                        style={{ marginRight: 8 }}
                      />
                      <Text style={styles.textoBotonRecalibrarPasaporte}>
                        Editar perfil
                      </Text>
                    </Tocable>
                    )}

                    {/* Spec 069: recalcular calorías, macros y agua con las preguntas de metas. */}
                    {typeof onRecalcularMetas === 'function' && !completarPerfilDisponible ? (
                      <Tocable
                        accessibilityRole="button"
                        accessibilityLabel="Recalcular mis metas"
                        style={[styles.botonRecalibrarPasaporte, styles.botonRecalcularMetas]}
                        onPress={() => {
                          vibrarInicioPresionBorrado();
                          onRecalcularMetas();
                        }}
                      >
                        <Feather name="target" size={14} color={TOKENS.colors.textPrimary} style={{ marginRight: 8 }} />
                        <Text style={styles.textoBotonRecalibrarPasaporte}>Recalcular mis metas</Text>
                      </Tocable>
                    ) : null}
                  </View>

                  {/* Spec 103: tamaño de texto y «Quitar animaciones» */}
                  <EncabezadoSeccion etiqueta="Pantalla" style={styles.encabezadoSeccionV2} />
                  <SeccionPantalla />

                  {/* Spec 123: qué áreas cuentan en Inicio, el mapa y la meta semanal. */}
                  <EncabezadoSeccion etiqueta="Qué cuenta en tu día" style={styles.encabezadoSeccionV2} />
                  <SeccionAreasDia />

                  {/* Spec 087: recordatorio diario local. Spec 143: en la web, solo si el navegador tiene avisos.
                      Spec 118: los de cada hábito se ven también en la web (sin avisos, con la nota y los
                      controles desactivados). */}
                  <EncabezadoSeccion etiqueta="Recordatorios" style={styles.encabezadoSeccionV2} />
                  {!ES_WEB || avisosWebDisponibles() ? (
                    <SeccionRecordatorios
                      horaAutomatica={horaRecordatorioAutomatica}
                      onCambio={onCambioRecordatorios}
                      version={versionRecordatoriosUI}
                    />
                  ) : null}
                  <SeccionRecordatoriosHabito onCambio={onCambioRecordatorios} version={versionRecordatoriosUI} />

                  {/* Spec 103 (RF-5): la sección de Gemini, plegada por defecto */}
                  <View onLayout={alMedirGemini} style={styles.encabezadoSeccionV2}>
                    <Pulsable
                      accessibilityRole="button"
                      accessibilityLabel={`Clave de Gemini. Análisis de fotos y consejos con IA. ${tieneClaveConfigurada ? 'Clave guardada' : 'Sin clave'}`}
                      aria-expanded={geminiAbierta}
                      onPress={() => setGeminiAbierta((v) => !v)}
                      style={styles.cabeceraGemini}
                    >
                      <View style={styles.textosCabeceraGemini}>
                        <Text style={styles.tituloCabeceraGemini}>Clave de Gemini</Text>
                        <Text style={styles.resumenCabeceraGemini}>Análisis de fotos y consejos con IA</Text>
                        <Text style={styles.estadoCabeceraGemini}>
                          {tieneClaveConfigurada ? 'Clave guardada' : 'Sin clave'}
                        </Text>
                      </View>
                      <Feather
                        name="chevron-down"
                        size={20}
                        color={TOKENS.colors.textSecondary}
                        style={geminiAbierta ? styles.chevronAbierto : null}
                      />
                    </Pulsable>
                  </View>
                  {geminiAbierta ? (
                  <>
                  {/* Tarjeta de Estado de Conexión (Halo LED concéntrico + BYOK) */}
                  <View style={styles.tarjetaEstado}>
                    <View style={styles.filaEstadoEncabezado}>
                      <View
                        style={[
                          styles.haloLed,
                          tieneClaveConfigurada
                            ? styles.haloLedConectado
                            : styles.haloLedDesconectado,
                        ]}
                      >
                        <View
                          style={[
                            styles.puntoConexion,
                            tieneClaveConfigurada
                              ? styles.puntoConectado
                              : styles.puntoDesconectado,
                          ]}
                        />
                      </View>
                      <Text style={styles.textoTituloEstado}>
                        {tieneClaveConfigurada ? 'Clave conectada' : 'Sin clave'}
                      </Text>
                      <View style={styles.badgeByok}>
                        <Text style={styles.textoBadgeByok}>Personal</Text>
                      </View>
                    </View>

                    {/* Cápsula de Seguridad Keystore */}
                    {tieneClaveConfigurada ? (
                      <View style={styles.capsulaMascaraClave}>
                        <Feather
                          name="lock"
                          size={13}
                          color={TOKENS.colors.accent}
                          style={{ marginRight: TOKENS.spacing.sm }}
                        />
                        <Text style={styles.textoMascaraClave}>{mascaraClave}</Text>
                        <View style={styles.microBadgeKeystore}>
                          <Text style={styles.textoMicroBadgeKeystore}>{ES_WEB ? 'En este navegador' : 'Cifrada'}</Text>
                        </View>
                      </View>
                    ) : null}

                    <Text style={styles.descripcionEstado}>
                      {tieneClaveConfigurada
                        ? (ES_WEB ? 'Tu clave está guardada en este navegador.' : 'Tu clave está guardada en este teléfono.') + ' Los análisis por foto usan tu cuota de Google.'
                        : 'Activa la IA gratis: toca «Obtener clave gratis en AI Studio», copia la clave y pégala aquí. Sirve para analizar comidas por foto y comparar tus fotos de progreso.'}
                    </Text>
                  </View>

                  {/* Formulario de Configuración de Clave (Security Input Suite) */}
                  <View style={styles.seccionFormulario}>
                    <Text style={styles.etiquetaCampo}>Clave de Gemini</Text>

                    <View
                      style={[
                        styles.cajaInputClave,
                        inputEnfocado && styles.cajaInputClaveEnfocada,
                      ]}
                    >
                      <Feather
                        name="key"
                        size={15}
                        color={
                          inputEnfocado
                            ? TOKENS.colors.textPrimary
                            : TOKENS.colors.textMuted
                        }
                        style={styles.iconoPrefijoInput}
                      />

                      <TextInput
                        accessibilityLabel="Clave de Gemini"
                        style={styles.inputTexto}
                        value={claveInput}
                        onChangeText={(texto) => {
                          setClaveInput(texto);
                          setMensajeEstado(null);
                        }}
                        onFocus={() => setInputEnfocado(true)}
                        onBlur={() => setInputEnfocado(false)}
                        placeholder={
                          finClaveGuardada
                            ? 'Pega una clave nueva para reemplazarla'
                            : 'Pega aquí tu clave de Google AI Studio'
                        }
                        placeholderTextColor={TOKENS.colors.textMuted}
                        secureTextEntry={!mostrarClave}
                        autoCapitalize="none"
                        autoCorrect={false}
                        autoComplete="off"
                        importantForAutofill="no"
                        textContentType="none"
                        spellCheck={false}
                        keyboardType={
                          Platform.OS === 'android' && mostrarClave
                            ? 'visible-password'
                            : 'default'
                        }
                        selectTextOnFocus
                      />

                      <View style={styles.grupoBotonesInput}>
                        <Tocable
                          accessibilityRole="button"
                          style={styles.botonIconoInput}
                          onPress={() => setMostrarClave((prev) => !prev)}
                          hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                          accessibilityLabel={
                            mostrarClave ? 'Ocultar clave' : 'Mostrar clave'
                          }
                        >
                          <Feather
                            name={mostrarClave ? 'eye-off' : 'eye'}
                            size={16}
                            color={TOKENS.colors.textSecondary}
                          />
                        </Tocable>

                        <Tocable
                          accessibilityRole="button"
                          style={styles.botonIconoInput}
                          onPress={handlePegarPortapapeles}
                          hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                          accessibilityLabel="Pegar clave desde portapapeles"
                        >
                          <Feather
                            name="clipboard"
                            size={16}
                            color={TOKENS.colors.textSecondary}
                          />
                        </Tocable>
                      </View>
                    </View>

                    {/* Mensajes de Estado en Vivo con Micro-insignia */}
                    {mensajeEstado ? (
                      <View
                        style={[
                          styles.cajaMensaje,
                          mensajeEstado.tipo === 'exito'
                            ? styles.mensajeExito
                            : mensajeEstado.tipo === 'error'
                            ? styles.mensajeError
                            : styles.mensajeInfo,
                        ]}
                      >
                        <View
                          style={[
                            styles.iconoMensajeCirculo,
                            mensajeEstado.tipo === 'exito'
                              ? styles.iconoMensajeCirculoExito
                              : mensajeEstado.tipo === 'error'
                              ? styles.iconoMensajeCirculoError
                              : styles.iconoMensajeCirculoInfo,
                          ]}
                        >
                          <Feather
                            name={
                              mensajeEstado.tipo === 'exito'
                                ? 'check'
                                : mensajeEstado.tipo === 'error'
                                ? 'alert-triangle'
                                : 'info'
                            }
                            size={12}
                            color={
                              mensajeEstado.tipo === 'exito'
                                ? TOKENS.colors.accent
                                : mensajeEstado.tipo === 'error'
                                ? TOKENS.colors.danger
                                : TOKENS.colors.textSecondary
                            }
                          />
                        </View>
                        <Text
                          style={[
                            styles.textoMensaje,
                            mensajeEstado.tipo === 'exito'
                              ? styles.textoMensajeExito
                              : mensajeEstado.tipo === 'error'
                              ? styles.textoMensajeError
                              : styles.textoMensajeInfo,
                          ]}
                        >
                          {mensajeEstado.texto}
                        </Text>
                      </View>
                    ) : null}

                    {/* Botón Principal: Probar y Guardar (54pt Hero) */}
                    <Tocable
                      accessibilityRole="button" accessibilityLabel="Probar y guardar clave" aria-busy={validando || undefined}
                      style={[
                        styles.botonGuardar,
                        validando ? styles.botonGuardarDeshabilitado : null,
                      ]}
                      onPress={handleProbarYGuardar}
                      disabled={validando}
                      estiloDesactivado={false}
                    >
                      {validando ? (
                        <ActivityIndicator size="small" color={TOKENS.colors.textInverse} />
                      ) : (
                        <>
                          <Feather
                            name="check"
                            size={16}
                            color={TOKENS.colors.textInverse}
                            style={{ marginRight: 8 }}
                          />
                          <Text style={styles.textoBotonGuardar}>
                            Probar y guardar clave
                          </Text>
                        </>
                      )}
                    </Tocable>

                    {/* Botón Secundario: Eliminar Clave (48pt Tinte Rojo Sutil) */}
                    {tieneClaveConfigurada ? (
                      <Tocable
                        accessibilityRole="button" accessibilityLabel="Eliminar clave"
                        style={styles.botonEliminar}
                        onPress={handleEliminarClave}
                      >
                        <Feather
                          name="trash-2"
                          size={14}
                          color={TOKENS.colors.danger}
                          style={{ marginRight: 8 }}
                        />
                        <Text style={styles.textoBotonEliminar}>Eliminar clave</Text>
                      </Tocable>
                    ) : null}
                  </View>

                  {/* Banner Enlace a Google AI Studio */}
                  <View style={styles.tarjetaAiStudio}>
                    <View style={styles.filaAiStudioHeader}>
                      <View style={styles.iconoAiStudioCirculo}>
                        <Feather
                          name="key"
                          size={14}
                          color={TOKENS.colors.textPrimary}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.tituloAiStudio}>¿No tienes clave?</Text>
                        <Text style={styles.subtituloAiStudio}>
                          Nivel Gratuito de Google
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.descripcionAiStudio}>
                      Google AI Studio da claves gratis para Gemini, con un límite de uso diario.
                    </Text>
                    <Tocable
                      accessibilityRole="button"
                      accessibilityLabel="Obtener clave gratis en Google AI Studio, se abre en el navegador"
                      style={styles.botonAiStudio}
                      onPress={handleAbrirGoogleAIStudio}
                    >
                      <Text style={styles.textoBotonAiStudio}>
                        Obtener clave gratis en AI Studio
                      </Text>
                      <Feather
                        name="external-link"
                        size={13}
                        color={TOKENS.colors.textPrimary}
                        style={{ marginLeft: TOKENS.spacing.sm }}
                      />
                    </Tocable>
                  </View>

                  {/* Aviso de Privacidad y Modelo Local-First (Cápsula Blindada de Seguridad) */}
                  <View style={styles.capsulaSeguridad}>
                    <View style={styles.iconoEscudoSeguridad}>
                      <Feather
                        name="shield"
                        size={14}
                        color={TOKENS.colors.textSecondary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.filaEncabezadoSeguridad} testID="fila-seguridad">
                        <Text style={styles.tituloSeguridad}>{ES_WEB ? 'Almacenamiento local' : 'Almacenamiento seguro local'}</Text>
                        <View style={styles.badgeHardware}>
                          <Text style={styles.textoBadgeHardware}>{ES_WEB ? 'En este navegador' : 'Cifrada'}</Text>
                        </View>
                      </View>
                      <Text style={styles.textoPrivacidad}>
                        {ES_WEB
                          ? 'Tu clave se guarda solo en este navegador y no se incluye en copias de seguridad. Solo se envía a Google (Gemini) en cada consulta de IA.'
                          : 'Tu clave se guarda cifrada en el almacenamiento seguro de tu teléfono y no se incluye en copias de seguridad. Solo se envía a Google (Gemini) en cada consulta de IA.'}
                      </Text>
                    </View>
                  </View>
                  </>
                  ) : null}

                  {/* Spec 114 (RF-6): términos de la app en lenguaje llano */}
                  <EncabezadoSeccion etiqueta="Ayuda" style={styles.encabezadoSeccionV2} />
                  <BotonGlosario
                    onPress={() => {
                      setGlosarioEnfoque(null);
                      setGlosarioVisible(true);
                    }}
                    style={styles.botonGlosario}
                  />

                  {/* Spec 251: lo básico arriba; sonido, esfuerzo, respaldo, informe y borrar datos, plegados aquí. */}
                  <Pulsable
                    accessibilityRole="button"
                    accessibilityLabel="Más opciones: sonido, vibraciones, esfuerzo, respaldo, informe y borrar datos"
                    aria-expanded={masOpciones}
                    onPress={() => setMasOpciones((v) => !v)}
                    style={[styles.cabeceraGemini, styles.encabezadoSeccionV2]}
                  >
                    <View style={styles.textosCabeceraGemini}>
                      <Text style={styles.tituloCabeceraGemini}>Más opciones</Text>
                      <Text style={styles.resumenCabeceraGemini}>Sonido, esfuerzo, respaldo, informe y borrar datos</Text>
                    </View>
                    <Feather
                      name="chevron-down"
                      size={20}
                      color={TOKENS.colors.textSecondary}
                      style={masOpciones ? styles.chevronAbierto : null}
                    />
                  </Pulsable>
                  {masOpciones ? (
                    <>
                    {/* Spec 024: sonidos sutiles de la interfaz (activados por defecto) */}
                    <EncabezadoSeccion etiqueta="Sonido" style={styles.encabezadoSeccionV2} />
                    <View style={styles.tarjetaSonidos}>
                      {/* Spec 105c: toda la fila es el interruptor (una sola parada de Tab en la web). */}
                      <InterruptorFila
                        icono="volume-2"
                        titulo="Sonidos de la interfaz"
                        descripcion="Sonidos breves al guardar, terminar un análisis o borrar. Respetan el modo silencio."
                        valor={sonidosActivos}
                        onCambiar={alternarSonidos}
                      />
                      <InterruptorFila
                        icono="smartphone"
                        titulo="Vibraciones"
                        descripcion="Toques suaves al pulsar y al guardar. Apágalas si prefieres que el teléfono no vibre."
                        valor={vibracionesActivas}
                        onCambiar={alternarVibraciones}
                        style={styles.filaVibraciones}
                      />
                    </View>

                    {/* Spec 121 (RF-5): el RPE queda oculto hasta activarlo aquí. */}
                    <EncabezadoSeccion etiqueta="Entrenos" style={styles.encabezadoSeccionV2} />
                    <View style={styles.tarjetaSonidos}>
                      <InterruptorFila
                        icono="activity"
                        titulo="Anotar esfuerzo (RPE)"
                        descripcion="Añade el esfuerzo de cada serie, del 6 al 10, en «Más opciones» de la serie."
                        valor={anotarRPE}
                        onCambiar={alternarAnotarRPE}
                        testID="interruptor-anotar-rpe"
                      />
                      <BotonGlosario
                        onPress={() => {
                          setGlosarioEnfoque('rpe');
                          setGlosarioVisible(true);
                        }}
                        etiqueta="¿Qué significa? RPE (esfuerzo)"
                        style={styles.botonGlosarioRpe}
                      />
                    </View>

                    {/* Spec 025: respaldo y restauración de datos */}
                    <EncabezadoSeccion etiqueta="Respaldo" style={styles.encabezadoSeccionV2} />
                    <SeccionRespaldo
                      onDatosRestaurados={onDatosRestaurados}
                      onRestauradoInterno={async () => {
                        await cargarPreferenciaSonidos();
                        // Spec 034: la meta semanal restaurada llega a Inicio y Entrenos.
                        await recargarMetaSemanal();
                        // Spec 123: las áreas del día y lo que cuenta la meta, restaurados.
                        await recargarAreas();
                        await recargarMetaCuenta();
                        // Spec 145: las pestañas ocultas restauradas llegan a la barra.
                        await recargarPestanas();
                        // Spec 075: la preferencia de vibraciones restaurada.
                        await cargarHapticos();
                        // Spec 103: tamaño de texto y «Quitar animaciones» restaurados.
                        await cargarPreferenciasPantalla();
                        setSonidosActivosUI(null);
                        setHapticosUI(null);
                        // Spec 087: el recordatorio restaurado se reprograma.
                        setVersionRecordatoriosUI((v) => v + 1);
                        onCambioRecordatorios?.();
                      }}
                    />

                    {/* Spec 119: informe del mes (PDF) y hoja de cálculo (CSV) */}
                    <EncabezadoSeccion etiqueta="Informe y hoja de cálculo" style={styles.encabezadoSeccionV2} />
                    <SeccionInforme />

                    {/* Spec 103 (RF-6): borrar todos los datos, con doble confirmación */}
                    <EncabezadoSeccion etiqueta="Datos" style={styles.encabezadoSeccionV2} />
                    <SeccionBorrarDatos onBorrado={alBorrarDatos} />
                    </>
                  ) : null}

                  {/* Créditos: ilustraciones de ejercicios (licencia RepDB free tier) */}
                  <Tocable
                    style={styles.botonCreditos}
                    onPress={handleAbrirRepDB}
                    accessibilityRole="button"
                    accessibilityLabel="Ilustraciones: Exercise data by RepDB, repdb.co, se abre en el navegador"
                  >
                    <Feather
                      name="image"
                      size={14}
                      color={TOKENS.colors.textMuted}
                      style={{ marginRight: 8 }}
                    />
                    <Text style={styles.textoCreditos}>
                      Ilustraciones: Exercise data by RepDB (repdb.co)
                    </Text>
                  </Tocable>
                </ScrollView>
              </KeyboardAvoidingView>
            </Animated.View>
          </GestureDetector>
        </View>
      </GestureHandlerRootView>
      <HojaGlosario
        visible={visible && glosarioVisible}
        enfoque={glosarioEnfoque}
        onCerrar={() => setGlosarioVisible(false)}
      />
    </ModalAccesible>
  );
}

/** Spec 103 (RF-8): con 0 días, «empiezas ahora» en lugar de «Recién iniciado». */
export const textoExperiencia = (tiempo) =>
  tiempo?.mesesTotales === 0 && tiempo?.dias === 0
    ? `Experiencia: empiezas ahora (desde ${tiempo.fechaInicio})`
    : `Experiencia entrenando: ${tiempo?.texto} (desde ${tiempo?.fechaInicio})`;

const styles = StyleSheet.create({
  cabeceraGemini: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.ms,
    minHeight: TOKENS.touchTarget.minSize,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.md,
    marginBottom: 20,
  },
  textosCabeceraGemini: { flex: 1 },
  tituloCabeceraGemini: { color: TOKENS.colors.textPrimary, fontSize: TOKENS.fontSize.md, fontWeight: '600' },
  resumenCabeceraGemini: { color: TOKENS.colors.textMuted, fontSize: TOKENS.fontSize.xs, marginTop: 2 },
  estadoCabeceraGemini: { color: TOKENS.colors.textSecondary, fontSize: TOKENS.fontSize.xs, fontWeight: '600', marginTop: TOKENS.spacing.xs },
  chevronAbierto: { transform: [{ rotate: '180deg' }] },
  tarjetaSonidos: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.md,
    marginBottom: 20,
  },
  filaVibraciones: {
    marginTop: TOKENS.spacing.md,
    paddingTop: TOKENS.spacing.md,
    borderTopWidth: TOKENS.borders.width,
    borderTopColor: TOKENS.colors.borderSubtle,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: TOKENS.colors.canvas,
    zIndex: 1000,
  },
  drawerContenedor: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    flexDirection: 'column',
    backgroundColor: TOKENS.colors.canvas, // Spec 046: pantalla completa, sin borde ni sombra
    zIndex: 1001,
    paddingHorizontal: TOKENS.layout.screenMargin,
  },
  cabeceraDrawer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.ms,
    paddingBottom: TOKENS.spacing.md,
  },
  tituloDrawer: {
    ...TOKENS.typography.title1,
    color: TOKENS.colors.textPrimary,
    flexShrink: 1,
  },
  encabezadoSeccionV2: { marginTop: TOKENS.spacing.sm },
  botonGlosario: { alignSelf: 'flex-start', marginBottom: TOKENS.spacing.md },
  botonGlosarioRpe: { alignSelf: 'flex-start', marginTop: TOKENS.spacing.sm },
  botonCerrar: {
    width: TOKENS.touchTarget.iconButtonSize,
    height: TOKENS.touchTarget.iconButtonSize,
    borderRadius: TOKENS.radii.md,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cuerpoScroll: {
    flex: 1,
  },
  cuerpoScrollContenido: {
    paddingVertical: 20,
  },
  tarjetaPasaporte: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.md,
    marginBottom: 20,
  },
  filaPasaporteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconoPasaporteCirculo: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: TOKENS.colors.surfaceInteractive,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: TOKENS.spacing.ms,
  },
  etiquetaPasaporteDrawer: {
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.9,
    color: TOKENS.colors.textMuted,
  },
  nombrePasaporteDrawer: {
    fontSize: TOKENS.fontSize.md,
    fontWeight: '700',
    color: TOKENS.colors.textPrimary,
    marginTop: 1,
  },
  badgeObjetivoPasaporte: {
    backgroundColor: TOKENS.colors.surfaceInteractive,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: TOKENS.radii.xs,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    marginLeft: 8,
    flexShrink: 1, // Spec 239: a 360 px la etiqueta cede y el nombre se ve
    maxWidth: '45%',
  },
  textoBadgeObjetivoPasaporte: {
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: TOKENS.colors.textSecondary,
  },
  gridMetricasPasaporte: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.sm,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    paddingVertical: TOKENS.spacing.ms,
    marginBottom: TOKENS.spacing.ms,
  },
  celdaMetricaPasaporte: {
    flex: 1,
    alignItems: 'center',
  },
  divisorVerticalPasaporte: {
    width: 1,
    height: 22,
    backgroundColor: TOKENS.colors.borderDefault,
  },
  valorMetricaPasaporte: {
    fontSize: TOKENS.fontSize.sm,
    fontWeight: '700',
    color: TOKENS.colors.textPrimary,
  },
  etiquetaMetricaPasaporte: {
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: TOKENS.colors.textMuted,
    marginTop: 2,
  },
  subtextoExperienciaPasaporte: {
    fontSize: TOKENS.fontSize.xs,
    color: TOKENS.colors.textSecondary,
    marginBottom: 12,
  },
  botonRecalibrarPasaporte: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 46,
    backgroundColor: TOKENS.colors.surfaceInteractive,
    borderRadius: TOKENS.radii.md,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
  },
  botonRecalcularMetas: { marginTop: TOKENS.spacing.sm },
  textoBotonRecalibrarPasaporte: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  tarjetaEstado: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.md,
    marginBottom: 20,
  },
  filaEstadoEncabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  haloLed: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  haloLedConectado: {
    backgroundColor: TOKENS.colors.accentSubtle,
  },
  haloLedDesconectado: {
    backgroundColor: TOKENS.colors.dangerBg,
  },
  puntoConexion: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  puntoConectado: {
    backgroundColor: TOKENS.colors.accent,
  },
  puntoDesconectado: {
    backgroundColor: TOKENS.colors.danger,
  },
  textoTituloEstado: {
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: TOKENS.colors.textPrimary,
    flex: 1,
  },
  badgeByok: {
    backgroundColor: TOKENS.colors.surfaceInteractive,
    paddingHorizontal: TOKENS.spacing.sm,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
  },
  textoBadgeByok: {
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: TOKENS.colors.textSecondary,
  },
  capsulaMascaraClave: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.surface,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    borderRadius: TOKENS.radii.sm,
    paddingHorizontal: TOKENS.spacing.ms,
    paddingVertical: TOKENS.spacing.sm,
    marginBottom: TOKENS.spacing.ms,
  },
  textoMascaraClave: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    color: TOKENS.colors.textPrimary,
    letterSpacing: 1.2,
    flex: 1,
  },
  microBadgeKeystore: {
    backgroundColor: TOKENS.colors.accentSubtle,
    borderWidth: 1,
    borderColor: TOKENS.colors.accent,
    borderRadius: 4,
    paddingHorizontal: TOKENS.spacing.sm,
    paddingVertical: 2,
  },
  textoMicroBadgeKeystore: {
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: TOKENS.colors.accent,
  },
  descripcionEstado: {
    fontSize: TOKENS.fontSize.xs,
    lineHeight: 17,
    color: TOKENS.colors.textSecondary,
  },
  seccionFormulario: {
    marginBottom: TOKENS.spacing.lg,
  },
  etiquetaCampo: {
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: TOKENS.colors.textSecondary,
    marginBottom: 8,
  },
  cajaInputClave: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderControl,
    borderRadius: TOKENS.radii.md,
    paddingHorizontal: 12,
    minHeight: 50,
  },
  cajaInputClaveEnfocada: {
    borderColor: TOKENS.colors.borderFocus,
    backgroundColor: TOKENS.colors.surfaceInteractive,
  },
  iconoPrefijoInput: {
    marginRight: 8,
  },
  inputTexto: {
    flex: 1,
    color: TOKENS.colors.textPrimary,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: TOKENS.fontSize.sm,
    paddingVertical: TOKENS.spacing.ms,
  },
  grupoBotonesInput: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  botonIconoInput: {
    minWidth: 38,
    minHeight: 38,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 2,
  },
  cajaMensaje: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: TOKENS.radii.sm,
    padding: TOKENS.spacing.ms,
    marginTop: TOKENS.spacing.ms,
    borderWidth: 1,
  },
  iconoMensajeCirculo: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    marginTop: 1,
  },
  iconoMensajeCirculoExito: {
    backgroundColor: TOKENS.colors.accentSubtle,
  },
  iconoMensajeCirculoError: {
    backgroundColor: TOKENS.colors.dangerBg,
  },
  iconoMensajeCirculoInfo: {
    backgroundColor: TOKENS.colors.surfaceInteractive,
  },
  mensajeExito: {
    backgroundColor: TOKENS.colors.accentSubtle,
    borderColor: TOKENS.colors.accent,
  },
  mensajeError: {
    backgroundColor: TOKENS.colors.dangerBg,
    borderColor: TOKENS.colors.danger,
  },
  mensajeInfo: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderColor: TOKENS.colors.borderDefault,
  },
  textoMensaje: {
    flex: 1,
    fontSize: TOKENS.fontSize.xs,
    lineHeight: 16,
  },
  textoMensajeExito: {
    color: TOKENS.colors.accent,
  },
  textoMensajeError: {
    color: TOKENS.colors.danger,
  },
  textoMensajeInfo: {
    color: TOKENS.colors.textSecondary,
  },
  botonGuardar: {
    flexDirection: 'row',
    height: 54,
    backgroundColor: TOKENS.colors.accent, // Spec 074: la acción principal es salvia
    borderRadius: TOKENS.radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: TOKENS.spacing.md,
  },
  botonGuardarDeshabilitado: {
    opacity: 0.6,
  },
  textoBotonGuardar: {
    color: TOKENS.colors.textInverse,
    fontSize: TOKENS.fontSize.md,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  botonEliminar: {
    flexDirection: 'row',
    height: 48,
    backgroundColor: TOKENS.colors.dangerBg,
    borderRadius: TOKENS.radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: TOKENS.spacing.ms,
    borderWidth: 1,
    borderColor: TOKENS.colors.danger,
  },
  textoBotonEliminar: {
    color: TOKENS.colors.danger,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  tarjetaAiStudio: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.md,
    marginBottom: 20,
  },
  filaAiStudioHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  iconoAiStudioCirculo: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: TOKENS.colors.surfaceInteractive,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: TOKENS.spacing.ms,
  },
  tituloAiStudio: {
    fontSize: TOKENS.fontSize.sm,
    fontWeight: '700',
    color: TOKENS.colors.textPrimary,
  },
  subtituloAiStudio: {
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '600',
    letterSpacing: 0,
    color: TOKENS.colors.textMuted,
    marginTop: 1,
  },
  descripcionAiStudio: {
    fontSize: TOKENS.fontSize.xs,
    lineHeight: 16,
    color: TOKENS.colors.textSecondary,
    marginBottom: TOKENS.spacing.ms,
  },
  botonAiStudio: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    backgroundColor: TOKENS.colors.surfaceInteractive,
    borderRadius: TOKENS.radii.sm,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
  },
  textoBotonAiStudio: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
  },
  capsulaSeguridad: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    borderRadius: TOKENS.radii.md,
    padding: 12,
    marginBottom: 12,
  },
  iconoEscudoSeguridad: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: TOKENS.colors.surfaceInteractive,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: TOKENS.spacing.ms,
    marginTop: 2,
  },
  filaEncabezadoSeguridad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    // Spec 057: si el título y el badge no caben, el badge baja de línea en vez de cortarse.
    flexWrap: 'wrap',
    rowGap: TOKENS.spacing.xs,
    columnGap: TOKENS.spacing.xs,
    marginBottom: 4,
  },
  tituloSeguridad: {
    flexShrink: 1,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: TOKENS.colors.textPrimary,
  },
  // Spec 057: badge neutro; el verde (accent) queda reservado para «meta cumplida».
  badgeHardware: {
    backgroundColor: TOKENS.colors.surfaceInteractive,
    borderRadius: TOKENS.radii.xs,
    paddingHorizontal: TOKENS.spacing.xs,
    paddingVertical: 1,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
  },
  textoBadgeHardware: {
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: TOKENS.colors.textSecondary,
  },
  textoPrivacidad: {
    fontSize: TOKENS.fontSize.xs,
    lineHeight: 14,
    color: TOKENS.colors.textSecondary,
  },
  botonCreditos: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TOKENS.touchTarget.minSize,
    paddingHorizontal: 4,
    marginTop: 8,
  },
  textoCreditos: {
    flex: 1,
    fontSize: TOKENS.fontSize.xs,
    lineHeight: 14,
    color: TOKENS.colors.textMuted,
    textDecorationLine: 'underline',
  },
});
