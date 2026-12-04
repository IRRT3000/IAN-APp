import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import Tocable from './base/Tocable';
import ModalAccesible from './ModalAccesible';
import { Text, TextInput } from './base/Texto';
import { Feather } from '@expo/vector-icons';
import {
  CATALOGO_EJERCICIOS_BASE,
  GRUPOS_MUSCULARES,
  GRUPOS_MUSCULARES_REGISTRO,
  IMPLEMENTOS,
} from '../constants/catalogoEjercicios';
import { guardarEjercicioPersonalizado } from '../services/storage';
import MiniaturaEjercicio from './MiniaturaEjercicio';
import { vibrarSeleccionBascula } from '../services/haptics';
import { TOKENS } from '../theme/tokens';
import { useSafeInsets } from '../utils/useSafeInsets';
import { actividadCardioDeBusqueda, etiquetaActividad, soloFuerza } from '../utils/cardio';
import Boton from './base/Boton';
import { coincideBusquedaEjercicio, nombreCanonicoEjercicio } from '../utils/nombresEjercicio';
import { normalizarNombre } from '../utils/progresoEjercicio';
import { useConfirmarDescarte } from '../utils/useConfirmarDescarte';

// Spec 157 (CA-2): los chips miden 36 de alto; 4 arriba y abajo llevan el área de toque a 44 sin cambiar su aspecto.
const SLOP_CHIP = { top: 4, bottom: 4, left: 0, right: 0 };

const obtenerIconoImplementoFeather = (implemento) => {
  switch (implemento) {
    case 'Barra':
      return 'activity';
    case 'Mancuerna':
      return 'disc';
    case 'Polea':
      return 'sliders';
    case 'Máquina':
      return 'settings';
    case 'Corporal':
      return 'user';
    default:
      return 'more-horizontal';
  }
};

export default function CatalogoEjerciciosModal({
  visible,
  onCerrar,
  onSeleccionarEjercicio,
  ejerciciosPersonalizados = [],
  onEjercicioPersonalizadoCreado,
  entrenamientos = [],
  enfocarBusqueda = false,
  onRegistrarCardio,
}) {
  const insets = useSafeInsets();
  const inputBusquedaRef = useRef(null);
  const [busqueda, setBusqueda] = useState('');
  const [grupoFiltro, setGrupoFiltro] = useState('Todos');

  useEffect(() => {
    if (visible && enfocarBusqueda) {
      const timer = setTimeout(() => {
        inputBusquedaRef.current?.focus();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [visible, enfocarBusqueda]);

  const [subModalVisible, setSubModalVisible] = useState(false);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoGrupo, setNuevoGrupo] = useState('Pecho');
  const [nuevoImplemento, setNuevoImplemento] = useState('Barra');
  const [errorCreacion, setErrorCreacion] = useState('');
  // Spec 096: valores con los que se abrió «Nuevo ejercicio» (el nombre sugerido no cuenta como cambio).
  const [inicialCrear, setInicialCrear] = useState({ nombre: '', grupo: 'Pecho', implemento: 'Barra' });
  const hayCambiosCrear =
    subModalVisible &&
    (nuevoNombre.trim() !== inicialCrear.nombre ||
      nuevoGrupo !== inicialCrear.grupo ||
      nuevoImplemento !== inicialCrear.implemento);
  const pedirCierreCrear = useConfirmarDescarte({
    hayCambios: hayCambiosCrear,
    onCerrar: () => {
      // Al descartar se reponen el grupo y el implemento con los que se abrió.
      setNuevoGrupo(inicialCrear.grupo);
      setNuevoImplemento(inicialCrear.implemento);
      setSubModalVisible(false);
    },
  });

  const listaCompleta = useMemo(() => {
    return [...ejerciciosPersonalizados, ...CATALOGO_EJERCICIOS_BASE];
  }, [ejerciciosPersonalizados]);

  const listaFiltrada = useMemo(() => {
    return listaCompleta.filter((item) => {
      const coincideGrupo =
        grupoFiltro === 'Todos' || item.grupoMuscular === grupoFiltro;

      if (!coincideGrupo) return false;
      // Spec 112 (I6): sin acentos ni mayúsculas y también por los nombres en inglés («pec deck»).
      return coincideBusquedaEjercicio(item, busqueda);
    });
  }, [listaCompleta, busqueda, grupoFiltro]);

  const ejerciciosRecientes = useMemo(() => {
    if (!Array.isArray(entrenamientos) || entrenamientos.length === 0) return [];
    const nombresVistos = new Set();
    const recientes = [];

    // Spec 097: el cardio no entra en los recientes del catálogo.
    const ordenados = soloFuerza(entrenamientos).sort(
      (a, b) => (b.creadoEn || 0) - (a.creadoEn || 0)
    );

    for (let i = 0; i < ordenados.length; i++) {
      const ent = ordenados[i];
      // Spec 112 (B1): un nombre viejo del catálogo cuenta como el actual.
      const nombreNorm = normalizarNombre(ent.ejercicio);
      if (!nombreNorm || nombresVistos.has(nombreNorm)) continue;
      nombresVistos.add(nombreNorm);

      const coincidencia = listaCompleta.find((item) => normalizarNombre(item.nombre) === nombreNorm);

      if (coincidencia) {
        recientes.push(coincidencia);
      } else {
        recientes.push({
          id: ent.idEjercicio || `reciente-${recientes.length}`,
          nombre: String(nombreCanonicoEjercicio(ent.ejercicio) ?? '').trim(),
          grupoMuscular: ent.grupoMuscular || 'Pecho',
          implemento: ent.implemento || 'Barra',
        });
      }

      if (recientes.length >= 8) break;
    }
    return recientes;
  }, [entrenamientos, listaCompleta]);

  const recientesFiltrados = useMemo(() => {
    if (busqueda.trim().length > 0) return [];
    if (grupoFiltro === 'Todos') return ejerciciosRecientes;
    return ejerciciosRecientes.filter(
      (item) => item.grupoMuscular === grupoFiltro
    );
  }, [ejerciciosRecientes, busqueda, grupoFiltro]);

  // Spec 105 (RF-f3, D6): buscar «caminar», «correr», «bici» o «nadar» ofrece registrarlo como cardio.
  const actividadCardio = typeof onRegistrarCardio === 'function' ? actividadCardioDeBusqueda(busqueda) : null;

  const renderListHeader = () => {
    const botonCardio = actividadCardio ? (
      <View style={styles.contenedorBotonCardio}>
        <Boton
          variante="secundario"
          icono="activity"
          texto={`Registrar «${etiquetaActividad(actividadCardio)}» como cardio`}
          anchoCompleto
          onPress={() => onRegistrarCardio(actividadCardio)}
        />
      </View>
    ) : null;

    // Con una búsqueda escrita no hay recientes, así que el botón y los recientes nunca salen juntos.
    if (botonCardio || recientesFiltrados.length === 0) {
      return botonCardio;
    }

    return (
      <View style={styles.seccionRecientesContenedor}>
        <View style={styles.filaTituloRecientes}>
          <Text style={styles.etiquetaRecientes}>Recientes</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollRecientesContenido}
          keyboardShouldPersistTaps="handled"
        >
          {recientesFiltrados.map((ejercicio) => (
            <Tocable
              key={`reciente-${ejercicio.id || ejercicio.nombre}`}
              style={styles.miniTarjetaReciente}
              onPress={() => {
                vibrarSeleccionBascula();
                onSeleccionarEjercicio(ejercicio);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Ejercicio reciente: ${ejercicio.nombre}`}
            >
              <View style={styles.contenedorMiniaturaReciente}>
                <MiniaturaEjercicio
                  id={ejercicio.id}
                  nombre={ejercicio.nombre}
                  grupoMuscular={ejercicio.grupoMuscular}
                  implemento={ejercicio.implemento}
                  tamano={36}
                />
              </View>

              <View style={styles.infoMiniTarjeta}>
                <Text
                  style={styles.textoNombreReciente}
                  numberOfLines={2}
                  ellipsizeMode="tail"
                >
                  {ejercicio.nombre}
                </Text>
              </View>
            </Tocable>
          ))}
        </ScrollView>
      </View>
    );
  };

  const abrirModalCrear = (nombreSugerido = '') => {
    const nombre = nombreSugerido || busqueda.trim();
    setNuevoNombre(nombre);
    // Spec 307 (CA-6i): con un grupo filtrado, el ejercicio nuevo empieza en ese grupo.
    const grupo = GRUPOS_MUSCULARES_REGISTRO.includes(grupoFiltro) ? grupoFiltro : nuevoGrupo;
    setNuevoGrupo(grupo);
    setInicialCrear({ nombre: nombre.trim(), grupo, implemento: nuevoImplemento });
    setErrorCreacion('');
    setSubModalVisible(true);
  };

  const manejarCrearPersonalizado = async () => {
    const nombreLimpio = nuevoNombre.trim();
    if (nombreLimpio.length < 2) {
      setErrorCreacion(
        'El nombre del ejercicio debe tener al menos 2 caracteres.'
      );
      return;
    }

    try {
      setErrorCreacion('');
      const listaActualizada = await guardarEjercicioPersonalizado({
        nombre: nombreLimpio,
        grupoMuscular: nuevoGrupo,
        implemento: nuevoImplemento,
      });

      if (typeof onEjercicioPersonalizadoCreado === 'function') {
        onEjercicioPersonalizadoCreado(listaActualizada);
      }

      const creado = listaActualizada[0];
      setSubModalVisible(false);
      setNuevoNombre('');
      setErrorCreacion('');

      if (creado && typeof onSeleccionarEjercicio === 'function') {
        onSeleccionarEjercicio(creado);
      }
    } catch (err) {
      setErrorCreacion(
        err?.message || 'Error al guardar el ejercicio personalizado.'
      );
    }
  };

  const seleccionarFiltro = (grupo) => {
    vibrarSeleccionBascula();
    setGrupoFiltro(grupo);
  };

  return (
    <ModalAccesible
      visible={visible}
      animationType="slide"
      transparent={false}
      statusBarTranslucent
      onRequestClose={onCerrar}
    >
      <View style={[styles.contenedorModal, { paddingTop: insets.headerPaddingTop }]}>
        <View style={styles.cabecera}>
          <Text style={styles.tituloModal} accessibilityRole="header" aria-level={2}>
            Catálogo de ejercicios
          </Text>

          <View style={styles.accionesCabecera}>
            <Tocable
              accessibilityRole="button"
              style={styles.botonCrearPildora}
              onPress={() => abrirModalCrear()}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityLabel="Crear ejercicio personalizado"
            >
              <Feather name="plus" size={15} color={TOKENS.colors.textInverse} style={{ marginRight: 4 }} />
              <Text style={styles.textoBotonCrearPildora}>Crear</Text>
            </Tocable>
            <Tocable
              accessibilityRole="button"
              style={styles.botonCerrar}
              onPress={onCerrar}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityLabel="Cerrar"
            >
              <Feather name="x" size={20} color={TOKENS.colors.textPrimary} />
            </Tocable>
          </View>
        </View>

        <View style={styles.barraBusqueda}>
          <Feather
            name="search"
            size={16}
            color={TOKENS.colors.textSecondary}
            style={{ marginRight: 8 }}
          />
          <TextInput
            accessibilityLabel="Buscar ejercicio o implemento"
            ref={inputBusquedaRef}
            style={styles.inputBusqueda}
            placeholder="Buscar por ejercicio o implemento..."
            placeholderTextColor={TOKENS.colors.textMuted}
            value={busqueda}
            onChangeText={setBusqueda}
            autoCorrect={false}
          />
          {busqueda.length > 0 ? (
            <Tocable
              accessibilityRole="button" accessibilityLabel="Borrar búsqueda"
              onPress={() => setBusqueda('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="x" size={16} color={TOKENS.colors.textMuted} />
            </Tocable>
          ) : null}
        </View>

        <View style={styles.contenedorFiltros} accessibilityRole="radiogroup" accessibilityLabel="Filtrar por grupo muscular">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.scrollFiltros}
          >
            {GRUPOS_MUSCULARES.map((grupo) => {
              const activo = grupoFiltro === grupo;
              return (
                <Tocable
                  accessibilityRole="radio" accessibilityLabel={`Filtrar por ${grupo}`} aria-checked={activo}
                  key={`filtro-${grupo}`}
                  style={[
                    styles.chipFiltro,
                    activo && styles.chipFiltroActivo,
                  ]}
                  hitSlop={SLOP_CHIP}
                  onPress={() => seleccionarFiltro(grupo)}
                >
                  <Text
                    style={[
                      styles.textoChipFiltro,
                      activo && styles.textoChipFiltroActivo,
                    ]}
                  >
                    {grupo}
                  </Text>
                </Tocable>
              );
            })}
          </ScrollView>
        </View>

        <FlatList
          data={listaFiltrada}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={[
            styles.listaEjercicios,
            { paddingBottom: insets.bottom + 24 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={renderListHeader}
          renderItem={({ item }) => {
            const iconoFeather = obtenerIconoImplementoFeather(item.implemento);
            return (
              <Tocable
                accessibilityRole="button" accessibilityLabel={`Elegir ${item.nombre}`}
                style={styles.tarjetaEjercicio}
                onPress={() => {
                  vibrarSeleccionBascula();
                  onSeleccionarEjercicio(item);
                }}
              >
                <View style={styles.miniatura}>
                  <MiniaturaEjercicio
                    id={item.id}
                    nombre={item.nombre}
                    grupoMuscular={item.grupoMuscular}
                    implemento={item.implemento}
                    tamano={44}
                  />
                </View>
                <View style={styles.infoEjercicio}>
                  <Text style={styles.nombreEjercicio}>{item.nombre}</Text>
                  <View style={styles.filaSubinfo}>
                    <Text style={styles.grupoMuscular}>
                      {item.grupoMuscular}
                    </Text>
                    <View style={styles.puntoSeparador} />
                    <Feather
                      name={iconoFeather}
                      size={11}
                      color={TOKENS.colors.textSecondary}
                      style={{ marginRight: 4 }}
                    />
                    <Text style={styles.implemento}>{item.implemento}</Text>
                  </View>
                </View>
                <Feather
                  name="chevron-right"
                  size={18}
                  color={TOKENS.colors.textMuted}
                />
              </Tocable>
            );
          }}
          ListEmptyComponent={
            <View style={styles.estadoVacio}>
              <Feather
                name="activity"
                size={34}
                color={TOKENS.colors.textMuted}
                style={{ marginBottom: 12 }}
              />
            </View>
          }
          // Spec 108 (RF-2): la región `polite` está siempre montada (vacía con resultados), así el lector
          // anuncia «No se encontraron ejercicios.» al aparecer. Va en el pie para quedar bajo el icono.
          ListFooterComponent={
            <View style={listaFiltrada.length === 0 ? styles.pieVacio : null}>
              {/* Solo el texto va en la región `polite`: el botón cambia con cada tecla y se anunciaría sin parar. */}
              <View
                testID="region-catalogo-vacio"
                accessibilityLiveRegion="polite"
                role="status"
                aria-live="polite"
              >
                {listaFiltrada.length === 0 ? (
                  <Text style={styles.textoVacio}>No se encontraron ejercicios.</Text>
                ) : null}
              </View>
              {listaFiltrada.length === 0 && busqueda.trim().length > 0 ? (
                <Tocable
                  accessibilityRole="button" accessibilityLabel="Crear ejercicio personalizado con esta búsqueda"
                  style={styles.botonCrearDesdeBusqueda}
                  onPress={() => abrirModalCrear(busqueda.trim())}
                >
                  <Feather
                    name="plus-circle"
                    size={16}
                    color={TOKENS.colors.textPrimary}
                    style={{ marginRight: 8 }}
                  />
                  <Text style={styles.textoCrearDesdeBusqueda}>
                    Crear &quot;{busqueda.trim()}&quot; como nuevo ejercicio
                  </Text>
                </Tocable>
              ) : null}
            </View>
          }
        />

        <ModalAccesible
          visible={subModalVisible}
          animationType="fade"
          transparent={true}
          statusBarTranslucent
          onRequestClose={pedirCierreCrear}
        >
          {/* Spec 307 (CA-6i): en Android `height` encoge la ventana y «Crear y Seleccionar» queda sobre el teclado. */}
          <KeyboardAvoidingView
            style={styles.overlaySubModal}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <View style={styles.cajaSubModal}>
              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                bounces={false}
              >
                <View style={styles.cabeceraSubModal}>
                  <Text style={styles.tituloSubModal} accessibilityRole="header" aria-level={2}>
                    Nuevo ejercicio
                  </Text>
                  <Tocable
                    accessibilityRole="button" accessibilityLabel="Cerrar"
                    style={styles.botonCerrarSubModal}
                    onPress={pedirCierreCrear}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather name="x" size={18} color={TOKENS.colors.textSecondary} />
                  </Tocable>
                </View>

                {errorCreacion ? (
                  <Text style={styles.errorSubModal}>{errorCreacion}</Text>
                ) : null}

                <TextInput
                  accessibilityLabel="Nombre del nuevo ejercicio"
                  style={styles.inputNombrePersonalizado}
                  placeholder="Nombre del ejercicio (ej. Hip Thrust)"
                  placeholderTextColor={TOKENS.colors.textMuted}
                  value={nuevoNombre}
                  onChangeText={(t) => setNuevoNombre(Array.from(t).slice(0, 60).join(''))}
                  maxLength={60}
                />

                <Text style={styles.etiquetaCampo}>Grupo muscular</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }} accessibilityRole="radiogroup" accessibilityLabel="Grupo muscular">
                  {GRUPOS_MUSCULARES_REGISTRO.map((g) => (
                    <Tocable
                      accessibilityRole="radio" accessibilityLabel={`Grupo muscular ${g}`} aria-checked={nuevoGrupo === g}
                      key={`nuevo-g-${g}`}
                      style={[styles.chipOpcion, nuevoGrupo === g && styles.chipOpcionActivo]}
                      hitSlop={SLOP_CHIP}
                      onPress={() => setNuevoGrupo(g)}
                    >
                      <Text style={[styles.textoChipOpcion, nuevoGrupo === g && styles.textoChipOpcionActivo]}>
                        {g}
                      </Text>
                    </Tocable>
                  ))}
                </ScrollView>

                <Text style={styles.etiquetaCampo}>Implemento</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 18 }} accessibilityRole="radiogroup" accessibilityLabel="Implemento">
                  {IMPLEMENTOS.map((imp) => (
                    <Tocable
                      accessibilityRole="radio" accessibilityLabel={`Implemento ${imp}`} aria-checked={nuevoImplemento === imp}
                      key={`nuevo-imp-${imp}`}
                      style={[styles.chipOpcion, nuevoImplemento === imp && styles.chipOpcionActivo]}
                      hitSlop={SLOP_CHIP}
                      onPress={() => setNuevoImplemento(imp)}
                    >
                      <Text style={[styles.textoChipOpcion, nuevoImplemento === imp && styles.textoChipOpcionActivo]}>
                        {imp}
                      </Text>
                    </Tocable>
                  ))}
                </ScrollView>

                <Tocable
                  accessibilityRole="button" accessibilityLabel="Crear ejercicio"
                  style={styles.botonConfirmarCreacion}
                  onPress={manejarCrearPersonalizado}
                >
                  <Text style={styles.textoBotonConfirmar}>Crear y Seleccionar</Text>
                </Tocable>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </ModalAccesible>
      </View>
    </ModalAccesible>
  );
}

const styles = StyleSheet.create({
  contenedorModal: {
    flex: 1,
    backgroundColor: TOKENS.colors.canvas,
  },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: TOKENS.spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: TOKENS.colors.borderDefault,
    backgroundColor: TOKENS.colors.surface,
  },
  accionesCabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.sm,
  },
  botonCerrar: {
    width: TOKENS.touchTarget.minSize,
    height: TOKENS.touchTarget.minSize,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tituloModal: { ...TOKENS.typography.tituloHoja, color: TOKENS.colors.textPrimary },
  botonCrearPildora: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: TOKENS.colors.accentWhite,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: TOKENS.radii.pill,
  },
  textoBotonCrearPildora: {
    color: TOKENS.colors.textInverse,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
  },
  barraBusqueda: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.surfaceElevated,
    marginHorizontal: TOKENS.spacing.md,
    marginTop: 12,
    marginBottom: 8,
    borderRadius: TOKENS.radii.sm,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderControl,
  },
  inputBusqueda: {
    flex: 1,
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.md,
    paddingVertical: 10,
  },
  contenedorFiltros: {
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: TOKENS.colors.borderSubtle,
  },
  scrollFiltros: {
    paddingHorizontal: TOKENS.spacing.md,
  },
  chipFiltro: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    minHeight: 36,
    minWidth: TOKENS.touchTarget.minSize,
    justifyContent: 'center',
  },
  chipFiltroActivo: {
    backgroundColor: TOKENS.colors.accentWhite,
    borderColor: TOKENS.colors.accentWhite,
  },
  textoChipFiltro: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '600',
  },
  textoChipFiltroActivo: {
    color: TOKENS.colors.textInverse,
    fontWeight: '700',
  },
  listaEjercicios: {
    padding: TOKENS.spacing.md,
  },
  // Spec 299: fila con línea fina, sin caja.
  tarjetaEjercicio: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: TOKENS.colors.borderSubtle,
  },
  miniatura: {
    marginRight: TOKENS.spacing.sm + TOKENS.spacing.xs,
  },
  infoEjercicio: {
    flex: 1,
    marginRight: 12,
  },
  nombreEjercicio: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.md,
    fontWeight: '700',
    marginBottom: 4,
  },
  filaSubinfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  grupoMuscular: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '600',
  },
  puntoSeparador: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: TOKENS.colors.textMuted,
    marginHorizontal: 6,
  },
  implemento: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
  },
  estadoVacio: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 48,
    paddingHorizontal: TOKENS.spacing.md,
  },
  // Spec 108 (RF-2): el resto del estado vacío (texto y «Crear…») vive en el pie, dentro de la región viva.
  pieVacio: {
    alignItems: 'center',
    paddingBottom: 48,
    paddingHorizontal: TOKENS.spacing.md,
  },
  textoVacio: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.md,
    marginBottom: 16,
  },
  botonCrearDesdeBusqueda: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
    borderRadius: TOKENS.radii.md,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 6,
  },
  textoCrearDesdeBusqueda: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.sm,
    fontWeight: '700',
  },
  overlaySubModal: {
    flex: 1,
    backgroundColor: TOKENS.colors.scrim,
    justifyContent: 'center',
    padding: 20,
  },
  cajaSubModal: {
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.md,
    padding: 18,
    maxHeight: '90%',
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
  },
  cabeceraSubModal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  botonCerrarSubModal: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tituloSubModal: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.base,
    fontWeight: '700',
  },
  errorSubModal: {
    color: TOKENS.colors.danger,
    fontSize: TOKENS.fontSize.xs,
    marginBottom: 10,
  },
  inputNombrePersonalizado: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.sm,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderControl,
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.md,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 14,
  },
  etiquetaCampo: {
    color: TOKENS.colors.textMuted,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  chipOpcion: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 6,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    minHeight: 36,
    minWidth: TOKENS.touchTarget.minSize,
    justifyContent: 'center',
  },
  chipOpcionActivo: {
    backgroundColor: TOKENS.colors.accentWhite,
    borderColor: TOKENS.colors.accentWhite,
  },
  textoChipOpcion: {
    color: TOKENS.colors.textSecondary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '600',
  },
  textoChipOpcionActivo: {
    color: TOKENS.colors.textInverse,
    fontWeight: '700',
  },
  botonConfirmarCreacion: {
    backgroundColor: TOKENS.colors.accentWhite,
    borderRadius: TOKENS.radii.md,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },
  textoBotonConfirmar: {
    color: TOKENS.colors.textInverse,
    fontSize: TOKENS.fontSize.md,
    fontWeight: '700',
  },
  contenedorBotonCardio: {
    marginBottom: TOKENS.spacing.md,
    paddingTop: TOKENS.spacing.xs,
  },
  seccionRecientesContenedor: {
    marginBottom: TOKENS.spacing.md,
    paddingTop: TOKENS.spacing.xs,
  },
  filaTituloRecientes: {
    paddingHorizontal: 2,
    marginBottom: TOKENS.spacing.sm,
  },
  etiquetaRecientes: {
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0,
    color: TOKENS.colors.textSecondary,
  },
  scrollRecientesContenido: {
    paddingRight: TOKENS.spacing.md,
    gap: TOKENS.spacing.sm,
  },
  miniTarjetaReciente: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 160,
    minHeight: TOKENS.touchTarget.minHeight,
    // Spec 299: chip suave sin borde (control); surfaceInteractive queda para el pulsado.
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.sm,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  contenedorMiniaturaReciente: {
    width: 36,
    height: 36,
    borderRadius: TOKENS.radii.xs,
    overflow: 'hidden',
  },
  infoMiniTarjeta: {
    flex: 1,
    marginLeft: TOKENS.spacing.sm,
    justifyContent: 'center',
  },
  textoNombreReciente: {
    color: TOKENS.colors.textPrimary,
    fontSize: TOKENS.fontSize.xs,
    fontWeight: '600',
    lineHeight: 15,
    letterSpacing: -0.1,
  },
});