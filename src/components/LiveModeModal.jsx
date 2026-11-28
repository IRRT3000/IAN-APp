import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { etiquetaCampoSerie } from '../utils/etiquetasFecha';
import { seriesDeRegistro } from '../utils/progresoEjercicio';
import { useTemporizadorDescanso } from '../utils/useTemporizadorDescanso';
import FranjaDescanso from './entrenamientos/FranjaDescanso';
import {
  DURACIONES_DESCANSO,
  cargarDescansoSegundos,
  guardarDescansoSegundos,
} from '../services/preferenciaDescanso';

const etiquetaDuracion = (s) => (s === 0 ? 'Sin descanso' : `${s} s`);
const nombreDuracion = (s) => (s === 0 ? 'Sin descanso' : `${s} segundos`);

export default function LiveModeModal({
  visible,
  ejercicioActivo,
  draftInicial = null,
  registroEditando = null,
  onTerminarEjercicio,
  onDescartarEjercicio,
}) {
  const insets = useSafeInsets();
  const alturaTecladoAndroid = useAlturaTecladoAndroid();
  const esEdicion = Boolean(registroEditando);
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
  }, [visible, ejercicioActivo, draftInicial, registroEditando]);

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
    };
  }, []);

  const persistirDraftInmediato = useCallback(
    async (nuevasSeries) => {
      if (!ejercicioActivo || esEdicion) return;
      try {
        await guardarSesionActivaDraft({
          idEjercicio: ejercicioActivo.id,
          ejercicio: ejercicioActivo.nombre,
          grupoMuscular: ejercicioActivo.grupoMuscular,
          implemento: ejercicioActivo.implemento,
          seriesDetalle: nuevasSeries,
          iniciadoEn: draftInicial?.iniciadoEn || Date.now(),
        });
      } catch (err) {
        console.error('Error al persistir borrador inmediato:', err);
      }
    },
    [ejercicioActivo, draftInicial, esEdicion]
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
    vibrarSerieAgregada();
    reproducirSonido('serie');
    if (!esEdicion && duracionDescanso > 0) {
      iniciarDescanso(duracionDescanso);
      anunciar(`Descanso de ${duracionDescanso} segundos`);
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
    setSeries((prev) => {
      const actualizadas = prev.map((item, idx) => {
        if (idx !== indice) return item;
        return {
          ...item,
          [campo]: valor.replace(/[^0-9.]/g, ''),
        };
      });
      programarAutoSaveDebounce(actualizadas);
      return actualizadas;
    });
    setErrorValidacion('');
    setSeriesInvalidas((prev) => prev.filter((idx) => idx !== indice));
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
    mostrarAlerta(
      'Descartar sesión activa',
      '¿Deseas descartar este ejercicio? Los datos de la sesión actual no se guardarán en tu historial.',
      [
        { text: 'Continuar sesión', style: 'cancel' },
        {
          text: 'Descartar',
          style: 'destructive',
          onPress: async () => {
            try {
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

    const invalidos = [];
    series.forEach((s, idx) => {
      const pesoNum = Number(s.peso);
      const repsNum = Number(s.repeticiones);
      const invalido =
        isNaN(pesoNum) ||
        pesoNum < 0 ||
        isNaN(repsNum) ||
        repsNum <= 0 ||
        s.peso === '' ||
        s.repeticiones === '';
      if (invalido) {
        invalidos.push(idx);
      }
    });

    if (invalidos.length > 0) {
      setSeriesInvalidas(invalidos);
      vibrarConfirmacionBorrado();
      setErrorValidacion(
        'Todas las series deben tener peso (>= 0 kg) y repeticiones (> 0).'
      );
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
    try {
      // Spec 031: el feedback de éxito solo sale si el guardado se confirma.
      const resultado = await onTerminarEjercicio({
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
      anunciar(esEdicion ? 'Cambios guardados' : 'Ejercicio guardado');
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
  const mostrarFranja = !esEdicion && (temporizador.activo || temporizador.terminado);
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
            accessibilityLabel={esEdicion ? 'Descartar cambios' : 'Descartar sesión activa'}
          >
            <Feather name="x" size={22} color={TOKENS.colors.textSecondary} />
          </TouchableOpacity>

          <View style={styles.badgeLiveMode}>
            <View style={styles.puntoLiveAnimado} />
            <Text style={styles.textoBadgeLiveMode}>{esEdicion ? 'EDITANDO' : 'LIVE MODE'}</Text>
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
          </View>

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
                      keyboardType="numeric"
                      placeholder="0"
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
                      placeholder="0"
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

          {!esEdicion ? (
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
              accessibilityRole="button" accessibilityLabel="Agregar serie"
              style={styles.botonSecundarioAgregar}
              activeOpacity={0.8}
              onPress={agregarSerie}
            >
              <Feather
                name="plus"
                size={18}
                color={TOKENS.colors.textPrimary}
                style={{ marginRight: 6 }}
              />
              <Text style={styles.textoBotonSecundario}>Agregar Serie</Text>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button" accessibilityLabel={esEdicion ? 'Guardar cambios' : 'Terminar y guardar ejercicio'}
              style={styles.botonPrimarioTerminar}
              activeOpacity={0.85}
              onPress={terminarSesion}
            >
              <Feather
                name="check"
                size={18}
                color="#0A0A0A"
                style={{ marginRight: 8 }}
              />
              <Text style={styles.textoBotonPrimario}>
                {esEdicion ? 'Guardar cambios' : 'Terminar y Guardar Ejercicio'}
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
    backgroundColor: TOKENS.colors.surface,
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
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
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
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  nombreEjercicio: {
    color: TOKENS.colors.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  bannerError: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.dangerBg,
    borderRadius: TOKENS.radii.sm,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 69, 58, 0.4)',
  },
  textoError: {
    color: TOKENS.colors.danger,
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  tablaSeries: {
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.md,
    padding: 12,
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
    color: TOKENS.colors.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
    textAlign: 'center',
  },
  filaSerie: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  colSerie: {
    width: 44,
    alignItems: 'center',
  },
  circuloSerie: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: TOKENS.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
  },
  circuloSerieInvalido: {
    borderColor: TOKENS.colors.danger,
    backgroundColor: 'rgba(255, 69, 58, 0.15)',
  },
  numeroSerie: {
    color: TOKENS.colors.textPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
  numeroSerieInvalido: {
    color: TOKENS.colors.danger,
  },
  colInput: {
    flex: 1,
    paddingHorizontal: 6,
  },
  inputSerie: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.sm,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    color: TOKENS.colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    paddingVertical: 10,
    minHeight: 44,
  },
  inputSerieInvalido: {
    borderColor: TOKENS.colors.danger,
    backgroundColor: 'rgba(255, 69, 58, 0.08)',
  },
  colAccion: {
    width: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonEliminarFila: {
    width: 36,
    height: 36,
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
    borderRadius: TOKENS.radii.pill,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    justifyContent: 'center',
    alignItems: 'center',
  },
  opcionDescansoActiva: {
    backgroundColor: TOKENS.colors.accentWhite,
    borderColor: TOKENS.colors.accentWhite,
  },
  textoOpcionDescanso: {
    fontSize: 13,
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
    color: TOKENS.colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  stickyFooterThumbZone: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: TOKENS.colors.surface,
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.borderDefault,
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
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
    color: TOKENS.colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  botonPrimarioTerminar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 54,
    backgroundColor: '#FFFFFF', // Blanco total de máximo contraste
    borderRadius: TOKENS.radii.md,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  textoBotonPrimario: {
    color: '#0A0A0A',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});
