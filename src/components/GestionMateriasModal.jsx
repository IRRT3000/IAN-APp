import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import Tocable from './base/Tocable';
import ModalAccesible from './ModalAccesible';
import { Text, TextInput } from './base/Texto';
import { Feather } from '@expo/vector-icons';
import { TOKENS } from '../theme/tokens';
import { vibrarSeleccionBascula } from '../services/haptics';
import { useSafeInsets } from '../utils/useSafeInsets';
import { mostrarAlerta } from '../utils/alertUtils';
import { useConfirmarDescarte } from '../utils/useConfirmarDescarte';
import ContadorCaracteres from './base/ContadorCaracteres';
import { MATERIA_MAX } from '../utils/validacionEstudio';
import { conNumero } from '../utils/plural';
import { anunciar } from '../utils/accesibilidad';

export default function GestionMateriasModal({
  visible = false,
  materias = [],
  conteoPorMateria = {},
  onCerrar,
  onCrearMateria,
  onEditarMateria,
  onBorrarMateria,
  // Spec 114 (RF-2): `(id, archivada) => Promise`. Archivar no borra nada: sus sesiones se quedan.
  onArchivarMateria,
}) {
  const insets = useSafeInsets();
  const [archivadasAbiertas, setArchivadasAbiertas] = useState(false);
  const activas = materias.filter((m) => m.archivada !== true);
  const archivadas = materias.filter((m) => m.archivada === true);

  const handleArchivar = async (materia, archivada) => {
    if (typeof onArchivarMateria !== 'function') return;
    try {
      await onArchivarMateria(materia.id, archivada);
      vibrarSeleccionBascula();
      anunciar(archivada ? `${materia.nombre} archivada` : `${materia.nombre} recuperada`);
    } catch (err) {
      mostrarAlerta('Error', err?.message || 'No se pudo cambiar la materia.');
    }
  };

  const [modoCrear, setModoCrear] = useState(false);
  const [nombreNueva, setNombreNueva] = useState('');
  const [categoriaNueva, setCategoriaNueva] = useState('Escuela');
  const [errorFormulario, setErrorFormulario] = useState('');

  const [idMateriaEditando, setIdMateriaEditando] = useState(null);
  const [nombreEditando, setNombreEditando] = useState('');
  const [categoriaEditando, setCategoriaEditando] = useState('Escuela');

  const limpiarFormularioCrear = () => {
    setModoCrear(false);
    setNombreNueva('');
    setCategoriaNueva('Escuela');
    setErrorFormulario('');
  };

  const limpiarFormularioEditar = () => {
    setIdMateriaEditando(null);
    setNombreEditando('');
    setCategoriaEditando('Escuela');
    setErrorFormulario('');
  };

  // Spec 096 (M1): crear compara con vacío; editar, con la materia guardada (por id).
  const materiaEditada = idMateriaEditando ? materias.find((m) => m.id === idMateriaEditando) : null;
  const hayCambios =
    (modoCrear && nombreNueva.trim() !== '') ||
    Boolean(
      materiaEditada &&
        (nombreEditando.trim() !== String(materiaEditada.nombre ?? '').trim() ||
          categoriaEditando !== materiaEditada.categoria)
    );
  const cerrarYLimpiar = () => {
    limpiarFormularioCrear();
    limpiarFormularioEditar();
    if (typeof onCerrar === 'function') onCerrar();
  };
  const pedirCierre = useConfirmarDescarte({ hayCambios, onCerrar: cerrarYLimpiar });

  const handleGuardarNueva = async () => {
    setErrorFormulario('');
    try {
      await onCrearMateria({
        nombre: nombreNueva,
        categoria: categoriaNueva,
      });
      vibrarSeleccionBascula();
      limpiarFormularioCrear();
    } catch (err) {
      setErrorFormulario(err.message || 'Error al crear materia.');
    }
  };

  const handleIniciarEditar = (materia) => {
    vibrarSeleccionBascula();
    setIdMateriaEditando(materia.id);
    setNombreEditando(materia.nombre);
    setCategoriaEditando(materia.categoria);
    setErrorFormulario('');
  };

  const handleGuardarEditar = async () => {
    setErrorFormulario('');
    try {
      await onEditarMateria(idMateriaEditando, {
        nombre: nombreEditando,
        categoria: categoriaEditando,
      });
      vibrarSeleccionBascula();
      limpiarFormularioEditar();
    } catch (err) {
      setErrorFormulario(err.message || 'Error al editar materia.');
    }
  };

  const handleBorrar = (materia) => {
    const totalSesiones = conteoPorMateria[materia.id] || 0;
    if (totalSesiones > 0) {
      mostrarAlerta(
        'No se puede eliminar',
        `La materia "${materia.nombre}" tiene ${conNumero(totalSesiones, 'sesión registrada', 'sesiones registradas')}. No puedes borrar una materia con historial.`
      );
      return;
    }

    mostrarAlerta(
      'Eliminar materia',
      `¿Deseas eliminar "${materia.nombre}"? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await onBorrarMateria(materia.id);
              vibrarSeleccionBascula();
            } catch (err) {
              mostrarAlerta('Error', err.message || 'No se pudo eliminar la materia.');
            }
          },
        },
      ]
    );
  };

  return (
    <ModalAccesible
      visible={visible}
      animationType="slide"
      transparent={false}
      statusBarTranslucent
      onRequestClose={pedirCierre}
    >
      <View style={[styles.contenedor, { paddingTop: insets.top }]}>
        {/* Cabecera */}
        <View style={styles.cabecera}>
          <Tocable
            style={styles.botonCerrar}
            onPress={pedirCierre}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Cerrar modal de gestión de materias"
          >
            <Feather name="x" size={20} color={TOKENS.colors.textSecondary} />
          </Tocable>

          <View style={styles.bloqueTitulo}>
            <Text accessibilityRole="header" aria-level={2} style={styles.titulo}>Gestión de Materias</Text>
            <Text style={styles.subtitulo}>{conNumero(materias.length, 'materia registrada', 'materias registradas')}</Text>
          </View>

          <View style={styles.espaciadorCabecera} />
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 32 }]}
          keyboardShouldPersistTaps="handled"
        >
          {/* Botón para alternar creación */}
          {!modoCrear && !idMateriaEditando ? (
            <Tocable
              accessibilityRole="button" accessibilityLabel="Crear nueva materia"
              style={styles.botonCrearNueva}
              onPress={() => {
                vibrarSeleccionBascula();
                setModoCrear(true);
              }}
            >
              <Feather name="plus" size={16} color={TOKENS.colors.textPrimary} style={{ marginRight: 6 }} />
              <Text style={styles.textoBotonCrearNueva}>Crear nueva materia</Text>
            </Tocable>
          ) : null}

          {/* Formulario de creación */}
          {modoCrear ? (
            <View style={styles.cajaFormulario}>
              <View style={styles.filaHeaderForm}>
                <Text style={styles.etiquetaFormulario}>Nueva materia</Text>
                <Tocable
                  accessibilityRole="button" accessibilityLabel="Cancelar nueva materia"
                  onPress={limpiarFormularioCrear} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Feather name="x" size={16} color={TOKENS.colors.textMuted} />
                </Tocable>
              </View>

              <TextInput
                accessibilityLabel="Nombre de la nueva materia"
                style={styles.input}
                placeholder="Nombre de la materia (ej. Álgebra)"
                placeholderTextColor={TOKENS.colors.textMuted}
                value={nombreNueva}
                onChangeText={setNombreNueva}
                maxLength={MATERIA_MAX}
                autoFocus
              />
              <ContadorCaracteres actual={nombreNueva.length} max={MATERIA_MAX} />

              <View style={styles.filaSelectorCategoria} accessibilityRole="radiogroup" accessibilityLabel="Categoría">
                <Tocable
                  accessibilityRole="radio" accessibilityLabel="Categoría Escuela" aria-checked={categoriaNueva === 'Escuela'}
                  style={[
                    styles.pastillaCategoria,
                    categoriaNueva === 'Escuela' && styles.pastillaCategoriaActiva,
                  ]}
                  onPress={() => {
                    vibrarSeleccionBascula();
                    setCategoriaNueva('Escuela');
                  }}
                >
                  <Text
                    style={[
                      styles.textoPastillaCategoria,
                      categoriaNueva === 'Escuela' && styles.textoPastillaCategoriaActiva,
                    ]}
                  >
                    Escuela
                  </Text>
                </Tocable>

                <Tocable
                  accessibilityRole="radio" accessibilityLabel="Categoría Personal" aria-checked={categoriaNueva === 'Personal'}
                  style={[
                    styles.pastillaCategoria,
                    categoriaNueva === 'Personal' && styles.pastillaCategoriaActiva,
                  ]}
                  onPress={() => {
                    vibrarSeleccionBascula();
                    setCategoriaNueva('Personal');
                  }}
                >
                  <Text
                    style={[
                      styles.textoPastillaCategoria,
                      categoriaNueva === 'Personal' && styles.textoPastillaCategoriaActiva,
                    ]}
                  >
                    Personal
                  </Text>
                </Tocable>
              </View>

              {errorFormulario ? <Text style={styles.textoError}>{errorFormulario}</Text> : null}

              <Tocable
                accessibilityRole="button" accessibilityLabel="Guardar materia"
                style={styles.botonGuardarForm} onPress={handleGuardarNueva}>
                <Text style={styles.textoBotonGuardarForm}>Guardar materia</Text>
              </Tocable>
            </View>
          ) : null}

          {/* Lista de materias */}
          <View style={styles.bloqueLista}>
            <Text style={styles.etiquetaLista}>Materias existentes</Text>

            {activas.length === 0 ? (
              <View style={styles.cajaVacia}>
                <Feather name="book-open" size={28} color={TOKENS.colors.textMuted} style={{ marginBottom: 8 }} />
                <Text style={styles.textoVacio}>
                  {archivadas.length > 0 ? 'Todas tus materias están archivadas.' : 'Aún no has creado materias.'}
                </Text>
                <Text style={styles.subtextoVacio}>
                  {archivadas.length > 0
                    ? 'Recupera una o crea otra para registrar sesiones.'
                    : 'Crea una para registrar tus sesiones de estudio.'}
                </Text>
              </View>
            ) : (
              activas.map((mat) => {
                const enEdicion = idMateriaEditando === mat.id;
                const totalSesiones = conteoPorMateria[mat.id] || 0;

                if (enEdicion) {
                  return (
                    <View key={mat.id} style={styles.cajaFormulario}>
                      <View style={styles.filaHeaderForm}>
                        <Text style={styles.etiquetaFormulario}>Editar materia</Text>
                        <Tocable
                          accessibilityRole="button" accessibilityLabel="Cancelar edición"
                          onPress={limpiarFormularioEditar}>
                          <Feather name="x" size={16} color={TOKENS.colors.textMuted} />
                        </Tocable>
                      </View>

                      <TextInput
                        accessibilityLabel="Nombre de la materia"
                        style={styles.input}
                        value={nombreEditando}
                        onChangeText={setNombreEditando}
                        maxLength={MATERIA_MAX}
                        autoFocus
                      />
                      <ContadorCaracteres actual={(nombreEditando || '').length} max={MATERIA_MAX} />

                      <View style={styles.filaSelectorCategoria} accessibilityRole="radiogroup" accessibilityLabel="Categoría">
                        <Tocable
                          accessibilityRole="radio" accessibilityLabel="Categoría Escuela" aria-checked={categoriaEditando === 'Escuela'}
                          style={[
                            styles.pastillaCategoria,
                            categoriaEditando === 'Escuela' && styles.pastillaCategoriaActiva,
                          ]}
                          onPress={() => {
                            vibrarSeleccionBascula();
                            setCategoriaEditando('Escuela');
                          }}
                        >
                          <Text
                            style={[
                              styles.textoPastillaCategoria,
                              categoriaEditando === 'Escuela' && styles.textoPastillaCategoriaActiva,
                            ]}
                          >
                            Escuela
                          </Text>
                        </Tocable>

                        <Tocable
                          accessibilityRole="radio" accessibilityLabel="Categoría Personal" aria-checked={categoriaEditando === 'Personal'}
                          style={[
                            styles.pastillaCategoria,
                            categoriaEditando === 'Personal' && styles.pastillaCategoriaActiva,
                          ]}
                          onPress={() => {
                            vibrarSeleccionBascula();
                            setCategoriaEditando('Personal');
                          }}
                        >
                          <Text
                            style={[
                              styles.textoPastillaCategoria,
                              categoriaEditando === 'Personal' && styles.textoPastillaCategoriaActiva,
                            ]}
                          >
                            Personal
                          </Text>
                        </Tocable>
                      </View>

                      {errorFormulario ? <Text style={styles.textoError}>{errorFormulario}</Text> : null}

                      <Tocable
                        accessibilityRole="button" accessibilityLabel="Guardar cambios de la materia"
                        style={styles.botonGuardarForm} onPress={handleGuardarEditar}>
                        <Text style={styles.textoBotonGuardarForm}>Guardar cambios</Text>
                      </Tocable>
                    </View>
                  );
                }

                return (
                  <View key={mat.id} style={styles.tarjetaMateria}>
                    <View style={styles.infoMateria}>
                      {/* Spec 179 (R3): dos líneas para que un nombre largo no quede en «Programación …». */}
                      <Text style={styles.nombreMateria} numberOfLines={2}>
                        {mat.nombre}
                      </Text>
                      <View style={styles.filaMetaMateria}>
                        <View style={styles.badgeCategoriaItem}>
                          <Text style={styles.textoBadgeCategoriaItem}>
                            {mat.categoria}
                          </Text>
                        </View>
                        <Text style={styles.textoSesionesMateria}>
                          {totalSesiones === 1 ? '1 sesión' : `${totalSesiones} sesiones`}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.accionesMateria}>
                      <Tocable
                        accessibilityRole="button"
                        style={styles.botonAccionMateria}
                        onPress={() => handleIniciarEditar(mat)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        accessibilityLabel={`Editar materia ${mat.nombre}`}
                      >
                        <Feather name="edit-2" size={15} color={TOKENS.colors.textSecondary} />
                      </Tocable>

                      <Tocable
                        accessibilityRole="button"
                        style={styles.botonAccionMateria}
                        onPress={() => handleArchivar(mat, true)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        accessibilityLabel={`Archivar materia ${mat.nombre}`}
                        accessibilityHint="Deja de salir al registrar; sus sesiones se conservan"
                      >
                        <Feather name="archive" size={15} color={TOKENS.colors.textSecondary} />
                      </Tocable>

                      <Tocable
                        accessibilityRole="button"
                        style={styles.botonAccionMateria}
                        onPress={() => handleBorrar(mat)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        accessibilityLabel={`Eliminar materia ${mat.nombre}`}
                      >
                        <Feather
                          name="trash-2"
                          size={15}
                          color={totalSesiones > 0 ? TOKENS.colors.textMuted : TOKENS.colors.danger}
                        />
                      </Tocable>
                    </View>
                  </View>
                );
              })
            )}
          </View>

          {/* Spec 114 (RF-2): archivadas, plegadas; «Recuperar» las devuelve a los selectores. */}
          {archivadas.length > 0 ? (
            <View style={styles.bloqueArchivadas}>
              <Tocable
                accessibilityRole="button"
                accessibilityLabel={`Archivadas, ${archivadas.length}`}
                aria-expanded={archivadasAbiertas}
                style={styles.filaArchivadas}
                onPress={() => setArchivadasAbiertas((v) => !v)}
              >
                <Text style={styles.etiquetaLista}>{`ARCHIVADAS (${archivadas.length})`}</Text>
                <Feather
                  name={archivadasAbiertas ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color={TOKENS.colors.textSecondary}
                />
              </Tocable>
              {archivadasAbiertas
                ? archivadas.map((mat) => {
                    const totalSesiones = conteoPorMateria[mat.id] || 0;
                    return (
                      <View key={mat.id} style={styles.tarjetaMateria}>
                        <View style={styles.infoMateria}>
                          <Text style={styles.nombreMateria} numberOfLines={1}>
                            {mat.nombre}
                          </Text>
                          <Text style={styles.textoSesionesMateria}>
                            {totalSesiones === 1 ? '1 sesión' : `${totalSesiones} sesiones`}
                          </Text>
                        </View>
                        <Tocable
                          accessibilityRole="button"
                          accessibilityLabel={`Recuperar materia ${mat.nombre}`}
                          style={styles.botonRecuperar}
                          onPress={() => handleArchivar(mat, false)}
                        >
                          <Text style={styles.textoRecuperar}>Recuperar</Text>
                        </Tocable>
                      </View>
                    );
                  })
                : null}
            </View>
          ) : null}
        </ScrollView>
      </View>
    </ModalAccesible>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: TOKENS.colors.canvas,
  },
  cabecera: {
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
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bloqueTitulo: {
    alignItems: 'center',
  },
  titulo: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.base,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  subtitulo: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '600',
    marginTop: 2,
  },
  espaciadorCabecera: {
    width: 44,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: TOKENS.spacing.md,
    gap: 16,
  },
  botonCrearNueva: {
    height: 48,
    borderRadius: TOKENS.radii.md,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoBotonCrearNueva: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.sm,
    fontWeight: '700',
  },
  cajaFormulario: {
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.md,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    padding: 14,
    gap: 10,
  },
  filaHeaderForm: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  etiquetaFormulario: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  input: {
    height: 48,
    backgroundColor: TOKENS.colors.canvas,
    borderRadius: TOKENS.radii.sm,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderControl,
    paddingHorizontal: 12,
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.md,
  },
  filaSelectorCategoria: {
    flexDirection: 'row',
    gap: 8,
  },
  pastillaCategoria: {
    flex: 1,
    height: 40,
    borderRadius: TOKENS.radii.sm,
    backgroundColor: TOKENS.colors.canvas,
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
  textoError: {
    color: TOKENS.colors.danger,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '600',
  },
  botonGuardarForm: {
    height: 44,
    borderRadius: TOKENS.radii.sm,
    backgroundColor: TOKENS.colors.accentWhite,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textoBotonGuardarForm: {
    color: TOKENS.colors.textInverse,
    fontSize: TOKENS.fontSize.sm,
    fontWeight: '700',
  },
  bloqueLista: {
    gap: 10,
  },
  bloqueArchivadas: { gap: 10, marginTop: TOKENS.spacing.lg },
  filaArchivadas: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: TOKENS.touchTarget.minSize,
  },
  botonRecuperar: {
    minHeight: TOKENS.touchTarget.minSize,
    paddingHorizontal: TOKENS.spacing.md,
    borderRadius: TOKENS.radii.sm,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textoRecuperar: { ...TOKENS.typography.callout, fontWeight: '600', color: TOKENS.colors.textPrimary },
  etiquetaLista: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  cajaVacia: {
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.md,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    paddingVertical: 32,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoVacio: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.md,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtextoVacio: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    textAlign: 'center',
    marginTop: 4,
  },
  tarjetaMateria: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.md,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 52,
  },
  infoMateria: {
    flex: 1,
    marginRight: 12,
  },
  nombreMateria: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.md,
    fontWeight: '700',
    marginBottom: 4,
  },
  // Spec 114: con «Archivar» queda menos ancho; a 320 px con letra grande, las sesiones bajan de línea.
  filaMetaMateria: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 8,
    rowGap: 4,
  },
  badgeCategoriaItem: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: TOKENS.radii.xs,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderSubtle,
  },
  textoBadgeCategoriaItem: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  textoSesionesMateria: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '600',
  },
  accionesMateria: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  botonAccionMateria: {
    width: 44,
    height: 44,
    borderRadius: TOKENS.radii.sm,
    backgroundColor: TOKENS.colors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
