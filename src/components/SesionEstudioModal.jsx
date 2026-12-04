import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import Tocable from './base/Tocable';
import ModalAccesible from './ModalAccesible';
import { Text, TextInput } from './base/Texto';
import TextoErrorCampo from './base/TextoErrorCampo';
import { mostrarAlerta } from '../utils/alertUtils';
import { Feather } from '@expo/vector-icons';
import { TOKENS } from '../theme/tokens';
import {
  vibrarSeleccionBascula,
  vibrarSerieAgregada,
} from '../services/haptics';
import {
  validarSesionEstudio,
  NIVELES_COMPRENSION,
  MINUTOS_RAPIDOS,
  APUNTES_MAX,
  TEMA_MAX,
  MATERIA_MAX,
  MINUTOS_MAX,
  MENSAJE_MINUTOS,
  materiasActivas,
} from '../utils/validacionEstudio';
import { anunciarError } from '../utils/accesibilidad';
import { useSafeInsets } from '../utils/useSafeInsets';
import { useAlturaTecladoAndroid } from '../utils/useAlturaTecladoAndroid';
import { useConfirmarDescarte } from '../utils/useConfirmarDescarte';
import ContadorCaracteres from './base/ContadorCaracteres';
import { etiquetaFechaConAnioSiOtro } from '../utils/etiquetasFecha';
import { useEscalaEfectiva } from '../utils/escalaTexto';
import { anchoMinChipMinutos, disposicionMinutos } from '../utils/filaMinutos';

const ETIQUETAS_MINUTOS = MINUTOS_RAPIDOS.map((val) => `${val}m`);

export default function SesionEstudioModal({
  visible = false,
  esEdicion = false,
  sesionInicial = null,
  fechaSeleccionada,
  fechaHoy,
  materias = [],
  onCerrar,
  onGuardar,
  onCrearMateria,
  minutosIniciales = null,
  materiaInicial = null,
  avisoMinutos = null,
}) {
  const insets = useSafeInsets();
  const alturaTecladoAndroid = useAlturaTecladoAndroid();
  // Spec 110 (RF-3): con zoom o letra grande, «Otro» baja de línea y, si hace falta, también los chips.
  const escalaTexto = useEscalaEfectiva();
  const [anchoFilaMinutos, setAnchoFilaMinutos] = useState(0);
  const disposicion = disposicionMinutos({ ancho: anchoFilaMinutos, escala: escalaTexto, etiquetas: ETIQUETAS_MINUTOS });
  const enFila = disposicion === 'fila';
  const estiloChipApilado = enFila
    ? null
    : { flexGrow: 1, flexShrink: 0, flexBasis: anchoMinChipMinutos(ETIQUETAS_MINUTOS, escalaTexto) };

  // Spec 114 (B3): el selector no muestra las archivadas, salvo la de la sesión que se edita. La lista
  // completa (`materias`) sigue para validar y resolver nombres.
  const materiasSelector = useMemo(
    () => materiasActivas(materias, esEdicion ? sesionInicial?.materiaId ?? null : null),
    [materias, esEdicion, sesionInicial]
  );

  // Estados del formulario inicializados de forma pura
  // Spec 269 (CA-3): desde el cronómetro, la materia elegida al arrancar si sigue activa.
  const [materiaId, setMateriaId] = useState(() => {
    if (esEdicion && sesionInicial) return sesionInicial.materiaId || '';
    if (materiaInicial && materiasSelector.some((m) => m.id === materiaInicial)) return materiaInicial;
    return materiasSelector[0]?.id || '';
  });
  const [tema, setTema] = useState(
    () => (esEdicion && sesionInicial ? sesionInicial.tema || '' : '')
  );
  const [comprension, setComprension] = useState(
    // Spec 100: la comprensión es opcional; al crear no hay ninguna marcada.
    () => (esEdicion && sesionInicial ? sesionInicial.comprension || null : null)
  );
  const [minutos, setMinutos] = useState(
    () => (esEdicion && sesionInicial ? sesionInicial.minutos || 45 : minutosIniciales ?? 45)
  );
  const [minutosManual, setMinutosManual] = useState(() => {
    if (esEdicion && sesionInicial) {
      const min = sesionInicial.minutos || 45;
      return MINUTOS_RAPIDOS.includes(min) ? '' : String(min);
    }
    // Spec 100: los minutos medidos por el cronómetro van en «Otro» si no coinciden con un chip.
    if (minutosIniciales != null && !MINUTOS_RAPIDOS.includes(minutosIniciales)) return String(minutosIniciales);
    return '';
  });
  const [apuntes, setApuntes] = useState(
    () => (esEdicion && sesionInicial ? sesionInicial.apuntes || '' : '')
  );
  // Spec 096: foto de los valores con los que se abrió para saber si hay cambios sin guardar.
  const [inicial, setInicial] = useState(() => ({ materiaId, tema, comprension, minutos, minutosManual, apuntes }));
  const [errores, setErrores] = useState({});
  // Spec 108 (B2): sube con cada intento fallido para que el mismo error se vuelva a anunciar.
  const [intentoGuardado, setIntentoGuardado] = useState(0);
  const [guardando, setGuardando] = useState(false);
  const guardandoRef = useRef(false);

  // Creación rápida de materia en línea
  const [mostrandoNuevaMateria, setMostrandoNuevaMateria] = useState(false);
  const [nombreNuevaMateria, setNombreNuevaMateria] = useState('');
  const [categoriaNuevaMateria, setCategoriaNuevaMateria] = useState('Escuela');
  const [errorNuevaMateria, setErrorNuevaMateria] = useState('');
  const otrosCambios =
    tema.trim() !== String(inicial.tema).trim() ||
    comprension !== inicial.comprension ||
    minutos !== inicial.minutos ||
    minutosManual !== inicial.minutosManual ||
    apuntes.trim() !== String(inicial.apuntes).trim();
  const hayCambios =
    materiaId !== inicial.materiaId ||
    otrosCambios ||
    (mostrandoNuevaMateria && nombreNuevaMateria.trim() !== '');
  const pedirCierre = useConfirmarDescarte({ hayCambios, onCerrar });

  // Teclado
  const [tecladoVisible, setTecladoVisible] = useState(false);

  useEffect(() => {
    // Spec 035: en iOS se usan los eventos «Will», como en Live Mode, para ir a la par del KeyboardAvoidingView.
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

  const fechaEfectiva = esEdicion && sesionInicial ? sesionInicial.fecha : fechaSeleccionada;

  const handleSeleccionarChipMinutos = (val) => {
    vibrarSeleccionBascula();
    setMinutos(val);
    setMinutosManual('');
    if (errores.minutos) {
      setErrores((prev) => ({ ...prev, minutos: null }));
    }
  };

  // Spec 092: se guarda el texto tal cual; «12,5», «0» o «721» marcan error en vez de convertirse en silencio.
  const handleCambiarMinutosManual = (texto) => {
    const crudo = String(texto ?? '').trim();
    setMinutosManual(crudo);
    if (!crudo) {
      setMinutos(null);
      if (errores.minutos) setErrores((prev) => ({ ...prev, minutos: null }));
      return;
    }
    const num = /^\d+$/.test(crudo) ? Number(crudo) : NaN;
    const valido = Number.isInteger(num) && num >= 1 && num <= MINUTOS_MAX;
    setMinutos(valido ? num : null);
    if (valido) {
      if (errores.minutos) setErrores((prev) => ({ ...prev, minutos: null }));
    } else if (errores.minutos !== MENSAJE_MINUTOS) {
      setErrores((prev) => ({ ...prev, minutos: MENSAJE_MINUTOS }));
      anunciarError(MENSAJE_MINUTOS);
    }
  };

  const handleSeleccionarComprension = (nivel) => {
    vibrarSeleccionBascula();
    // Spec 100: un segundo toque sobre el mismo nivel lo quita.
    setComprension((p) => (p === nivel ? null : nivel));
    if (errores.comprension) {
      setErrores((prev) => ({ ...prev, comprension: null }));
    }
  };

  const handleSeleccionarMateria = (id) => {
    vibrarSeleccionBascula();
    setMateriaId(id);
    if (errores.materiaId) {
      setErrores((prev) => ({ ...prev, materiaId: null }));
    }
  };

  // Una sola creación en curso: el check, Enter y «Guardar sesión» comparten la misma promesa (sin un
  // segundo onCrearMateria por un doble toque o por Enter seguido de guardar).
  const creacionMateriaRef = useRef(null);

  /**
   * Crea la materia del bloque «Nueva materia». Devuelve `{ creada, materias }` (la lista ya con ella)
   * o null si falla; en ese caso deja su error a la vista.
   */
  const crearMateriaPendiente = () => {
    if (creacionMateriaRef.current) return creacionMateriaRef.current;
    const promesa = crearMateria().finally(() => {
      creacionMateriaRef.current = null;
    });
    creacionMateriaRef.current = promesa;
    return promesa;
  };

  const crearMateria = async () => {
    setErrorNuevaMateria('');
    try {
      // Spec 312 (CA-8c): si ya hay una materia activa con ese nombre, se elige esa en vez de mostrar el error.
      const nombreBuscado = nombreNuevaMateria.trim().toLowerCase();
      const existente = materias.find(
        (m) => m.archivada !== true && typeof m.nombre === 'string' && m.nombre.trim().toLowerCase() === nombreBuscado
      );
      const actualizadas = existente
        ? materias
        : await onCrearMateria({
            nombre: nombreNuevaMateria,
            categoria: categoriaNuevaMateria,
          });
      vibrarSeleccionBascula();
      const creada = existente ?? actualizadas[actualizadas.length - 1];
      if (creada) {
        // Crear la materia ya la guarda: por sí sola no cuenta como cambio del formulario.
        if (!otrosCambios && materiaId === inicial.materiaId) {
          setInicial((p) => ({ ...p, materiaId: creada.id }));
        }
        setMateriaId(creada.id);
      }
      setMostrandoNuevaMateria(false);
      setNombreNuevaMateria('');
      setCategoriaNuevaMateria('Escuela');
      return creada ? { creada, materias: actualizadas } : null;
    } catch (err) {
      setErrorNuevaMateria(err.message || 'Error al crear materia.');
      return null;
    }
  };

  const handleGuardarNuevaMateriaRapida = async () => {
    await crearMateriaPendiente();
  };

  const handleGuardar = async () => {
    if (guardandoRef.current) return;

    // Spec 105 (RF-f1): una materia escrita en «Nueva materia» sin tocar el check, y sin otra elegida,
    // se crea primero y la sesión se guarda con ella. El candado se toma antes de crearla.
    let materiaIdEfectiva = materiaId;
    let materiasExistentes = materias;
    const hayCreacionEnCurso = creacionMateriaRef.current !== null;
    if (hayCreacionEnCurso || (mostrandoNuevaMateria && nombreNuevaMateria.trim() && !materiaId)) {
      guardandoRef.current = true;
      const resultado = await crearMateriaPendiente();
      guardandoRef.current = false;
      if (!resultado) return;
      materiaIdEfectiva = resultado.creada.id;
      materiasExistentes = resultado.materias;
    }

    const datos = {
      materiaId: materiaIdEfectiva,
      tema,
      comprension,
      minutos,
      minutosTexto: minutosManual,
      apuntes,
      fecha: fechaEfectiva,
    };

    const validacion = validarSesionEstudio(datos, {
      fechaHoy,
      materiasExistentes,
      esEdicion,
    });

    if (!validacion.valido) {
      setErrores(validacion.errores);
      setIntentoGuardado((n) => n + 1);
      // Spec 108 (B3): en nativo se anuncia una vez; en la web lo leen los textos con rol de alerta.
      anunciarError(Object.values(validacion.errores).filter(Boolean).join(' '));
      return;
    }

    guardandoRef.current = true;
    setGuardando(true);
    setErrores({});

    try {
      await onGuardar(validacion.datos);
      vibrarSerieAgregada();
      onCerrar();
    } catch (err) {
      mostrarAlerta('Error al guardar', err.message || 'No se pudo guardar la sesión de estudio.');
    } finally {
      guardandoRef.current = false;
      setGuardando(false);
    }
  };

  return (
    <ModalAccesible
      visible={visible}
      animationType="slide"
      transparent={false}
      statusBarTranslucent
      onRequestClose={pedirCierre}
    >
      {/* Spec 035: con edge-to-edge la ventana del Modal no encoge con el teclado. iOS usa `padding`; en Android se suma la altura del teclado. */}
      <KeyboardAvoidingView
        testID="teclado-sesion-estudio"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.contenedorModal, { paddingTop: insets.top, paddingBottom: alturaTecladoAndroid }]}
      >
        {/* Cabecera Ergonómica */}
        {/* Spec 312 (CA-8h): título alineado a la izquierda, como las demás hojas. */}
        <View style={styles.cabeceraModal}>
          <View style={styles.bloqueTituloModal}>
            <Text style={styles.tituloModal} accessibilityRole="header" aria-level={2}>
              {esEdicion ? 'Editar sesión' : 'Nueva sesión de estudio'}
            </Text>
            {/* Spec 098: fecha legible («Hoy» o el día elegido, también de semanas anteriores). */}
            <Text style={styles.subtituloModal}>
              {`Fecha: ${fechaEfectiva === fechaHoy ? 'Hoy' : etiquetaFechaConAnioSiOtro(fechaEfectiva, fechaHoy) || fechaEfectiva}`}
            </Text>
          </View>

          <Tocable
            style={styles.botonCerrar}
            onPress={pedirCierre}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
          >
            <Feather name="x" size={20} color={TOKENS.colors.textSecondary} />
          </Tocable>
        </View>

        {/* Formulario con scroll */}
        <ScrollView
          style={styles.scrollFormulario}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: tecladoVisible ? 80 : 160 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* SECCIÓN 1: Materia */}
          <View style={styles.grupoCampo}>
            <View style={styles.filaLabel}>
              <Text style={styles.labelCampo}>Materia</Text>
              {errores.materiaId ? (
                <TextoErrorCampo key={`materiaId-${intentoGuardado}`} style={styles.textoErrorCampo}>{errores.materiaId}</TextoErrorCampo>
              ) : null}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.scrollMaterias}
            >
              {/* Spec 109 (RF-2): los radios de materia van en su propio grupo («Nueva materia» queda fuera). */}
              <View accessibilityRole="radiogroup" accessibilityLabel="Materia" style={styles.filaRadiosMateria}>
              {materiasSelector.map((mat) => {
                const seleccionada = materiaId === mat.id;
                return (
                  <Tocable
                    accessibilityRole="radio" accessibilityLabel={`Materia ${mat.nombre}`} aria-checked={seleccionada}
                    key={mat.id}
                    style={[
                      styles.chipMateria,
                      seleccionada && styles.chipMateriaActivo,
                    ]}
                    onPress={() => handleSeleccionarMateria(mat.id)}
                  >
                    <Text
                      style={[
                        styles.textoChipMateria,
                        seleccionada && styles.textoChipMateriaActivo,
                      ]}
                    >
                      {mat.nombre}
                    </Text>
                  </Tocable>
                );
              })}
              </View>

              <Tocable
                accessibilityRole="button" accessibilityLabel="Nueva materia"
                style={styles.botonAgregarMateriaChip}
                onPress={() => {
                  vibrarSeleccionBascula();
                  setMostrandoNuevaMateria(!mostrandoNuevaMateria);
                }}
              >
                <Feather
                  name="plus"
                  size={13}
                  color={TOKENS.colors.textPrimary}
                  style={{ marginRight: 4 }}
                />
                <Text style={styles.textoBotonAgregarMateria}>Nueva materia</Text>
              </Tocable>
            </ScrollView>

            {/* Formulario en línea de creación de materia */}
            {mostrandoNuevaMateria ? (
              <View style={styles.panelNuevaMateriaEnLinea}>
                <Text style={styles.subtituloNuevaMateria}>Crear materia rápida</Text>
                <TextInput
                  accessibilityLabel="Nombre de la nueva materia"
                  style={styles.inputNombreMateria}
                  placeholder="Nombre de la materia (ej. Cálculo)"
                  placeholderTextColor={TOKENS.colors.textMuted}
                  value={nombreNuevaMateria}
                  onChangeText={setNombreNuevaMateria}
                  maxLength={MATERIA_MAX}
                  returnKeyType="done"
                  onSubmitEditing={handleGuardarNuevaMateriaRapida}
                />
                <ContadorCaracteres actual={nombreNuevaMateria.length} max={MATERIA_MAX} />

                <View style={styles.filaCategoriaNuevaMateria}>
                  <View accessibilityRole="radiogroup" accessibilityLabel="Categoría" style={styles.grupoCategoriaNuevaMateria}>
                  <Tocable
                    accessibilityRole="radio" accessibilityLabel="Categoría Escuela" aria-checked={categoriaNuevaMateria === 'Escuela'}
                    style={[
                      styles.pastillaCategoria,
                      categoriaNuevaMateria === 'Escuela' &&
                        styles.pastillaCategoriaActiva,
                    ]}
                    onPress={() => {
                      vibrarSeleccionBascula();
                      setCategoriaNuevaMateria('Escuela');
                    }}
                  >
                    <Text
                      style={[
                        styles.textoPastillaCategoria,
                        categoriaNuevaMateria === 'Escuela' &&
                          styles.textoPastillaCategoriaActiva,
                      ]}
                    >
                      Escuela
                    </Text>
                  </Tocable>

                  <Tocable
                    accessibilityRole="radio" accessibilityLabel="Categoría Personal" aria-checked={categoriaNuevaMateria === 'Personal'}
                    style={[
                      styles.pastillaCategoria,
                      categoriaNuevaMateria === 'Personal' &&
                        styles.pastillaCategoriaActiva,
                    ]}
                    onPress={() => {
                      vibrarSeleccionBascula();
                      setCategoriaNuevaMateria('Personal');
                    }}
                  >
                    <Text
                      style={[
                        styles.textoPastillaCategoria,
                        categoriaNuevaMateria === 'Personal' &&
                          styles.textoPastillaCategoriaActiva,
                      ]}
                    >
                      Personal
                    </Text>
                  </Tocable>
                  </View>

                  {/* Spec 308 (CA-7a): con el nombre vacío, «Añadir» se ve y queda desactivado. */}
                  <Tocable
                    accessibilityRole="button" accessibilityLabel="Guardar nueva materia"
                    aria-disabled={!nombreNuevaMateria.trim() || undefined}
                    disabled={!nombreNuevaMateria.trim()}
                    estiloDesactivado={false}
                    style={[styles.botonConfirmarNuevaMateria, !nombreNuevaMateria.trim() && styles.botonNuevaMateriaDesactivado]}
                    onPress={handleGuardarNuevaMateriaRapida}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather
                      name="check"
                      size={16}
                      color={nombreNuevaMateria.trim() ? TOKENS.colors.onAccent : TOKENS.colors.textMuted}
                    />
                    {/* Spec 223 */}
                    <Text style={[styles.textoConfirmarNuevaMateria, !nombreNuevaMateria.trim() && styles.textoNuevaMateriaDesactivado]}>Añadir</Text>
                  </Tocable>
                </View>

                {errorNuevaMateria ? (
                  <Text style={styles.textoErrorCampo}>{errorNuevaMateria}</Text>
                ) : null}
              </View>
            ) : null}
          </View>

          {/* SECCIÓN 2: Tema */}
          <View style={styles.grupoCampo}>
            <View style={styles.filaLabel}>
              <Text style={styles.labelCampo}>Tema exacto</Text>
              <Text style={styles.contadorCaracteres}>
                {tema.length}/{TEMA_MAX}
              </Text>
            </View>
            <TextInput
              accessibilityLabel="Tema estudiado"
              style={[styles.inputTexto, errores.tema && styles.inputConError]}
              placeholder="¿Qué estudiaste específicamente?"
              placeholderTextColor={TOKENS.colors.textMuted}
              value={tema}
              onChangeText={(t) => {
                setTema(t);
                if (errores.tema) setErrores((prev) => ({ ...prev, tema: null }));
              }}
              maxLength={TEMA_MAX}
            />
            {errores.tema ? (
              <TextoErrorCampo key={`tema-${intentoGuardado}`} style={styles.textoErrorCampo}>{errores.tema}</TextoErrorCampo>
            ) : null}
          </View>

          {/* SECCIÓN 3: Comprensión */}
          <View style={styles.grupoCampo}>
            <View style={styles.filaLabel}>
              <Text style={styles.labelCampo}>Nivel de comprensión (opcional)</Text>
              {errores.comprension ? (
                <TextoErrorCampo key={`comprension-${intentoGuardado}`} style={styles.textoErrorCampo}>{errores.comprension}</TextoErrorCampo>
              ) : null}
            </View>
            <View
              style={styles.contenedorPastillasComprension}
              accessibilityRole="radiogroup"
              accessibilityLabel="Nivel de comprensión, opcional"
            >
              {NIVELES_COMPRENSION.map((niv) => {
                const activo = comprension === niv;
                return (
                  <Tocable
                    accessibilityRole="radio" accessibilityLabel={`Comprensión: ${niv}`} aria-checked={activo}
                    key={niv}
                    style={[
                      styles.opcionComprension,
                      activo && styles.opcionComprensionActiva,
                    ]}
                    onPress={() => handleSeleccionarComprension(niv)}
                  >
                    <Text
                      numberOfLines={2}
                      style={[
                        styles.textoOpcionComprension,
                        activo && styles.textoOpcionComprensionActiva,
                      ]}
                    >
                      {niv}
                    </Text>
                  </Tocable>
                );
              })}
            </View>
          </View>

          {/* SECCIÓN 4: Tiempo Dedicado (Minutos) */}
          <View style={styles.grupoCampo}>
            <View style={styles.filaLabel}>
              <Text style={styles.labelCampo}>Tiempo dedicado</Text>
              {errores.minutos ? (
                <TextoErrorCampo key={`minutos-${intentoGuardado}`} style={styles.textoErrorCampo}>{errores.minutos}</TextoErrorCampo>
              ) : null}
            </View>
            {/* Spec 310 (CA-5): cronómetro de más de 3 h; se avisa antes de guardar. */}
            <TextoErrorCampo testID="aviso-minutos-cronometro" style={styles.textoErrorCampo}>
              {avisoMinutos}
            </TextoErrorCampo>

            <View
              style={styles.filaChipsMinutos}
              onLayout={(e) => {
                const ancho = e?.nativeEvent?.layout?.width;
                if (Number.isFinite(ancho) && ancho > 0) setAnchoFilaMinutos((previo) => (Math.abs(previo - ancho) < 0.5 ? previo : ancho));
              }}
            >
              {/* Spec 109 (RF-2): los minutos rápidos forman un grupo; «Otro» es un campo aparte. */}
              <View
                accessibilityRole="radiogroup"
                accessibilityLabel="Tiempo dedicado"
                style={[styles.grupoChipsMinutos, !enFila && styles.grupoChipsMinutosApilado]}
              >
              {MINUTOS_RAPIDOS.map((val) => {
                const activo = Number(minutos) === val && !minutosManual;
                return (
                  <Tocable
                    accessibilityRole="radio" accessibilityLabel={`${val} minutos`} aria-checked={activo}
                    key={val}
                    style={[
                      styles.chipMinutos,
                      estiloChipApilado,
                      activo && styles.chipMinutosActivo,
                    ]}
                    onPress={() => handleSeleccionarChipMinutos(val)}
                  >
                    <Text
                      style={[
                        styles.textoChipMinutos,
                        activo && styles.textoChipMinutosActivo,
                      ]}
                    >
                      {val}m
                    </Text>
                  </Tocable>
                );
              })}
              </View>

              <View
                style={[
                  styles.contenedorInputMinutosManual,
                  !enFila && styles.contenedorInputMinutosManualAbajo,
                  errores.minutos && styles.contenedorMinutosConError,
                ]}
              >
                <Feather
                  name="clock"
                  size={12}
                  color={TOKENS.colors.textSecondary}
                  style={{ marginRight: 4 }}
                />
                <TextInput
                  accessibilityLabel="Minutos, otro valor"
                  style={styles.inputMinutosManual}
                  placeholder="Otro"
                  placeholderTextColor={TOKENS.colors.textMuted}
                  keyboardType="number-pad"
                  aria-invalid={Boolean(errores.minutos) || undefined}
                  value={minutosManual}
                  onChangeText={handleCambiarMinutosManual}
                  maxLength={5}
                />
              </View>
            </View>
          </View>

          {/* SECCIÓN 5: Apuntes */}
          <View style={styles.grupoCampo}>
            <View style={styles.filaLabel}>
              <Text style={styles.labelCampo}>Apuntes (opcional)</Text>
              <Text style={styles.contadorCaracteres}>
                {apuntes.trim().length}/{APUNTES_MAX}
              </Text>
            </View>
            <TextInput
              accessibilityLabel="Apuntes de la sesión"
              accessibilityHint="Opcional"
              style={[
                styles.inputTextArea,
                errores.apuntes && styles.inputConError,
              ]}
              placeholder="Notas, fórmulas o conceptos. Con apuntes, la IA puede analizar tu día."
              placeholderTextColor={TOKENS.colors.textMuted}
              value={apuntes}
              onChangeText={(a) => {
                setApuntes(a);
                if (errores.apuntes)
                  setErrores((prev) => ({ ...prev, apuntes: null }));
              }}
              maxLength={APUNTES_MAX}
              multiline
              textAlignVertical="top"
            />
            {errores.apuntes ? (
              <TextoErrorCampo key={`apuntes-${intentoGuardado}`} style={styles.textoErrorCampo}>{errores.apuntes}</TextoErrorCampo>
            ) : null}
          </View>
        </ScrollView>

        {/* Barra Accesoria de Teclado vs Sticky CTA Guardar (Defensa 9) */}
        {tecladoVisible ? (
          <View style={styles.barraAccesoriaTeclado}>
            <Tocable
              accessibilityRole="button" accessibilityLabel="Ocultar teclado"
              style={styles.botonDescartarTeclado}
              onPress={() => Keyboard.dismiss()}
            >
              <Feather
                name="corner-down-left"
                size={15}
                color={TOKENS.colors.textPrimary}
                style={{ marginRight: 6 }}
              />
              <Text style={styles.textoBotonDescartarTeclado}>
                Listo / Ocultar teclado
              </Text>
            </Tocable>
          </View>
        ) : (
          <View
            style={[
              styles.stickyFooterThumbZone,
              { paddingBottom: insets.bottom + 12 },
            ]}
          >
            <Tocable
              style={[
                styles.botonPrimarioGuardar,
                guardando && styles.botonDeshabilitado,
              ]}
              onPress={handleGuardar}
              disabled={guardando}
              estiloDesactivado={false}
              accessibilityRole="button"
              accessibilityLabel={
                guardando
                  ? 'Guardando'
                  : esEdicion
                    ? 'Actualizar sesión de estudio'
                    : 'Guardar sesión de estudio'
              }
            >
              <Feather
                name="check"
                size={18}
                color={TOKENS.colors.onAccent}
                style={{ marginRight: 8 }}
              />
              <Text style={styles.textoBotonPrimarioGuardar}>
                {guardando
                  ? 'Guardando...'
                  : esEdicion
                    ? 'Actualizar sesión'
                    : 'Guardar sesión'}
              </Text>
            </Tocable>
          </View>
        )}
      </KeyboardAvoidingView>
    </ModalAccesible>
  );
}

const styles = StyleSheet.create({
  contenedorModal: {
    flex: 1,
    backgroundColor: TOKENS.colors.canvas,
  },
  cabeceraModal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: TOKENS.spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: TOKENS.colors.borderDefault,
    backgroundColor: TOKENS.colors.surface,
  },
  botonCerrar: {
    width: TOKENS.touchTarget.minSize,
    height: TOKENS.touchTarget.minSize,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bloqueTituloModal: {
    flex: 1,
  },
  tituloModal: { ...TOKENS.typography.tituloHoja, color: TOKENS.colors.textPrimary },
  subtituloModal: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '600',
    marginTop: 2,
  },
  scrollFormulario: {
    flex: 1,
  },
  scrollContent: {
    padding: TOKENS.spacing.md,
    gap: 16,
  },
  grupoCampo: {
    marginBottom: 4,
  },
  filaLabel: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  labelCampo: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  contadorCaracteres: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '600',
  },
  textoErrorCampo: {
    color: TOKENS.colors.danger,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '600',
  },
  scrollMaterias: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  filaRadiosMateria: {
    flexDirection: 'row',
  },
  chipMateria: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: TOKENS.radii.md,
    backgroundColor: TOKENS.colors.surface,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  chipMateriaActivo: {
    backgroundColor: TOKENS.colors.accentWhite,
    borderColor: TOKENS.colors.accentWhite,
  },
  textoChipMateria: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.sm,
    fontWeight: '700',
  },
  textoChipMateriaActivo: {
    color: TOKENS.colors.textInverse,
    fontWeight: '700',
  },
  botonAgregarMateriaChip: {
    flexDirection: 'row',
    height: 44,
    paddingHorizontal: 14,
    borderRadius: TOKENS.radii.md,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  textoBotonAgregarMateria: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
  },
  panelNuevaMateriaEnLinea: {
    marginTop: 6,
    gap: 8,
  },
  subtituloNuevaMateria: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  inputNombreMateria: {
    height: 44,
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.sm,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderControl,
    paddingHorizontal: 12,
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.md,
  },
  filaCategoriaNuevaMateria: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  grupoCategoriaNuevaMateria: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pastillaCategoria: {
    flex: 1,
    height: 40,
    borderRadius: TOKENS.radii.sm,
    backgroundColor: TOKENS.colors.surface,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pastillaCategoriaActiva: {
    backgroundColor: TOKENS.colors.accentWhite,
    borderColor: TOKENS.colors.accentWhite,
  },
  textoPastillaCategoria: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
  },
  textoPastillaCategoriaActiva: {
    color: TOKENS.colors.textInverse,
    fontWeight: '700',
  },
  botonConfirmarNuevaMateria: {
    // Spec 223: check y texto «Añadir».
    minWidth: 44,
    flexDirection: 'row',
    gap: TOKENS.spacing.xs,
    paddingHorizontal: TOKENS.spacing.md,
    height: 40,
    borderRadius: TOKENS.radii.sm,
    // Spec 303 (CA-5): acción en salvia, distinta de la categoría elegida (blanca).
    backgroundColor: TOKENS.colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textoConfirmarNuevaMateria: { ...TOKENS.typography.callout, fontWeight: '600', color: TOKENS.colors.onAccent },
  botonNuevaMateriaDesactivado: { backgroundColor: TOKENS.colors.accentDisabled },
  textoNuevaMateriaDesactivado: { color: TOKENS.colors.textMuted },
  inputTexto: {
    minHeight: 48,
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.md,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderControl,
    paddingHorizontal: 14,
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.md,
    fontWeight: '600',
  },
  inputConError: {
    borderColor: TOKENS.colors.danger,
  },
  contenedorPastillasComprension: {
    flexDirection: 'row',
    gap: 3,
    // Spec 306 (CA-3): todas las celdas con el alto de la más alta.
    alignItems: 'stretch',
  },
  // Spec 302 (CA-4): chip tenue; la activa sigue en `accentWhite`.
  opcionComprension: {
    flex: 1,
    minHeight: TOKENS.touchTarget.minSize,
    backgroundColor: TOKENS.colors.surfaceInteractive,
    borderRadius: TOKENS.radii.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  opcionComprensionActiva: {
    backgroundColor: TOKENS.colors.accentWhite,
  },
  textoOpcionComprension: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    textAlign: 'center',
  },
  textoOpcionComprensionActiva: {
    color: TOKENS.colors.textInverse,
    fontWeight: '700',
  },
  filaChipsMinutos: {
    flexDirection: 'row',
    // Spec 110 (RF-3): `flexWrap` solo surte efecto con las bases en px de `disposicionMinutos`; con
    // `flex: N` (base 0 % en la web) nada baja de línea.
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  // Spec 109: el grupo de chips (5 de flex 1 y sus huecos) es flex 4 frente al flex 1,2 de «Otro».
  grupoChipsMinutos: {
    flexGrow: 4,
    flexShrink: 1,
    flexBasis: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  // Spec 110: sin sitio, el grupo ocupa toda la fila y sus chips bajan de línea con su ancho mínimo.
  grupoChipsMinutosApilado: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: '100%',
    flexWrap: 'wrap',
  },
  chipMinutos: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    height: 44,
    borderRadius: TOKENS.radii.sm,
    backgroundColor: TOKENS.colors.surface,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipMinutosActivo: {
    backgroundColor: TOKENS.colors.accentWhite,
    borderColor: TOKENS.colors.accentWhite,
  },
  textoChipMinutos: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.sm,
    fontWeight: '700',
  },
  textoChipMinutosActivo: {
    color: TOKENS.colors.textInverse,
    fontWeight: '700',
  },
  contenedorInputMinutosManual: {
    flexGrow: 1.2,
    flexShrink: 1,
    flexBasis: 0,
    // Spec 109 (RF-5): toda la caja de «Otro» es zona táctil de 44 (el campo la llena con `stretch`).
    minHeight: TOKENS.touchTarget.minSize,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: TOKENS.borders.widthFocus,
    borderBottomColor: TOKENS.colors.borderControl,
    paddingHorizontal: 8,
  },
  // Spec 299: el error del campo «Otro» va en su raya inferior (el texto de error sigue debajo).
  contenedorMinutosConError: {
    borderBottomColor: TOKENS.colors.danger,
  },
  // Spec 110 (RF-3): «Otro» en su propia fila, a todo el ancho.
  contenedorInputMinutosManualAbajo: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: '100%',
  },
  inputMinutosManual: {
    flex: 1,
    // Spec 110 (RF-3): sin minWidth 0, el <input> de la web mide ~215 px y empuja la fila fuera (INC-018).
    minWidth: 0,
    // Spec 109 (RF-5): llena el alto del contenedor (44).
    alignSelf: 'stretch',
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.sm,
    fontWeight: '700',
    padding: 0,
    marginHorizontal: 0,
  },
  inputTextArea: {
    minHeight: 140,
    maxHeight: 220,
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.md,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderControl,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.md,
    lineHeight: 20,
  },
  barraAccesoriaTeclado: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.borderDefault,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: 'flex-end',
  },
  botonDescartarTeclado: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.surfaceInteractive,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: TOKENS.radii.pill,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
  },
  textoBotonDescartarTeclado: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xs,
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
  },
  botonPrimarioGuardar: {
    height: TOKENS.touchTarget.ctaHeight,
    borderRadius: TOKENS.radii.md,
    // Spec 174 (CA-2): el guardar es el primario del modal, en salvia como en el resto de la app.
    backgroundColor: TOKENS.colors.accent,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  botonDeshabilitado: {
    backgroundColor: TOKENS.colors.accentDisabled,
  },
  textoBotonPrimarioGuardar: {
    color: TOKENS.colors.onAccent,
    fontSize: TOKENS.fontSize.md,
    fontWeight: '700',
  },
});
