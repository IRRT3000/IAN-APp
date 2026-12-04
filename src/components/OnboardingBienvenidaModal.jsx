import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Animated from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { BotonInteractivo, ESCENA_BIENVENIDA, ESCENA_CELEBRACION, PASO_ACTIVIDAD, PASO_DIAS, PASO_EXPERIENCIA, PASO_GRASA, PASO_MEDIDAS, PASO_NACIMIENTO, PASO_NOMBRE, PASO_OBJETIVO, PASO_PROTEINA, PASO_RESUMEN, PASO_RITMO, PASO_SEXO, PRIMER_PASO, ULTIMO_PASO, esPreguntaDeMeta, pasosDelFlujo } from './onboarding/base';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import ModalAccesible from './ModalAccesible';
import { Text } from './base/Texto';
import { TOKENS } from '../theme/tokens';
import { ICONOS } from '../theme/iconos';
import AvisoError from './base/AvisoError';
import { styles } from './onboarding/estilos';
import { useBorradorAlta } from './onboarding/useBorradorAlta';
import { useEstadoOnboarding } from './onboarding/useEstadoOnboarding';
import { useDerivadosOnboarding } from './onboarding/useDerivadosOnboarding';
import { useAccionesOnboarding } from './onboarding/useAccionesOnboarding';
import { useEstilosAnimadosOnboarding } from './onboarding/useEstilosAnimadosOnboarding';
import { crearRenderEscenaHero } from './onboarding/renderEscenaHero';
import { crearRenderCabeceraWizard } from './onboarding/renderCabeceraWizard';
import { crearRenderPasoNombre } from './onboarding/renderPasoNombre';
import { crearRenderPasoSexo } from './onboarding/renderPasoSexo';
import { crearRenderPasoNacimiento } from './onboarding/renderPasoNacimiento';
import { crearRenderPaso2Antropometria } from './onboarding/renderPaso2Antropometria';
import { crearRenderPaso3Antiguedad } from './onboarding/renderPaso3Antiguedad';
import { crearRenderPaso4Objetivo } from './onboarding/renderPaso4Objetivo';
import { crearRenderEscenaCelebracion } from './onboarding/renderEscenaCelebracion';
import { crearRenderPasoActividad, crearRenderPasoDias, crearRenderPasoGrasa, crearRenderPasoProteina, crearRenderPasoResumen, crearRenderPasoRitmo } from './onboarding/renderPasosMeta';
import { useAccionesMetas } from './onboarding/useAccionesMetas';
import { useConfirmarDescarte } from '../utils/useConfirmarDescarte';

// Se re-exportan para no romper ningún import existente.
export { SPRING_SCENE, SPRING_SNAPPY, SPRING_ELASTIC, SPRING_PRESS, EASE_OUT_STRONG } from './onboarding/base';

function OnboardingBienvenidaModal({
  visible = false,
  modoEdicion = false,
  modo: modoPedido = 'completo',
  perfilInicial = null,
  // Spec 123: áreas de «Qué cuenta en tu día» (App, ya cargadas). Sin ellas, las seis.
  areasActivas,
  onMetasGuardadas,
  onPerfilActualizado,
  // Spec 135 (D3): el alta nueva anota el peso de hoy; la app recibe la lista nueva.
  onCambioFisicoActualizado,
  onCompletado,
  onCerrar,
  onSaltar,
}) {
  // Spec 069: sin un perfil completo no se puede «recalcular»: se hace el onboarding completo.
  const modo = modoPedido === 'metas' && perfilInicial?.onboardingCompletado !== true ? 'completo' : modoPedido;
  const { areasPreviasRef, diasPreviosRef, sinEntreno, setSinEntreno, hayCambios, rebasarSiSinTocar, insets, anioActual, minAnioPermitido, maxAnioPermitido, escena, nombre, setNombre, focoNombre, setFocoNombre, sexo, setSexo, anioNac, setAnioNac, mesNac, setMesNac, diaNac, setDiaNac, estaturaCm, setEstaturaCm, pesoInicialKg, setPesoInicialKg, pesoPerfilInicial, anioInicio, setAnioInicio, mesInicio, setMesInicio, diaInicio, setDiaInicio, objetivo, setObjetivo, pesoObjetivoKg, setPesoObjetivoKg, erroresCampos, setErroresCampos, refsCampos, ponerTituloPaso, registrarCampo, nivelActividad, setNivelActividad, diasEntrenoSemana, setDiasEntrenoSemana, diasPorDefecto, diasElegidos, setDiasElegidos, ritmoKgSemana, setRitmoKgSemana, preferenciaProteina, setPreferenciaProteina, porcentajeGrasa, setPorcentajeGrasa, ajusteKcal, setAjusteKcal, aguaElegidaMl, setAguaElegidaMl, metaPropiaPrevia, errorValidacion, setErrorValidacion, guardando, setGuardando, perfilConsolidado, setPerfilConsolidado, guardandoRef, heroRingPulse, heroBadgeSV, heroTitleSV, heroPilar1SV, heroPilar2SV, heroPilar3SV, heroCtaSV, sceneTranslateX, sceneScale, sceneOpacity, bloque1SV, bloque2SV, bloque3SV, edadPulseSV, bioBannerSV, imcProgressSV, metricaPulseSV, timelinePulseSV, objetivoBannerSV, celebCheckScale, celebRingScale, celebHeaderSV, celebFlashBorder, pasaporteItem1, pasaporteItem2, pasaporteItem3, pasaporteItem4, pasaporteItem5, pasaporteItem6, celebCtaSV, transicionarAEscena } = useEstadoOnboarding({ modo, modoEdicion, perfilInicial, visible });
  // Spec 108 (B2): cada fallo sube el intento, así el aviso se vuelve a anunciar aunque repita el mensaje.
  const [intentoError, setIntentoError] = useState(0);
  // Spec 305 (CA-2): en Android, con el teclado abierto no se pinta «Continuar» (tapaba los pesos).
  const [tecladoAbierto, setTecladoAbierto] = useState(false);
  // Spec 315 (CA-3): cada paso abre arriba; no hereda el scroll del anterior.
  const scrollAsistenteRef = useRef(null);
  useEffect(() => {
    scrollAsistenteRef.current?.scrollTo?.({ y: 0, animated: false });
  }, [escena]);
  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const alAbrir = Keyboard.addListener('keyboardDidShow', () => setTecladoAbierto(true));
    const alCerrar = Keyboard.addListener('keyboardDidHide', () => setTecladoAbierto(false));
    return () => {
      alAbrir.remove();
      alCerrar.remove();
    };
  }, []);
  const setErrorConIntento = useCallback(
    (mensaje) => {
      setErrorValidacion(mensaje);
      if (mensaje) setIntentoError((n) => n + 1);
    },
    [setErrorValidacion]
  );
  // Spec 107 (RF-1): en «Editar perfil» y en las metas, salir sin guardar pregunta si hay cambios.
  // Guardar, «Saltar» y la celebración siguen llamando a `onCerrar`/`onCompletado` directo.
  const pedirCierre = useConfirmarDescarte({ hayCambios, onCerrar });
  // Spec 069: orden de los pasos según el modo y el objetivo.
  // Spec 123 (RF-5): sin Entreno (por «No entreno» o desmarcado en Configuración) no se pregunta la proteína.
  const entrenoDesmarcado = Array.isArray(areasActivas) && !areasActivas.includes('entreno');
  const sinEntrenoFlujo = sinEntreno || entrenoDesmarcado;
  // Spec 249: «Terminar mis metas» tras un alta corta también pregunta desde cuándo entrenas.
  const flujo = pasosDelFlujo({ modo, modoEdicion, objetivo, sinEntreno: sinEntrenoFlujo, conExperiencia: modo === 'metas' && perfilInicial?.metasPendientes === true });
  // Spec 095 (RF-6): el peso objetivo solo se pregunta en el alta completa.
  const mostrarPesoObjetivo = !modoEdicion && modo !== 'metas';
  // Spec 181: borrador del alta nueva (pasos Nombre a Objetivo).
  const settersBorrador = useMemo(
    () => ({ setNombre, setSexo, setAnioNac, setMesNac, setDiaNac, setEstaturaCm, setPesoInicialKg, setPesoObjetivoKg, setAnioInicio, setMesInicio, setDiaInicio, setObjetivo, setSinEntreno, setDiasEntrenoSemana, setDiasElegidos, setPreferenciaProteina }),
    [setNombre, setSexo, setAnioNac, setMesNac, setDiaNac, setEstaturaCm, setPesoInicialKg, setPesoObjetivoKg, setAnioInicio, setMesInicio, setDiaInicio, setObjetivo, setSinEntreno, setDiasEntrenoSemana, setDiasElegidos, setPreferenciaProteina]
  );
  const { hayBorrador, reanudar: reanudarBorrador, borrar: borrarBorrador } = useBorradorAlta({
    activo: visible && !modoEdicion && modo === 'completo' && perfilInicial?.onboardingCompletado !== true,
    escena,
    valores: { nombre, sexo, anioNac, mesNac, diaNac, estaturaCm, pesoInicialKg, pesoObjetivoKg, anioInicio, mesInicio, diaInicio, objetivo, sinEntreno, diasEntrenoSemana, diasElegidos, preferenciaProteina },
    setters: settersBorrador,
    anioActual,
    mostrarPesoObjetivo,
  });
  const { diaSeguro, fechaNacimientoYYYYMMDD, fechaNacimientoLegible, edadCalculada, imcCalculado, clasificacionImc, minAnioInicioPermitido, maxAnioInicioPermitido, obtenerMaxMesInicio, obtenerMaxDiaInicio, anioInicioSeguro, mesInicioSeguro, diaInicioSeguro, fechaInicioEntrenoEfectiva, esFechaInicioHoy, resumenTiempoEntreno, nivelExperienciaIA, datosObjetivoActivo } = useDerivadosOnboarding({ anioActual, anioInicio, anioNac, diaInicio, diaNac, edadPulseSV, escena, estaturaCm, imcProgressSV, maxAnioPermitido, mesInicio, mesNac, metricaPulseSV, minAnioPermitido, objetivo, pesoInicialKg });
  const { menor, ritmosOfrecidos, resumen, seleccionarActividad, seleccionarDias, seleccionarRitmo, seleccionarProteina, elegirGrasaConocida, ajustarGrasa, ajustarKcalResumen, ajustarAguaResumen, asegurarRitmo, restablecerPregunta, guardarMetas } = useAccionesMetas({ rebasarSiSinTocar, ajusteKcal, aguaElegidaMl, diasElegidos, diasEntrenoSemana, diasPorDefecto, estaturaCm, fechaNacimientoYYYYMMDD, modo, nivelActividad, objetivo, perfilInicial, pesoInicialKg, porcentajeGrasa, preferenciaProteina, ritmoKgSemana, setAguaElegidaMl, setAjusteKcal, setDiasElegidos, setDiasEntrenoSemana, setNivelActividad, setPorcentajeGrasa, setPreferenciaProteina, setRitmoKgSemana, sexo });
  const { cambiarCampo, validarCampoMedidas, seleccionarSexo, ajustarDiaNacimiento, ajustarMesNacimiento, ajustarAnioNacimiento, ajustarEstatura, ajustarPesoInicial, seleccionarEmpeceHoy, seleccionarNoEntreno, ajustarDiaInicio, ajustarMesInicio, ajustarAnioInicio, seleccionarObjetivo, handleAvanzarPaso, handleRetrocederPaso, saltarOnboarding, saltarPregunta, handleFinalizarCelebracion } = useAccionesOnboarding({ hayBorrador, reanudarBorrador, borrarBorrador, areasPreviasRef, diasPreviosRef, diasElegidos, sinEntreno, setSinEntreno, setPreferenciaProteina, setDiasEntrenoSemana, setDiasElegidos, altaNueva: perfilInicial?.onboardingCompletado !== true, metasPendientes: perfilInicial?.metasPendientes === true, metasRespondidasPrevias: perfilInicial?.metasRespondidas, diasEntrenoSemana, diasPorDefecto, nivelActividad, asegurarRitmo, flujo, guardarMetas, modo, onCambioFisicoActualizado, onMetasGuardadas, restablecerPregunta, anioActual, anioInicio, anioInicioSeguro, anioNac, bioBannerSV, diaInicio, diaNac, escena, estaturaCm, fechaInicioEntrenoEfectiva, fechaNacimientoYYYYMMDD, guardandoRef, maxAnioInicioPermitido, maxAnioPermitido, mesInicio, mesInicioSeguro, mesNac, minAnioInicioPermitido, minAnioPermitido, modoEdicion, mostrarPesoObjetivo, nombre, objetivo, objetivoBannerSV, obtenerMaxDiaInicio, obtenerMaxMesInicio, onCerrar, onCerrarSinGuardar: pedirCierre, onCompletado, onPerfilActualizado, onSaltar, perfilConsolidado, pesoInicialKg, pesoPerfilInicial, pesoObjetivoKg, refsCampos, setAnioInicio, setAnioNac, setDiaInicio, setDiaNac, setErrorValidacion: setErrorConIntento, setErroresCampos, setEstaturaCm, setGuardando, setMesInicio, setMesNac, setObjetivo, setPerfilConsolidado, setPesoInicialKg, setPesoObjetivoKg, setSexo, sexo, timelinePulseSV, transicionarAEscena });
  const { heroRingOuterStyle, heroRingMidStyle, heroBadgeAnimStyle, heroTitleAnimStyle, heroPilar1AnimStyle, heroPilar2AnimStyle, heroPilar3AnimStyle, heroCtaAnimStyle, sceneContainerAnimStyle, bloque1AnimStyle, bloque2AnimStyle, bloque3AnimStyle, edadBadgeAnimStyle, bioBannerAnimStyle, imcFillAnimStyle, metricaCardAnimStyle, timelineAnimStyle, objetivoBannerAnimStyle, celebRingAnimStyle, celebCheckAnimStyle, celebHeaderAnimStyle, pasaporteCardBorderStyle, pItem1Style, pItem2Style, pItem3Style, pItem4Style, pItem5Style, pItem6Style, celebCtaAnimStyle } = useEstilosAnimadosOnboarding({ bioBannerSV, bloque1SV, bloque2SV, bloque3SV, celebCheckScale, celebCtaSV, celebFlashBorder, celebHeaderSV, celebRingScale, edadPulseSV, heroBadgeSV, heroCtaSV, heroPilar1SV, heroPilar2SV, heroPilar3SV, heroRingPulse, heroTitleSV, imcProgressSV, metricaPulseSV, objetivoBannerSV, pasaporteItem1, pasaporteItem2, pasaporteItem3, pasaporteItem4, pasaporteItem5, pasaporteItem6, sceneOpacity, sceneScale, sceneTranslateX, timelinePulseSV });

  // Las funciones de render leen sus variables de este contexto al ejecutarse (Spec 022).
  const ctxRender = {};
  const renderEscenaHero = crearRenderEscenaHero(ctxRender);
  const renderCabeceraWizard = crearRenderCabeceraWizard(ctxRender);
  const renderPasoNombre = crearRenderPasoNombre(ctxRender);
  const renderPasoSexo = crearRenderPasoSexo(ctxRender);
  const renderPasoNacimiento = crearRenderPasoNacimiento(ctxRender);
  const renderPaso2Antropometria = crearRenderPaso2Antropometria(ctxRender);
  const renderPaso3Antiguedad = crearRenderPaso3Antiguedad(ctxRender);
  const renderPaso4Objetivo = crearRenderPaso4Objetivo(ctxRender);
  const renderEscenaCelebracion = crearRenderEscenaCelebracion(ctxRender);
  const renderPasoActividad = crearRenderPasoActividad(ctxRender);
  const renderPasoDias = crearRenderPasoDias(ctxRender);
  const renderPasoRitmo = crearRenderPasoRitmo(ctxRender);
  const renderPasoProteina = crearRenderPasoProteina(ctxRender);
  const renderPasoGrasa = crearRenderPasoGrasa(ctxRender);
  const renderPasoResumen = crearRenderPasoResumen(ctxRender);
  const esUltimoDelFlujo = flujo.indexOf(escena) === flujo.length - 1;
  // En los modos con «×», «Saltar esta pregunta» va debajo de las opciones (Spec 069, RF-2).
  const enlaceSaltarVisible = esPreguntaDeMeta(escena) && (modoEdicion || modo === 'metas');

  const etiquetaCtaWizard = () => {
    if (!esUltimoDelFlujo) return 'Continuar';
    if (guardando) return 'Guardando…';
    if (modo === 'metas') return 'Guardar metas';
    return modoEdicion ? 'Guardar cambios' : 'Guardar perfil';
  };

  Object.assign(ctxRender, { validarCampoMedidas, hayBorrador, sinEntreno, sinEntrenoFlujo, seleccionarNoEntreno, anioInicio, cambiarCampo, fechaNacimientoLegible, diaInicio, diaNac, erroresCampos, mesInicio, mostrarPesoObjetivo, pesoObjetivoKg, ponerTituloPaso, refsCampos, registrarCampo, ajustarAguaResumen, ajustarGrasa, ajustarKcalResumen, diasEntrenoSemana, elegirGrasaConocida, enlaceSaltarVisible, flujo, menor, metaPropiaPrevia, modo, nivelActividad, porcentajeGrasa, preferenciaProteina, resumen, ritmoKgSemana, ritmosOfrecidos, saltarPregunta, seleccionarActividad, seleccionarDias, seleccionarProteina, seleccionarRitmo, ajustarAnioInicio, ajustarAnioNacimiento, ajustarDiaInicio, ajustarDiaNacimiento, ajustarEstatura, ajustarMesInicio, ajustarMesNacimiento, ajustarPesoInicial, anioInicioSeguro, anioNac, bioBannerAnimStyle, bloque1AnimStyle, bloque2AnimStyle, bloque3AnimStyle, celebCheckAnimStyle, celebCtaAnimStyle, celebHeaderAnimStyle, celebRingAnimStyle, clasificacionImc, datosObjetivoActivo, diaInicioSeguro, diaSeguro, edadBadgeAnimStyle, edadCalculada, errorValidacion, esFechaInicioHoy, escena, estaturaCm, fechaInicioEntrenoEfectiva, fechaNacimientoYYYYMMDD, focoNombre, handleAvanzarPaso, handleFinalizarCelebracion, handleRetrocederPaso, heroBadgeAnimStyle, heroCtaAnimStyle, heroPilar1AnimStyle, heroPilar2AnimStyle, heroPilar3AnimStyle, heroRingMidStyle, heroRingOuterStyle, heroTitleAnimStyle, imcCalculado, imcFillAnimStyle, insets, mesInicioSeguro, mesNac, metricaCardAnimStyle, modoEdicion, nivelExperienciaIA, nombre, objetivo, objetivoBannerAnimStyle, onCerrar, pedirCierre, pItem1Style, pItem2Style, pItem3Style, pItem4Style, pItem5Style, pItem6Style, pasaporteCardBorderStyle, perfilConsolidado, pesoInicialKg, resumenTiempoEntreno, saltarOnboarding, seleccionarEmpeceHoy, seleccionarObjetivo, seleccionarSexo, setErrorValidacion, setFocoNombre, setNombre, sexo, timelineAnimStyle });

  return (
    <ModalAccesible
      visible={visible}
      animationType="fade"
      transparent={false}
      statusBarTranslucent
      onRequestClose={() => {
        if (escena === ESCENA_CELEBRACION) {
          handleFinalizarCelebracion();
          return;
        }
        if (escena >= PRIMER_PASO && escena <= ULTIMO_PASO) {
          handleRetrocederPaso();
          return;
        }
        if ((modoEdicion || modo === 'metas') && onCerrar) {
          Keyboard.dismiss();
          pedirCierre();
        }
      }}
    >
      <View style={styles.modalCanvas}>
        {escena === ESCENA_BIENVENIDA && renderEscenaHero()}

        {escena >= PRIMER_PASO && escena <= ULTIMO_PASO && (
          <KeyboardAvoidingView
            style={styles.fullSceneContainer}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            {renderCabeceraWizard()}

            <ScrollView
              ref={scrollAsistenteRef}
              contentContainerStyle={styles.wizardScrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Animated.View style={sceneContainerAnimStyle}>
                {escena === PASO_NOMBRE && renderPasoNombre()}
                {escena === PASO_SEXO && renderPasoSexo()}
                {escena === PASO_NACIMIENTO && renderPasoNacimiento()}
                {escena === PASO_MEDIDAS && renderPaso2Antropometria()}
                {escena === PASO_EXPERIENCIA && renderPaso3Antiguedad()}
                {escena === PASO_OBJETIVO && renderPaso4Objetivo()}
                {escena === PASO_ACTIVIDAD && renderPasoActividad()}
                {escena === PASO_DIAS && renderPasoDias()}
                {escena === PASO_RITMO && renderPasoRitmo()}
                {escena === PASO_PROTEINA && renderPasoProteina()}
                {escena === PASO_GRASA && renderPasoGrasa()}
                {escena === PASO_RESUMEN && renderPasoResumen()}
              </Animated.View>
            </ScrollView>

            {/* Barra Inferior Fija Thumb-Zone (54dp); con el teclado abierto (Android) solo queda el aviso. */}
            {!tecladoAbierto || errorValidacion ? (
              <View
                style={[
                  styles.bottomCtaBar,
                  { paddingBottom: Math.max(insets.bottom, 16) },
                ]}
              >
                {/* Spec 108 (RF-1): con rol de alerta en la web; la key nueva lo vuelve a anunciar. */}
                <AvisoError
                  key={`error-${intentoError}`}
                  mensaje={errorValidacion}
                  style={styles.errorBannerRow}
                  estiloTexto={styles.errorBannerText}
                  tamanoIcono={14}
                  testID="error-alta"
                />

                {tecladoAbierto ? null : (
                  <BotonInteractivo
                    accessibilityLabel={etiquetaCtaWizard()}
                    disabled={guardando}
                    onPress={handleAvanzarPaso}
                    style={[
                      styles.primaryCtaButton,
                      guardando && styles.primaryCtaButtonDisabled,
                    ]}
                  >
                    <Text style={styles.primaryCtaText}>{etiquetaCtaWizard()}</Text>
                    <Feather
                      name={esUltimoDelFlujo ? ICONOS.guardar : 'arrow-right'}
                      size={18}
                      color={TOKENS.colors.textInverse}
                    />
                  </BotonInteractivo>
                )}
              </View>
            ) : null}
          </KeyboardAvoidingView>
        )}

        {escena === ESCENA_CELEBRACION && renderEscenaCelebracion()}
      </View>
    </ModalAccesible>
  );
}

// Spec 128 (RF-2): cerrado, un cambio de pestaña en App no lo vuelve a dibujar.
export default memo(OnboardingBienvenidaModal);
