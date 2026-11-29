/**
 * Pantalla de rutinas (Spec 101, RF-2 a RF-8): mis rutinas, plantillas y el editor en un solo modal
 * (`vista: 'lista' | 'editor'`; nunca un modal por cada nivel, INC-015). Se monta en cada apertura.
 * Atrás o Escape: en el editor, la pregunta de descarte (vuelve a la lista); en la lista, cierra.
 */
import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import ModalAccesible from '../ModalAccesible';
import { Text } from '../base/Texto';
import EstadoVacio from '../base/EstadoVacio';
import Pulsable from '../base/Pulsable';
import TarjetaRutina from './TarjetaRutina';
import EditorRutina from './EditorRutina';
import { TOKENS } from '../../theme/tokens';
import { useSafeInsets } from '../../utils/useSafeInsets';
import { mostrarAlerta } from '../../utils/alertUtils';
import { ofrecerDeshacer } from '../../utils/deshacer';
import { etiquetaFechaConAnioSiOtro } from '../../utils/etiquetasFecha';
import { obtenerFechaLocal } from '../../utils/dateUtilsLocal';
import { soloFuerza } from '../../utils/cardio';
import { vibrarSeleccionBascula } from '../../services/haptics';
import { cargarRutinas, eliminarRutina, restaurarRutina } from '../../services/rutinas';
import { PROGRAMAS_PLANTILLA, plantillaPorId } from '../../constants/plantillasRutina';
import {
  MAX_RUTINAS,
  MENSAJES_RUTINA,
  copiarEjercicioRutina,
  nombreDisponible,
  rutinaDesdeRegistros,
} from '../../utils/rutinas';

const C = TOKENS.colors;
const T = TOKENS.typography;

/** «Guardar el entreno de hoy como rutina» o «…del 27 de noviembre…». */
export const textoGuardarDia = (fecha) =>
  fecha === obtenerFechaLocal()
    ? 'Guardar el entreno de hoy como rutina'
    : `Guardar el entreno del ${etiquetaFechaConAnioSiOtro(fecha, obtenerFechaLocal(), { conDiaSemana: false })} como rutina`;

/** Acción de arriba: secundaria, de ancho completo y con el texto en varias líneas si hace falta. */
function AccionLista({ icono, texto, deshabilitado = false, onPress }) {
  return (
    <Pulsable
      accessibilityRole="button"
      accessibilityLabel={texto}
      aria-disabled={deshabilitado}
      disabled={deshabilitado}
      onPress={deshabilitado ? undefined : onPress}
      style={({ pressed }) => [
        styles.accion,
        pressed && !deshabilitado && styles.accionPulsada,
        deshabilitado && styles.accionDeshabilitada,
      ]}
    >
      <Feather name={icono} size={16} color={deshabilitado ? C.textMuted : C.textPrimary} />
      <Text style={[styles.textoAccion, deshabilitado && styles.textoAccionDeshabilitada]}>{texto}</Text>
    </Pulsable>
  );
}

export default function ModalRutinas({
  visible,
  fecha,
  registrosDelDia = [],
  entrenamientos = [],
  ejerciciosPersonalizados = [],
  onEjercicioPersonalizadoCreado,
  onEmpezar,
  onCerrar,
}) {
  const insets = useSafeInsets();
  const [rutinas, setRutinas] = useState([]);
  const [vista, setVista] = useState('lista');
  const [editor, setEditor] = useState(null);
  const [aperturaEditor, setAperturaEditor] = useState(0);
  const cierreEditorRef = useRef(null);
  const montadoRef = useRef(true);
  const scrollRef = useRef(null);

  useEffect(() => {
    montadoRef.current = true;
    let vigente = true;
    cargarRutinas().then((lista) => {
      if (vigente) setRutinas(lista);
    });
    return () => {
      vigente = false;
      montadoRef.current = false;
    };
  }, []);

  // Cada cambio de vista empieza arriba.
  useEffect(() => {
    scrollRef.current?.scrollTo?.({ y: 0, animated: false });
  }, [vista]);

  const lleno = rutinas.length >= MAX_RUTINAS;
  const fuerzaDelDia = soloFuerza(registrosDelDia);

  const abrirEditor = (config) => {
    vibrarSeleccionBascula();
    setEditor(config);
    setAperturaEditor((n) => n + 1);
    setVista('editor');
  };

  const volverALista = () => {
    setVista('lista');
    setEditor(null);
  };

  const nuevaRutina = () => abrirEditor({ modo: 'crear', inicial: { nombre: '', ejercicios: [] }, aviso: null });

  const guardarDia = () => {
    const { ejercicios, recortados } = rutinaDesdeRegistros(fuerzaDelDia);
    // Spec 111 (RF-10): Entrenos navega hasta 52 semanas atrás, así que el día puede ser de otro año.
    const base = `Entreno del ${etiquetaFechaConAnioSiOtro(fecha, obtenerFechaLocal(), { conDiaSemana: false })}`;
    abrirEditor({
      modo: 'crear',
      inicial: { nombre: nombreDisponible(base, rutinas), ejercicios },
      aviso: recortados > 0 ? MENSAJES_RUTINA.recortados : null,
    });
  };

  const copiarPlantilla = (plantilla) =>
    abrirEditor({
      modo: 'crear',
      inicial: {
        nombre: nombreDisponible(plantilla.nombre, rutinas),
        ejercicios: plantilla.ejercicios.map(copiarEjercicioRutina),
      },
      aviso: null,
    });

  const editarRutina = (rutina) =>
    abrirEditor({
      modo: 'editar',
      inicial: { id: rutina.id, nombre: rutina.nombre, ejercicios: rutina.ejercicios },
      aviso: null,
    });

  const alGuardar = (lista) => {
    setRutinas(lista);
    volverALista();
  };

  // Spec 094: un toque borra; «Deshacer» la devuelve a su posición durante unos segundos.
  const borrarRutina = async (rutina) => {
    let borrado = null;
    try {
      const lista = await eliminarRutina(rutina.id, {
        alBorrar: (datos) => {
          borrado = datos;
        },
      });
      if (montadoRef.current) setRutinas(lista);
    } catch (error) {
      mostrarAlerta('Error al borrar', error?.message || 'No se pudo borrar la rutina.', [
        { text: 'Entendido', style: 'cancel' },
      ]);
      return;
    }
    if (!borrado) return;
    const { item, indice } = borrado;
    ofrecerDeshacer({
      texto: MENSAJES_RUTINA.borrada,
      onDeshacer: async () => {
        const lista = await restaurarRutina(item, indice);
        // Solo un fallo de restaurar llega al aviso; el refresco falla aparte.
        try {
          if (montadoRef.current) setRutinas(lista);
        } catch {
          // la pantalla ya no está: la próxima apertura vuelve a leer
        }
      },
    });
  };

  const empezar = (rutina) => {
    vibrarSeleccionBascula();
    if (typeof onEmpezar === 'function') onEmpezar(rutina);
  };

  const alPedirCierre = () => {
    if (vista === 'editor') {
      if (typeof cierreEditorRef.current === 'function') cierreEditorRef.current();
      else volverALista();
      return;
    }
    if (typeof onCerrar === 'function') onCerrar();
  };

  const enEditor = vista === 'editor' && editor;
  const titulo = enEditor ? (editor.modo === 'editar' ? 'Editar rutina' : 'Nueva rutina') : 'Rutinas';

  return (
    <ModalAccesible
      visible={visible}
      animationType="slide"
      transparent={false}
      statusBarTranslucent
      onRequestClose={alPedirCierre}
    >
      <View style={[styles.contenedor, { paddingTop: insets.top }]}>
        <View style={styles.cabecera}>
          <Text style={styles.titulo} accessibilityRole="header" aria-level={2}>
            {titulo}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={enEditor ? 'Volver a rutinas' : 'Cerrar rutinas'}
            style={styles.botonCerrar}
            onPress={alPedirCierre}
          >
            <Feather name={enEditor ? 'arrow-left' : 'x'} size={20} color={C.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContenido, { paddingBottom: insets.bottom + TOKENS.spacing.xl }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {enEditor ? (
            <EditorRutina
              key={`editor-${aperturaEditor}`}
              inicial={editor.inicial}
              modo={editor.modo}
              aviso={editor.aviso}
              rutinas={rutinas}
              entrenamientos={entrenamientos}
              ejerciciosPersonalizados={ejerciciosPersonalizados}
              onEjercicioPersonalizadoCreado={onEjercicioPersonalizadoCreado}
              onGuardado={alGuardar}
              onCancelar={volverALista}
              cierreRef={cierreEditorRef}
            />
          ) : (
            <View>
              <View style={styles.acciones}>
                <AccionLista icono="plus" texto="Nueva rutina" deshabilitado={lleno} onPress={nuevaRutina} />
                {fuerzaDelDia.length > 0 ? (
                  <AccionLista icono="save" texto={textoGuardarDia(fecha)} deshabilitado={lleno} onPress={guardarDia} />
                ) : null}
                {lleno ? <Text style={styles.limite}>{MENSAJES_RUTINA.limiteRutinas}</Text> : null}
              </View>

              <View style={styles.encabezado}>
                <Text style={styles.encabezadoTexto} accessibilityRole="header" aria-level={3}>
                  Mis rutinas
                </Text>
                <Text style={styles.conteo}>{`${rutinas.length} de ${MAX_RUTINAS}`}</Text>
              </View>
              {rutinas.length === 0 ? (
                <EstadoVacio icono="list" frase={MENSAJES_RUTINA.vacio} />
              ) : (
                rutinas.map((r) => (
                  <TarjetaRutina
                    key={r.id}
                    rutina={r}
                    onEmpezar={empezar}
                    onEditar={editarRutina}
                    onBorrar={borrarRutina}
                  />
                ))
              )}

              <View style={[styles.encabezado, styles.encabezadoPlantillas]}>
                <Text style={styles.encabezadoTexto} accessibilityRole="header" aria-level={3}>
                  Plantillas
                </Text>
              </View>
              {PROGRAMAS_PLANTILLA.map((programa) => (
                <View key={programa.id} style={styles.programa}>
                  <Text style={styles.tituloPrograma} accessibilityRole="header" aria-level={3}>
                    {programa.titulo}
                  </Text>
                  <Text style={styles.ayudaPrograma}>{programa.ayuda}</Text>
                  {programa.plantillas
                    .map(plantillaPorId)
                    .filter(Boolean)
                    .map((p) => (
                      <TarjetaRutina
                        key={p.id}
                        rutina={p}
                        esPlantilla
                        limiteAlcanzado={lleno}
                        onEmpezar={empezar}
                        onCopiar={copiarPlantilla}
                      />
                    ))}
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </View>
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
  titulo: { ...T.title2, color: C.textPrimary, flexShrink: 1 },
  botonCerrar: {
    width: TOKENS.touchTarget.minSize,
    height: TOKENS.touchTarget.minSize,
    borderRadius: TOKENS.touchTarget.minSize / 2,
    backgroundColor: C.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { flex: 1 },
  scrollContenido: { padding: TOKENS.spacing.md },
  acciones: { gap: TOKENS.spacing.sm, marginBottom: TOKENS.spacing.lg },
  accion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.sm,
    minHeight: TOKENS.touchTarget.minSize,
    paddingHorizontal: TOKENS.spacing.md,
    paddingVertical: TOKENS.spacing.sm,
    borderRadius: TOKENS.radii.md,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderStrong,
    backgroundColor: C.surfaceElevated,
  },
  accionPulsada: { backgroundColor: C.surfaceInteractive },
  accionDeshabilitada: { backgroundColor: C.accentDisabled, borderColor: C.accentDisabled },
  textoAccion: { ...T.callout, fontWeight: '600', color: C.textPrimary, flexShrink: 1 },
  textoAccionDeshabilitada: { color: C.textMuted },
  limite: { ...T.caption, color: C.textSecondary },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: TOKENS.touchTarget.minSize,
    marginBottom: TOKENS.spacing.sm,
  },
  encabezadoPlantillas: { marginTop: TOKENS.spacing.lg },
  encabezadoTexto: { ...T.label, color: C.textMuted },
  conteo: { ...T.caption, color: C.textSecondary, fontVariant: ['tabular-nums'] },
  programa: { marginBottom: TOKENS.spacing.md },
  tituloPrograma: { ...T.headline, color: C.textPrimary },
  ayudaPrograma: { ...T.callout, color: C.textSecondary, marginTop: TOKENS.spacing.xs, marginBottom: TOKENS.spacing.ms },
});
