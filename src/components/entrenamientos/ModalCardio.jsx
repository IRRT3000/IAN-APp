/**
 * Registrar o editar un cardio (Spec 097, RF-2 y RF-5): actividad, minutos y distancia opcional.
 * Pantalla completa con el mismo manejo del teclado que SesionEstudioModal (Spec 035).
 * Guarda aquí mismo; si falla, avisa con mostrarAlerta y el modal sigue abierto.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import Tocable from '../base/Tocable';
import { Feather } from '@expo/vector-icons';
import ModalAccesible from '../ModalAccesible';
import { Text, TextInput } from '../base/Texto';
import TextoErrorCampo from '../base/TextoErrorCampo';
import Chip from '../base/Chip';
import Boton from '../base/Boton';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { useAlturaTecladoAndroid } from '../../utils/useAlturaTecladoAndroid';
import { anunciarError } from '../../utils/accesibilidad';
import { mostrarAlerta } from '../../utils/alertUtils';
import { useConfirmarDescarte } from '../../utils/useConfirmarDescarte';
import { etiquetaFechaConAnioSiOtro } from '../../utils/etiquetasFecha';
import { obtenerFechaLocal } from '../../utils/dateUtilsLocal';
import { vibrarError, vibrarSeleccionBascula } from '../../services/haptics';
import { actualizarCardio, guardarCardio } from '../../services/storage';
import {
  ACTIVIDADES_CARDIO,
  NOMBRE_CARDIO_MAX,
  esCardio,
  formularioCardioCambiado,
  formularioCardioInicial,
  validarCardio,
} from '../../utils/cardio';

const C = TOKENS.colors;
const T = TOKENS.typography;

/** Spec 108 (RF-3): orden de los campos en pantalla, para enfocar el primero que falla. */
export const ORDEN_CAMPOS_CARDIO = ['actividad', 'nombre', 'minutos', 'distancia'];

/** Primer campo con error en el orden de la pantalla, o null. */
export const primerCampoConError = (errores) => ORDEN_CAMPOS_CARDIO.find((c) => Boolean(errores?.[c])) ?? null;

/** Enfoca el nodo: si es el grupo de radios (en la web, un div), su primer radio. */
const enfocarNodo = (nodo) => {
  if (!nodo) return;
  const radio = typeof nodo.querySelector === 'function' ? nodo.querySelector('[role="radio"]') : null;
  const destino = radio || nodo;
  if (typeof destino.focus === 'function') destino.focus();
};

/** «Hoy» o «viernes 27 de noviembre». */
const textoDia = (fecha) => {
  const hoy = obtenerFechaLocal();
  return fecha === hoy ? 'Hoy' : etiquetaFechaConAnioSiOtro(fecha, hoy) || String(fecha || '');
};

export default function ModalCardio({
  visible,
  fecha,
  registroEditando = null,
  actividadInicial = null,
  // Spec 125: minutos ya puestos al crear (la caminata del plan «Caminar y movilidad»).
  minutosIniciales = null,
  onGuardado,
  onCerrar,
}) {
  const insets = useSafeInsets();
  const alturaTecladoAndroid = useAlturaTecladoAndroid();
  const esEdicion = esCardio(registroEditando);
  // Foto del formulario al abrir (el modal se monta en cada apertura): la Spec 096 la compara con el actual.
  const [inicial] = useState(() => formularioCardioInicial(registroEditando, actividadInicial, minutosIniciales));
  const [form, setForm] = useState(inicial);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const guardandoRef = useRef(false);
  const [tecladoVisible, setTecladoVisible] = useState(false);
  // Spec 108 (B2): sube con cada intento fallido para que el mismo error se vuelva a anunciar.
  const [intentoGuardado, setIntentoGuardado] = useState(0);
  // Spec 108 (RF-3): refs de los campos, en el orden de ORDEN_CAMPOS_CARDIO.
  const refActividad = useRef(null);
  const refNombre = useRef(null);
  const refMinutos = useRef(null);
  const refDistancia = useRef(null);

  useEffect(() => {
    // Spec 035: en iOS los eventos «Will», para ir a la par del KeyboardAvoidingView.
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

  const fechaDelRegistro = esEdicion ? registroEditando.fecha : fecha;

  // Spec 092 / INC-022: se guarda el texto tal cual; la validación decide (nunca un replace que cambie el valor).
  const cambiar = (campo, errorCampo) => (texto) => {
    setForm((prev) => ({ ...prev, [campo]: texto }));
    if (errores[errorCampo]) setErrores((prev) => ({ ...prev, [errorCampo]: null }));
  };

  const elegirActividad = (id) => {
    vibrarSeleccionBascula();
    setForm((prev) => ({ ...prev, actividad: id }));
    if (errores.nombre || errores.actividad) setErrores((prev) => ({ ...prev, nombre: null, actividad: null }));
  };

  // Spec 096: cualquier salida sin guardar pregunta si el formulario cambió desde que se abrió.
  const cerrar = useConfirmarDescarte({ hayCambios: formularioCardioCambiado(inicial, form), onCerrar });

  const guardar = async () => {
    if (guardandoRef.current) return;
    const resultado = validarCardio(form);
    if (!resultado.valido) {
      setErrores(resultado.errores);
      // Una sola vez y sin región viva (si no, TalkBack lo lee dos veces).
      anunciarError(Object.values(resultado.errores).filter(Boolean).join(' '));
      vibrarError();
      setIntentoGuardado((n) => n + 1);
      // Spec 108 (RF-3): el foco va al primer campo con error, cuando ya se pintó.
      const refs = { actividad: refActividad, nombre: refNombre, minutos: refMinutos, distancia: refDistancia };
      const campo = primerCampoConError(resultado.errores);
      if (campo) setTimeout(() => enfocarNodo(refs[campo].current), 0);
      return;
    }
    guardandoRef.current = true;
    setGuardando(true);
    try {
      const lista = esEdicion
        ? await actualizarCardio(registroEditando.id, resultado.datos)
        : await guardarCardio(resultado.datos, fechaDelRegistro);
      guardandoRef.current = false;
      setGuardando(false);
      if (typeof onGuardado === 'function') onGuardado(lista, esEdicion);
    } catch (error) {
      guardandoRef.current = false;
      setGuardando(false);
      mostrarAlerta('Error al guardar', error?.message || 'No se pudo guardar el cardio.', [
        { text: 'Entendido', style: 'cancel' },
      ]);
    }
  };

  const titulo = esEdicion ? 'Editar cardio' : 'Registrar cardio';

  return (
    <ModalAccesible visible={visible} animationType="slide" transparent={false} statusBarTranslucent onRequestClose={cerrar}>
      {/* Spec 035: con edge-to-edge la ventana del Modal no encoge con el teclado. iOS usa `padding`; en Android se suma la altura del teclado. */}
      <KeyboardAvoidingView
        testID="teclado-cardio"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.contenedor, { paddingTop: insets.top, paddingBottom: alturaTecladoAndroid }]}
      >
        <View style={styles.cabecera}>
          <Text style={styles.titulo} accessibilityRole="header" aria-level={2}>
            {titulo}
          </Text>
          <Tocable
            accessibilityRole="button"
            accessibilityLabel="Cerrar sin guardar"
            style={styles.botonCerrar}
            onPress={cerrar}
          >
            <Feather name="x" size={20} color={C.textSecondary} />
          </Tocable>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContenido}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.etiqueta}>Actividad</Text>
          <View ref={refActividad} accessibilityRole="radiogroup" accessibilityLabel="Actividad" style={styles.filaChips}>
            {ACTIVIDADES_CARDIO.map((a) => (
              <Chip
                key={a.id}
                etiqueta={a.etiqueta}
                seleccionado={form.actividad === a.id}
                onPress={() => elegirActividad(a.id)}
              />
            ))}
          </View>
          {errores.actividad ? (
            <TextoErrorCampo key={`actividad-${intentoGuardado}`} style={[styles.error, styles.errorActividad]}>
              {errores.actividad}
            </TextoErrorCampo>
          ) : null}

          {form.actividad === 'otra' ? (
            <View style={styles.campo}>
              <Text style={styles.etiqueta}>Nombre de la actividad</Text>
              <TextInput
                ref={refNombre}
                accessibilityLabel="Nombre de la actividad, obligatorio"
                aria-invalid={Boolean(errores.nombre) || undefined}
                style={[styles.input, errores.nombre && styles.inputError]}
                value={form.nombreOtra}
                onChangeText={cambiar('nombreOtra', 'nombre')}
                // Margen para los espacios de los extremos: el tope de 40 se valida sobre el texto recortado.
                maxLength={NOMBRE_CARDIO_MAX + 20}
                placeholder="Ej. Remo, elíptica, baile"
                placeholderTextColor={C.textMuted}
              />
              {errores.nombre ? (
                <TextoErrorCampo key={`nombre-${intentoGuardado}`} style={styles.error}>
                  {errores.nombre}
                </TextoErrorCampo>
              ) : null}
            </View>
          ) : null}

          <View style={styles.campo}>
            <Text style={styles.etiqueta}>Minutos</Text>
            <TextInput
              ref={refMinutos}
              accessibilityLabel="Minutos, obligatorio"
              aria-invalid={Boolean(errores.minutos) || undefined}
              style={[styles.input, errores.minutos && styles.inputError]}
              keyboardType="number-pad"
              value={form.minutosTexto}
              onChangeText={cambiar('minutosTexto', 'minutos')}
              placeholder="Ej. 30"
              placeholderTextColor={C.textMuted}
            />
            {errores.minutos ? (
              <TextoErrorCampo key={`minutos-${intentoGuardado}`} style={styles.error}>
                {errores.minutos}
              </TextoErrorCampo>
            ) : null}
          </View>

          <View style={styles.campo}>
            <Text style={styles.etiqueta}>Distancia (km, opcional)</Text>
            <TextInput
              ref={refDistancia}
              accessibilityLabel="Distancia en kilómetros, opcional"
              aria-invalid={Boolean(errores.distancia) || undefined}
              style={[styles.input, errores.distancia && styles.inputError]}
              keyboardType="decimal-pad"
              value={form.distanciaTexto}
              onChangeText={cambiar('distanciaTexto', 'distancia')}
              placeholder="Ej. 2,5"
              placeholderTextColor={C.textMuted}
            />
            {errores.distancia ? (
              <TextoErrorCampo key={`distancia-${intentoGuardado}`} style={styles.error}>
                {errores.distancia}
              </TextoErrorCampo>
            ) : null}
          </View>

          <View style={styles.filaDia} accessible accessibilityLabel={`Día: ${textoDia(fechaDelRegistro)}`}>
            <Feather name="calendar" size={16} color={C.textSecondary} />
            <Text style={styles.textoDia}>{textoDia(fechaDelRegistro)}</Text>
          </View>
        </ScrollView>

        <View style={[styles.pie, { paddingBottom: tecladoVisible ? TOKENS.spacing.ms : insets.bottom + TOKENS.spacing.ms }]}>
          <Boton variante="secundario" texto="Cancelar" onPress={cerrar} style={styles.botonPie} />
          <Boton
            variante="primario"
            icono="check"
            texto={guardando ? 'Guardando…' : 'Guardar'}
            etiqueta={guardando ? 'Guardando' : 'Guardar'}
            deshabilitado={guardando}
            onPress={guardar}
            style={styles.botonPie}
          />
        </View>
      </KeyboardAvoidingView>
    </ModalAccesible>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: C.canvas },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: TOKENS.spacing.md,
    paddingVertical: TOKENS.spacing.ms,
    borderBottomWidth: TOKENS.borders.width,
    borderBottomColor: C.borderDefault,
    backgroundColor: C.surface,
  },
  titulo: { ...T.title, color: C.textPrimary, flexShrink: 1 },
  botonCerrar: {
    width: TOKENS.touchTarget.minSize,
    height: TOKENS.touchTarget.minSize,
    borderRadius: TOKENS.touchTarget.minSize / 2,
    backgroundColor: C.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { flex: 1 },
  scrollContenido: { padding: TOKENS.spacing.md, paddingBottom: TOKENS.spacing.xl },
  etiqueta: { ...T.labelCategory, marginBottom: TOKENS.spacing.sm },
  filaChips: { flexDirection: 'row', flexWrap: 'wrap', gap: TOKENS.spacing.sm, marginBottom: TOKENS.spacing.lg },
  campo: { marginBottom: TOKENS.spacing.lg },
  input: {
    backgroundColor: C.surfaceElevated,
    borderColor: C.borderControl,
    borderWidth: TOKENS.borders.width,
    borderRadius: TOKENS.radii.md,
    color: C.textPrimary,
    paddingHorizontal: TOKENS.spacing.ms,
    minHeight: TOKENS.touchTarget.minSize,
    ...T.body,
  },
  inputError: { borderColor: C.danger },
  error: { ...T.caption, color: C.danger, marginTop: TOKENS.spacing.xs },
  errorActividad: { marginTop: -TOKENS.spacing.md, marginBottom: TOKENS.spacing.lg },
  filaDia: { flexDirection: 'row', alignItems: 'center', gap: TOKENS.spacing.sm, minHeight: TOKENS.touchTarget.minSize },
  textoDia: { ...T.callout, color: C.textSecondary },
  pie: {
    flexDirection: 'row',
    gap: TOKENS.spacing.ms,
    paddingHorizontal: TOKENS.spacing.md,
    paddingTop: TOKENS.spacing.ms,
    borderTopWidth: TOKENS.borders.width,
    borderTopColor: C.borderDefault,
    backgroundColor: C.canvas,
  },
  botonPie: { flex: 1 },
});
