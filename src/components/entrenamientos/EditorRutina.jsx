/**
 * Editor de una rutina (Spec 101, RF-4), dentro de la pantalla de rutinas (nunca un modal por nivel; INC-015).
 * Nombre obligatorio y único, de 1 a 12 ejercicios con 1 a 20 series, subir, bajar y quitar, y
 * «Añadir ejercicio» con el catálogo de siempre. Salir con cambios pregunta (Spec 096) y vuelve a la lista.
 * Al guardar: confirmación y vuelta a la lista; si falla la escritura, alerta y el editor sigue abierto.
 */
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Tocable from '../base/Tocable';
import { Feather } from '@expo/vector-icons';
import { Text, TextInput } from '../base/Texto';
import Boton from '../base/Boton';
import InterruptorFila from '../base/InterruptorFila';
import CatalogoEjerciciosModal from '../CatalogoEjerciciosModal';
import { TOKENS } from '../../theme/tokens';
import { anunciar, anunciarError } from '../../utils/accesibilidad';
import { mostrarAlerta } from '../../utils/alertUtils';
import { mostrarConfirmacion } from '../../utils/confirmacionGuardado';
import { useConfirmarDescarte } from '../../utils/useConfirmarDescarte';
import { vibrarError, vibrarSeleccionBascula } from '../../services/haptics';
import { actualizarRutina, guardarRutina } from '../../services/rutinas';
import { MAX_SERIES, REPS_MAX, numeroEstricto } from '../../utils/entradaNumerica';
import { esEjercicioDeTiempo } from '../../utils/ejercicioDeTiempo';
import { pesoATexto } from '../../utils/formatoNumero';
import {
  MAX_EJERCICIOS_RUTINA,
  MENSAJES_RUTINA,
  NOMBRE_RUTINA_MAX,
  SERIES_POR_DEFECTO,
  copiarEjercicioRutina,
  esPesoRutina,
  gruposSuperserie,
  limpiarSuperseries,
  superserieExcedeMaximo,
  textoSeriesRutina,
  validarNombreRutina,
} from '../../utils/rutinas';
import { nombreCanonicoEjercicio } from '../../utils/nombresEjercicio';

const C = TOKENS.colors;
const T = TOKENS.typography;

const huella = (nombre, ejercicios) => JSON.stringify([String(nombre ?? ''), ejercicios]);

// Spec 261 (CA-2): reps objetivo de 1 a 100; el peso, más de 0 y hasta 500 kg con 2 decimales (`esPesoRutina`).
const REPS_RUTINA_MAX = 100;
const ERROR_REPS = `Reps de 1 a ${REPS_RUTINA_MAX}.`;
const ERROR_PESO = 'Peso hasta 500 kg, con 2 decimales como mucho.';
// Spec 268 (CA-1): un ejercicio de tiempo lleva solo «Segundos», de 1 a `REPS_MAX` (el tope que acepta `esRutinaValida`).
const ERROR_SEGUNDOS = 'Segundos de 1 a 200.';
const esDeTiempo = (e) => e?.segundos === true || esEjercicioDeTiempo(e?.ejercicio);

/** Spec 261: copia del ejercicio con el texto crudo de sus campos (con coma; INC-022: nunca se quita nada). */
const conTextos = (e) => ({
  ...copiarEjercicioRutina(e),
  repsTexto: Number.isInteger(e?.repeticiones) && e.repeticiones > 0 ? String(e.repeticiones) : '',
  pesoTexto: typeof e?.pesoKg === 'number' ? pesoATexto(e.pesoKg) : '',
});

/** Spec 261: valores de los campos `{ repeticiones, pesoKg, errorReps, errorPeso }` (vacío es null y vale). */
function leerCampos(e) {
  const repsTexto = String(e?.repsTexto ?? '').trim();
  const pesoTexto = String(e?.pesoTexto ?? '').trim();
  const reps = repsTexto ? numeroEstricto(repsTexto) : null;
  if (esDeTiempo(e)) {
    const segundosOk = reps === null || (Number.isInteger(reps) && reps >= 1 && reps <= REPS_MAX);
    return { repeticiones: segundosOk ? reps : null, pesoKg: null, errorReps: segundosOk ? null : ERROR_SEGUNDOS, errorPeso: null };
  }
  const peso = pesoTexto ? numeroEstricto(pesoTexto) : null;
  const repsOk = reps === null || (Number.isInteger(reps) && reps >= 1 && reps <= REPS_RUTINA_MAX);
  const pesoOk = peso === null || esPesoRutina(peso);
  return {
    repeticiones: repsOk ? reps : null,
    pesoKg: pesoOk ? peso : null,
    errorReps: repsOk ? null : ERROR_REPS,
    errorPeso: pesoOk ? null : ERROR_PESO,
  };
}

/** Spec 261: el ejercicio tal como se guarda (sin los textos; sin peso, sin `pesoKg`). */
function ejercicioParaGuardar(e) {
  const { repeticiones, pesoKg } = leerCampos(e);
  const { pesoKg: _anterior, ...limpio } = copiarEjercicioRutina(e);
  if (esDeTiempo(e)) return { ...limpio, repeticiones, segundos: true };
  return { ...limpio, repeticiones, ...(pesoKg !== null ? { pesoKg } : {}) };
}

/** Botón de icono de 44 pt con `aria-disabled` en los límites. */
function BotonIcono({ icono, etiqueta, deshabilitado = false, onPress, peligro = false }) {
  return (
    <Tocable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      aria-disabled={deshabilitado}
      disabled={deshabilitado}
      estiloDesactivado={false}
      onPress={onPress}
      style={[styles.botonIcono, deshabilitado && styles.botonIconoDeshabilitado]}
    >
      <Feather
        name={icono}
        size={18}
        color={deshabilitado ? C.textMuted : peligro ? C.danger : C.textPrimary}
      />
    </Tocable>
  );
}

export default function EditorRutina({
  inicial,
  modo = 'crear',
  rutinas = [],
  aviso = null,
  entrenamientos = [],
  ejerciciosPersonalizados = [],
  onEjercicioPersonalizadoCreado,
  onGuardado,
  onCancelar,
  cierreRef,
}) {
  const esEdicion = modo === 'editar';
  // Foto de los valores al abrir (el editor se monta en cada apertura): la Spec 096 la compara con lo actual.
  const [base] = useState(() => ({
    id: inicial?.id ?? null,
    nombre: String(inicial?.nombre ?? ''),
    ejercicios: (Array.isArray(inicial?.ejercicios) ? inicial.ejercicios : []).map(conTextos),
  }));
  const [nombre, setNombre] = useState(base.nombre);
  const [ejercicios, setEjercicios] = useState(base.ejercicios);
  const [errores, setErrores] = useState({});
  const [catalogoVisible, setCatalogoVisible] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const guardandoRef = useRef(false);

  const hayCambios = huella(nombre, ejercicios) !== huella(base.nombre, base.ejercicios);
  const pedirCierre = useConfirmarDescarte({ hayCambios, onCerrar: onCancelar });

  // La pantalla de rutinas lleva su Atrás o Escape (onRequestClose) a esta misma pregunta.
  useEffect(() => {
    if (!cierreRef) return undefined;
    cierreRef.current = pedirCierre;
    return () => {
      cierreRef.current = null;
    };
  }, [cierreRef, pedirCierre]);

  const lleno = ejercicios.length >= MAX_EJERCICIOS_RUTINA;
  // Spec 261 (CA-2): un campo inválido se marca junto a él y deshabilita Guardar.
  const campos = ejercicios.map(leerCampos);
  const hayCampoInvalido = ejercicios.some((e, i) =>
    esDeTiempo(e) ? campos[i].errorReps : campos[i].errorReps || campos[i].errorPeso
  );
  // Spec 121: índices que están en una superserie de verdad (con el corte en 3 y sin la marca del último).
  const enSuperserie = new Set(
    gruposSuperserie(ejercicios).flatMap((g) => Array.from({ length: g.fin - g.inicio + 1 }, (_, k) => g.inicio + k))
  );

  const cambiarNombre = (texto) => {
    setNombre(texto);
    if (errores.nombre) setErrores((prev) => ({ ...prev, nombre: null }));
  };

  const cambiarSeries = (indice, delta) => {
    vibrarSeleccionBascula();
    setEjercicios((prev) =>
      prev.map((e, i) =>
        i === indice ? { ...e, series: Math.max(1, Math.min(MAX_SERIES, e.series + delta)) } : e
      )
    );
  };

  /** Spec 261: guarda el texto tal cual (la validación lo lee con `numeroEstricto`). */
  const cambiarCampo = (indice, campo, texto) => {
    setEjercicios((prev) => prev.map((e, i) => (i === indice ? { ...e, [campo]: texto } : e)));
  };

  const mover = (indice, delta) => {
    const destino = indice + delta;
    if (destino < 0 || destino >= ejercicios.length) return;
    vibrarSeleccionBascula();
    setEjercicios((prev) => {
      const resto = prev.filter((_, i) => i !== indice);
      // Spec 121: la marca de superserie del último ejercicio no une con nadie y se quita.
      return limpiarSuperseries([...resto.slice(0, destino), prev[indice], ...resto.slice(destino)]);
    });
    anunciar(`${nombreCanonicoEjercicio(ejercicios[indice].ejercicio)}, posición ${destino + 1} de ${ejercicios.length}`);
  };

  const quitar = (indice) => {
    vibrarSeleccionBascula();
    const quitado = ejercicios[indice];
    setEjercicios((prev) => limpiarSuperseries(prev.filter((_, i) => i !== indice)));
    if (quitado) anunciar(`${nombreCanonicoEjercicio(quitado.ejercicio)} quitado`);
  };

  /** Spec 121 (RF-6): une (o separa) el ejercicio `indice` con el siguiente en una superserie. */
  const cambiarSuperserie = (indice, activa) => {
    vibrarSeleccionBascula();
    setEjercicios((prev) =>
      prev.map((e, i) => {
        if (i !== indice) return e;
        if (activa) return { ...e, superserie: true };
        const { superserie: _quitada, ...resto } = e;
        return resto;
      })
    );
    const a = nombreCanonicoEjercicio(ejercicios[indice]?.ejercicio);
    const b = nombreCanonicoEjercicio(ejercicios[indice + 1]?.ejercicio);
    anunciar(activa ? `${a} y ${b} en superserie` : `${a} y ${b} por separado`);
  };

  const anadirEjercicio = (ejercicio) => {
    setCatalogoVisible(false);
    const nuevo = conTextos({
      ejercicio: ejercicio?.nombre,
      grupoMuscular: ejercicio?.grupoMuscular,
      implemento: ejercicio?.implemento,
      series: SERIES_POR_DEFECTO,
      repeticiones: null,
    });
    if (!nuevo.ejercicio) return;
    setEjercicios((prev) => (prev.length >= MAX_EJERCICIOS_RUTINA ? prev : [...prev, nuevo]));
    if (errores.ejercicios) setErrores((prev) => ({ ...prev, ejercicios: null }));
    anunciar(`${nuevo.ejercicio} añadido`);
  };

  const guardar = async () => {
    if (guardandoRef.current || hayCampoInvalido) return;
    const nuevos = {};
    const v = validarNombreRutina(nombre, rutinas, esEdicion ? base.id : null);
    if (!v.valido) nuevos.nombre = v.error;
    if (ejercicios.length === 0) nuevos.ejercicios = MENSAJES_RUTINA.sinEjercicios;
    if (Object.keys(nuevos).length > 0) {
      setErrores(nuevos);
      // Una sola vez y sin región viva (si no, TalkBack lo lee dos veces).
      anunciarError(Object.values(nuevos).join(' '));
      vibrarError();
      return;
    }
    guardandoRef.current = true;
    setGuardando(true);
    try {
      const aGuardar = ejercicios.map(ejercicioParaGuardar);
      const lista = esEdicion
        ? await actualizarRutina(base.id, { nombre: v.nombre, ejercicios: aGuardar })
        : await guardarRutina({ nombre: v.nombre, ejercicios: aGuardar });
      guardandoRef.current = false;
      setGuardando(false);
      mostrarConfirmacion(esEdicion ? 'Rutina actualizada' : 'Rutina guardada');
      if (typeof onGuardado === 'function') onGuardado(lista);
    } catch (error) {
      guardandoRef.current = false;
      setGuardando(false);
      mostrarAlerta('Error al guardar', error?.message || 'No se pudo guardar la rutina.', [
        { text: 'Entendido', style: 'cancel' },
      ]);
    }
  };

  return (
    <View style={styles.contenedor}>
      {aviso ? (
        <View style={styles.aviso}>
          <Feather name="info" size={16} color={C.textSecondary} />
          <Text style={styles.textoAviso}>{aviso}</Text>
        </View>
      ) : null}

      <Text style={styles.etiqueta}>Nombre</Text>
      <TextInput
        accessibilityLabel="Nombre de la rutina, obligatorio"
        aria-invalid={Boolean(errores.nombre) || undefined}
        style={[styles.input, errores.nombre && styles.inputError]}
        value={nombre}
        onChangeText={cambiarNombre}
        maxLength={NOMBRE_RUTINA_MAX}
        placeholder="Ej. Empuje A"
        placeholderTextColor={C.textMuted}
      />
      {errores.nombre ? <Text style={styles.error}>{errores.nombre}</Text> : null}

      <Text style={[styles.etiqueta, styles.etiquetaEjercicios]}>Ejercicios</Text>
      {ejercicios.map((e, i) => (
        <React.Fragment key={`${e.ejercicio}-${i}`}>
        <View
          style={[
            styles.fila,
            // Spec 121: el ejercicio unido al anterior o al siguiente lleva la barra lateral de la superserie.
            enSuperserie.has(i) ? styles.filaSuperserie : null,
          ]}
        >
          <Text style={styles.nombreEjercicio}>{nombreCanonicoEjercicio(e.ejercicio)}</Text>
          <Text style={styles.series}>{textoSeriesRutina(ejercicioParaGuardar(e))}</Text>
          {esDeTiempo(e) ? (
            <View style={styles.campos}>
              <View style={styles.campo}>
                <Text style={styles.etiquetaCampo}>Segundos</Text>
                <TextInput
                  accessibilityLabel={`Segundos de ${nombreCanonicoEjercicio(e.ejercicio)}`}
                  aria-invalid={Boolean(campos[i].errorReps) || undefined}
                  style={[styles.input, campos[i].errorReps && styles.inputError]}
                  value={e.repsTexto}
                  onChangeText={(t) => cambiarCampo(i, 'repsTexto', t)}
                  keyboardType="number-pad"
                  maxLength={3}
                  placeholder="—"
                  placeholderTextColor={C.textMuted}
                />
                {campos[i].errorReps ? <Text style={styles.error}>{campos[i].errorReps}</Text> : null}
              </View>
            </View>
          ) : (
            <View style={styles.campos}>
              <View style={styles.campo}>
                <Text style={styles.etiquetaCampo}>Reps</Text>
                <TextInput
                  accessibilityLabel={`Repeticiones de ${nombreCanonicoEjercicio(e.ejercicio)}`}
                  aria-invalid={Boolean(campos[i].errorReps) || undefined}
                  style={[styles.input, campos[i].errorReps && styles.inputError]}
                  value={e.repsTexto}
                  onChangeText={(t) => cambiarCampo(i, 'repsTexto', t)}
                  keyboardType="number-pad"
                  maxLength={3}
                  placeholder="—"
                  placeholderTextColor={C.textMuted}
                />
                {campos[i].errorReps ? <Text style={styles.error}>{campos[i].errorReps}</Text> : null}
              </View>
              <View style={styles.campo}>
                <Text style={styles.etiquetaCampo}>Peso (kg)</Text>
                <TextInput
                  accessibilityLabel={`Peso de ${nombreCanonicoEjercicio(e.ejercicio)}`}
                  aria-invalid={Boolean(campos[i].errorPeso) || undefined}
                  style={[styles.input, campos[i].errorPeso && styles.inputError]}
                  value={e.pesoTexto}
                  onChangeText={(t) => cambiarCampo(i, 'pesoTexto', t)}
                  keyboardType="decimal-pad"
                  maxLength={6}
                  placeholder="—"
                  placeholderTextColor={C.textMuted}
                />
                {campos[i].errorPeso ? <Text style={styles.error}>{campos[i].errorPeso}</Text> : null}
              </View>
            </View>
          )}
          <View style={styles.controles}>
            <BotonIcono
              icono="minus"
              etiqueta={`Quitar una serie de ${nombreCanonicoEjercicio(e.ejercicio)}`}
              deshabilitado={e.series <= 1}
              onPress={() => cambiarSeries(i, -1)}
            />
            <BotonIcono
              icono="plus"
              etiqueta={`Añadir una serie a ${nombreCanonicoEjercicio(e.ejercicio)}`}
              deshabilitado={e.series >= MAX_SERIES}
              onPress={() => cambiarSeries(i, 1)}
            />
            <BotonIcono
              icono="arrow-up"
              etiqueta={`Subir ${nombreCanonicoEjercicio(e.ejercicio)}`}
              deshabilitado={i === 0}
              onPress={() => mover(i, -1)}
            />
            <BotonIcono
              icono="arrow-down"
              etiqueta={`Bajar ${nombreCanonicoEjercicio(e.ejercicio)}`}
              deshabilitado={i === ejercicios.length - 1}
              onPress={() => mover(i, 1)}
            />
            <View style={styles.espaciador} />
            <BotonIcono icono="x" etiqueta={`Quitar ${nombreCanonicoEjercicio(e.ejercicio)}`} peligro onPress={() => quitar(i)} />
          </View>
        </View>
        {i < ejercicios.length - 1 ? (
          (() => {
            const activa = e.superserie === true;
            // Spec 121 (B6): solo se desactiva el que formaría un grupo de 4; uno activo siempre se puede apagar.
            const bloqueada = !activa && superserieExcedeMaximo(ejercicios, i);
            return (
              <InterruptorFila
                icono="link"
                titulo="Hacer como superserie con el siguiente"
                valor={activa}
                deshabilitado={bloqueada}
                nota={bloqueada ? 'Máximo 3 por superserie' : undefined}
                onCambiar={(v) => cambiarSuperserie(i, v)}
                style={styles.filaInterruptor}
                testID={`superserie-${i}`}
              />
            );
          })()
        ) : null}
        </React.Fragment>
      ))}
      {errores.ejercicios ? <Text style={styles.error}>{errores.ejercicios}</Text> : null}

      <Boton
        variante="secundario"
        icono="plus"
        anchoCompleto
        texto={lleno ? MENSAJES_RUTINA.limiteEjercicios : 'Añadir ejercicio'}
        etiqueta={lleno ? `${MENSAJES_RUTINA.limiteEjercicios}: no se pueden añadir más` : 'Añadir ejercicio'}
        deshabilitado={lleno}
        onPress={() => {
          vibrarSeleccionBascula();
          setCatalogoVisible(true);
        }}
        style={styles.botonAnadir}
      />

      <View style={styles.pie}>
        <Boton variante="secundario" texto="Cancelar" onPress={pedirCierre} style={styles.botonPie} />
        <Boton
          variante="primario"
          icono="check"
          texto={guardando ? 'Guardando…' : 'Guardar rutina'}
          etiqueta={guardando ? 'Guardando' : 'Guardar rutina'}
          deshabilitado={guardando || hayCampoInvalido}
          onPress={guardar}
          style={styles.botonPie}
        />
      </View>

      <CatalogoEjerciciosModal
        visible={catalogoVisible}
        onCerrar={() => setCatalogoVisible(false)}
        onSeleccionarEjercicio={anadirEjercicio}
        ejerciciosPersonalizados={ejerciciosPersonalizados}
        onEjercicioPersonalizadoCreado={onEjercicioPersonalizadoCreado}
        entrenamientos={entrenamientos}
        enfocarBusqueda={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { paddingBottom: TOKENS.spacing.xl },
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.sm,
    backgroundColor: C.surfaceElevated,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.ms,
    marginBottom: TOKENS.spacing.md,
  },
  textoAviso: { ...T.callout, color: C.textSecondary, flexShrink: 1 },
  etiqueta: { ...T.labelCategory, marginBottom: TOKENS.spacing.sm },
  etiquetaEjercicios: { marginTop: TOKENS.spacing.lg },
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
  fila: {
    backgroundColor: C.surface,
    borderRadius: TOKENS.radii.md,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderDefault,
    padding: TOKENS.spacing.ms,
    marginBottom: TOKENS.spacing.sm,
  },
  filaSuperserie: { borderLeftWidth: 4, borderLeftColor: C.accentWhite },
  filaInterruptor: { marginBottom: TOKENS.spacing.sm, paddingHorizontal: TOKENS.spacing.xs },
  nombreEjercicio: { ...T.headline, color: C.textPrimary },
  series: { ...T.callout, color: C.textSecondary, marginTop: TOKENS.spacing.xs, fontVariant: ['tabular-nums'] },
  campos: { flexDirection: 'row', gap: TOKENS.spacing.sm, marginTop: TOKENS.spacing.sm },
  campo: { flex: 1, minWidth: 0 },
  etiquetaCampo: { ...T.caption, color: C.textSecondary, marginBottom: TOKENS.spacing.xs },
  controles: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: TOKENS.spacing.sm,
    marginTop: TOKENS.spacing.sm,
  },
  botonIcono: {
    width: TOKENS.touchTarget.minSize,
    height: TOKENS.touchTarget.minSize,
    borderRadius: TOKENS.radii.md,
    backgroundColor: C.surfaceElevated,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonIconoDeshabilitado: { borderColor: C.borderDefault },
  espaciador: { flexGrow: 1 },
  botonAnadir: { marginTop: TOKENS.spacing.sm },
  pie: { flexDirection: 'row', gap: TOKENS.spacing.ms, marginTop: TOKENS.spacing.lg },
  botonPie: { flex: 1 },
});
