import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Platform,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { Text } from './base/Texto';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import * as ImagePicker from 'expo-image-picker';
import { Feather } from '@expo/vector-icons';
import SelectorSemanal from './SelectorSemanal';
import ModalAnalisisComida from './ModalAnalisisComida';
import ModalComidaManual, { TIPOS_COMIDA } from './ModalComidaManual';
import ModalMetaNutricion from './ModalMetaNutricion';
import FotoPersistida from './FotoPersistida';
import { eliminarFoto, persistirFoto } from '../services/fotosStorage';
import { mostrarAlerta } from '../utils/alertUtils';
import {
  actualizarComida,
  cargarComidas,
  cargarMetaNutricion,
  eliminarComida,
  guardarComida,
  guardarMetaNutricion,
  obtenerFechaLocal,
} from '../services/storage';
import {
  calcularMetaNutricional,
  calcularProgreso,
  resolverMetaActiva,
} from '../utils/metaNutricional';
import {
  vibrarConfirmacionBorrado,
  vibrarInicioPresionBorrado,
  vibrarSeleccionBascula,
  vibrarExito,
} from '../services/haptics';
import { TOKENS } from '../theme/tokens';
import { anunciar } from '../utils/accesibilidad';
import { reproducirSonido } from '../services/sonidos';

const DURACION_PULSACION_BORRADO_MS = 1000;

function CapsulaBorradoSeguroNutricion({ onBorrar, onAvisoCorto }) {
  const progreso = useSharedValue(0);
  const timerRef = useRef(null);
  const presionadoLargoRef = useRef(false);

  const handlePressIn = () => {
    presionadoLargoRef.current = false;
    vibrarInicioPresionBorrado();
    progreso.value = withTiming(1, { duration: DURACION_PULSACION_BORRADO_MS });
    timerRef.current = setTimeout(() => {
      presionadoLargoRef.current = true;
      vibrarConfirmacionBorrado();
      reproducirSonido('borrado');
      onBorrar();
      progreso.value = withTiming(0, { duration: 150 });
    }, DURACION_PULSACION_BORRADO_MS);
  };

  const handlePressOut = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    if (!presionadoLargoRef.current) {
      progreso.value = withTiming(0, { duration: 180 });
      if (typeof onAvisoCorto === 'function') {
        onAvisoCorto();
      }
    }
  };

  const estiloFill = useAnimatedStyle(() => ({
    width: `${progreso.value * 100}%`,
  }));

  return (
    <TouchableOpacity
      accessibilityRole="button" accessibilityLabel="Borrar comida" accessibilityHint="Mantén pulsado un segundo para borrar, o usa la acción Borrar del lector de pantalla"
      accessibilityActions={[{ name: 'borrar', label: 'Borrar' }]}
      onAccessibilityAction={(evento) => {
        if (evento.nativeEvent.actionName === 'borrar') onBorrar();
      }}
      activeOpacity={0.9}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.capsulaBorradoContenedor}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    >
      <Animated.View style={[styles.capsulaBorradoFill, estiloFill]} />
      <View style={styles.capsulaBorradoContenido}>
        <Feather name="trash-2" size={12} color={TOKENS.colors.danger} />
        <Text style={styles.capsulaBorradoTexto}>1s</Text>
      </View>
    </TouchableOpacity>
  );
}

export default function NutricionView({
  comidasExternas,
  perfilUsuario = null,
  onComidaRegistrada,
  onAbrirEdicionPerfil,
}) {
  const [fechaSeleccionada, setFechaSeleccionada] = useState(obtenerFechaLocal());
  const [tipoSeleccionado, setTipoSeleccionado] = useState('Desayuno');
  const [comidasInternas, setComidasInternas] = useState([]);
  const [modalAnalisisVisible, setModalAnalisisVisible] = useState(false);
  const [borradorFoto, setBorradorFoto] = useState(null);
  const [avisoBorradoId, setAvisoBorradoId] = useState(null);
  const [modalManual, setModalManual] = useState({ visible: false, comida: null });
  const [modalMetaVisible, setModalMetaVisible] = useState(false);
  const [metaGuardada, setMetaGuardada] = useState({ modo: 'auto' });
  const timerAvisoRef = useRef(null);

  const fechaHoy = obtenerFechaLocal();
  const esHoy = fechaSeleccionada === fechaHoy;

  const listaComidas = Array.isArray(comidasExternas)
    ? comidasExternas
    : comidasInternas;

  const sincronizarComidas = useCallback(async () => {
    const guardadas = await cargarComidas();
    setComidasInternas(guardadas);
  }, []);

  useEffect(() => {
    if (!Array.isArray(comidasExternas)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- spec futura
      sincronizarComidas();
    }
  }, [comidasExternas, sincronizarComidas]);

  useEffect(() => {
    let activo = true;
    cargarMetaNutricion().then((meta) => {
      if (activo) setMetaGuardada(meta);
    });
    return () => {
      activo = false;
    };
  }, []);

  const metaActiva = useMemo(
    () => resolverMetaActiva(perfilUsuario, metaGuardada),
    [perfilUsuario, metaGuardada]
  );
  const metaAutomatica = useMemo(() => calcularMetaNutricional(perfilUsuario), [perfilUsuario]);

  useEffect(() => {
    return () => {
      if (timerAvisoRef.current) {
        clearTimeout(timerAvisoRef.current);
      }
    };
  }, []);

  // Extraer días con comida para los puntos de actividad del selector semanal
  const diasConComida = useMemo(() => {
    return Array.from(
      new Set(listaComidas.map((item) => item.fecha).filter(Boolean))
    );
  }, [listaComidas]);

  // Filtrar comidas del día seleccionado
  const comidasDelDia = useMemo(
    () => listaComidas.filter((item) => item.fecha === fechaSeleccionada),
    [listaComidas, fechaSeleccionada]
  );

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

  const mostrarAvisoToqueCorto = (idComida) => {
    if (!esHoy) return;
    setAvisoBorradoId(idComida);
    if (timerAvisoRef.current) {
      clearTimeout(timerAvisoRef.current);
    }
    timerAvisoRef.current = setTimeout(() => {
      setAvisoBorradoId(null);
    }, 2500);
  };

  const ejecutarBorradoComida = async (idComida) => {
    try {
      const listaActualizada = await eliminarComida(idComida);
      setAvisoBorradoId(null);
      if (typeof onComidaRegistrada === 'function') {
        onComidaRegistrada(listaActualizada);
      } else {
        setComidasInternas(listaActualizada);
      }
    } catch (error) {
      mostrarAlerta(
        'Error al eliminar',
        error?.message || 'No se pudo eliminar la comida.',
        [{ text: 'Entendido', style: 'cancel' }]
      );
    }
  };

  const solicitarConfirmacionBorrado = (item) => {
    if (!esHoy) return;
    setAvisoBorradoId(null);
    const nombreMostrar = item.nombre || item.descripcion || item.tipo;
    mostrarAlerta(
      'Eliminar registro de comida',
      `¿Deseas eliminar "${nombreMostrar}"?\n\nEsta acción borrará el registro de calorías y macros de tu historial.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => ejecutarBorradoComida(item.id),
        },
      ]
    );
  };

  const solicitarPermisoCamara = async () => {
    if (Platform.OS === 'web') {
      return true;
    }
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    return status === 'granted';
  };

  const tomarFoto = async () => {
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
      setBorradorFoto({ uri: asset.uri, base64: asset.base64 });
      setModalAnalisisVisible(true);
    }
  };

  const seleccionarDeGaleria = async () => {
    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
      base64: true,
    });

    if (!resultado.canceled && resultado.assets?.[0]) {
      const asset = resultado.assets[0];
      setBorradorFoto({ uri: asset.uri, base64: asset.base64 });
      setModalAnalisisVisible(true);
    }
  };

  const handleGuardarComidaDesdeModal = async (comidaNormalizada) => {
    let uriFotoPersistida = '';
    let comidaGuardada = false;
    try {
      // Copia la foto a almacenamiento permanente antes de guardar (Spec 020, plan §6).
      uriFotoPersistida = await persistirFoto(borradorFoto?.uri || '', 'comidas');
      const nuevaComida = {
        tipo: tipoSeleccionado,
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
        uriFoto: uriFotoPersistida,
        fotoUri: uriFotoPersistida,
        fecha: obtenerFechaLocal(),
      };

      const listaActualizada = await guardarComida(nuevaComida);
      comidaGuardada = true;
      anunciar('Comida guardada en tu día');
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
            fecha: obtenerFechaLocal(),
          });
      anunciar(comidaEditada ? 'Comida actualizada' : 'Comida guardada en tu día');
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

  const handleGuardarMeta = async (meta) => {
    try {
      const guardada = await guardarMetaNutricion(meta);
      setMetaGuardada(guardada);
      anunciar(guardada.modo === 'auto' ? 'Meta automática activada' : 'Meta guardada');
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

  const progresoKcal = calcularProgreso(totalesDia.calorias, metaActiva.calorias);
  const etiquetaProgreso = `Calorías: ${totalesDia.calorias} de ${metaActiva.calorias} kilocalorías${
    progresoKcal.exceso > 0 ? `, ${progresoKcal.exceso} sobre la meta` : ''
  }`;

  const handleCerrarModal = () => {
    setModalAnalisisVisible(false);
    setBorradorFoto(null);
  };

  return (
    <View style={styles.contenedor}>
      <View style={styles.encabezado}>
        <Text style={styles.titulo}>Nutrición Editorial</Text>
        <Text style={styles.subtitulo}>
          Ojo Nutricional Multimodal con Gemini · Fecha: {fechaSeleccionada}
        </Text>

        {/* Insignia de Calibración Biométrica IA (Spec 010) */}
        <TouchableOpacity
          accessibilityRole="button" accessibilityLabel="Editar perfil biométrico"
          style={styles.insigniaCalibracionIA}
          activeOpacity={typeof onAbrirEdicionPerfil === 'function' ? 0.8 : 1}
          disabled={typeof onAbrirEdicionPerfil !== 'function'}
          onPress={onAbrirEdicionPerfil}
        >
          <Feather
            name="cpu"
            size={12}
            color={TOKENS.colors.textPrimary}
            style={{ marginRight: 6 }}
          />
          <Text style={styles.textoInsigniaCalibracionIA} numberOfLines={1}>
            Calibrado IA · Objetivo: {perfilUsuario?.objetivo || 'Mantenimiento'} ·{' '}
            {Number(
              perfilUsuario?.pesoKgActual ?? perfilUsuario?.pesoKgBase ?? 74
            ).toFixed(1)}{' '}
            kg
          </Text>
          {typeof onAbrirEdicionPerfil === 'function' ? (
            <Feather
              name="sliders"
              size={11}
              color={TOKENS.colors.textSecondary}
              style={{ marginLeft: 'auto' }}
            />
          ) : null}
        </TouchableOpacity>
      </View>

      {/* Selector Semanal Superior (Spec 007) */}
      <SelectorSemanal
        fechaSeleccionada={fechaSeleccionada}
        onSeleccionarFecha={setFechaSeleccionada}
        diasConActividad={diasConComida}
      />

      {/* Banner de Modo Solo Lectura si no es hoy */}
      {!esHoy ? (
        <View style={styles.bannerModoHistorial}>
          <Feather
            name="clock"
            size={13}
            color={TOKENS.colors.textSecondary}
            style={{ marginRight: 8 }}
          />
          <Text style={styles.textoModoHistorial}>
            Historial ({fechaSeleccionada}) · Modo solo lectura. Días pasados no pueden modificarse.
          </Text>
        </View>
      ) : null}

      {/* Grid de 4 Macros Monocromos */}
      <View style={styles.tarjetaTotales}>
        <View style={styles.bloqueTotalPrincipal}>
          <Text style={styles.etiquetaTotalPrincipal}>
            {esHoy ? 'CALORÍAS TOTALES' : `CALORÍAS (${fechaSeleccionada})`}
          </Text>
          <Text style={styles.valorTotalPrincipal}>{totalesDia.calorias}</Text>
          <Text style={styles.unidadTotalPrincipal}>
            {`${totalesDia.calorias} / ${metaActiva.calorias} kcal`}
          </Text>
          <View
            style={styles.pistaProgreso}
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={etiquetaProgreso}
            aria-valuemin={0}
            aria-valuemax={metaActiva.calorias}
            aria-valuenow={Math.min(totalesDia.calorias, metaActiva.calorias)}
          >
            <View
              style={[styles.rellenoProgreso, { width: `${Math.round(progresoKcal.porcentaje * 100)}%` }]}
            />
          </View>
          {progresoKcal.exceso > 0 ? (
            <Text style={styles.textoExceso}>{`+${progresoKcal.exceso} kcal sobre la meta`}</Text>
          ) : null}
        </View>

        <View style={styles.filaMacros}>
          <View style={styles.bloqueMacro}>
            <Text style={styles.etiquetaMacro}>PROTEÍNAS</Text>
            <Text style={styles.valorMacro}>{totalesDia.proteinas}g</Text>
            <Text style={styles.metaMacro}>{`${totalesDia.proteinas} / ${metaActiva.proteinas} g`}</Text>
          </View>
          <View style={styles.divisorMacro} />
          <View style={styles.bloqueMacro}>
            <Text style={styles.etiquetaMacro}>CARBOHIDRATOS</Text>
            <Text style={styles.valorMacro}>{totalesDia.carbohidratos}g</Text>
            <Text style={styles.metaMacro}>{`${totalesDia.carbohidratos} / ${metaActiva.carbohidratos} g`}</Text>
          </View>
          <View style={styles.divisorMacro} />
          <View style={styles.bloqueMacro}>
            <Text style={styles.etiquetaMacro}>GRASAS</Text>
            <Text style={styles.valorMacro}>{totalesDia.grasas}g</Text>
            <Text style={styles.metaMacro}>{`${totalesDia.grasas} / ${metaActiva.grasas} g`}</Text>
          </View>
        </View>

        <View style={styles.pieTotales}>
          <Text style={styles.textoOrientativo}>
            {metaActiva.modo === 'manual' ? 'Meta propia.' : 'Meta automática según tu perfil.'} Estimación
            orientativa, no es consejo médico.
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Editar meta diaria"
            style={styles.botonEditarMeta}
            onPress={() => setModalMetaVisible(true)}
          >
            <Feather name="sliders" size={14} color={TOKENS.colors.textPrimary} style={{ marginRight: 6 }} />
            <Text style={styles.textoEditarMeta}>Editar meta</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Sección de Captura y Escaneo: Únicamente activa hoy */}
      {esHoy ? (
        <>
          <View style={styles.seccionTipoComida}>
            <Text style={styles.etiquetaSeccion}>TIPO DE COMIDA</Text>
            <View style={styles.filaTiposComida}>
              {TIPOS_COMIDA.map((tipo) => {
                const activo = tipoSeleccionado === tipo;
                return (
                  <TouchableOpacity
                    accessibilityRole="radio" accessibilityLabel={`Tipo de comida: ${tipo}`} aria-checked={activo}
                    key={tipo}
                    style={[
                      styles.botonTipoComida,
                      activo && styles.botonTipoComidaActivo,
                    ]}
                    onPress={() => {
                      vibrarSeleccionBascula();
                      setTipoSeleccionado(tipo);
                    }}
                  >
                    <Text
                      style={[
                        styles.textoTipoComida,
                        activo && styles.textoTipoComidaActivo,
                      ]}
                    >
                      {tipo}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.seccionAcciones}>
            <TouchableOpacity
              accessibilityRole="button" accessibilityLabel="Escanear comida con la cámara"
              style={[styles.botonCaptura, styles.botonCamara]}
              onPress={tomarFoto}
              disabled={modalAnalisisVisible}
              aria-disabled={modalAnalisisVisible || undefined}
              activeOpacity={0.8}
            >
              <Feather
                name="camera"
                size={18}
                color={TOKENS.colors.textInverse}
                style={{ marginRight: 8 }}
              />
              <Text style={styles.textoBotonCamara}>Cámara</Text>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button" accessibilityLabel="Elegir foto de comida de la galería"
              style={[styles.botonCaptura, styles.botonGaleria]}
              onPress={seleccionarDeGaleria}
              disabled={modalAnalisisVisible}
              aria-disabled={modalAnalisisVisible || undefined}
              activeOpacity={0.8}
            >
              <Feather
                name="image"
                size={18}
                color={TOKENS.colors.textPrimary}
                style={{ marginRight: 8 }}
              />
              <Text style={styles.textoBotonGaleria}>Galería</Text>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button" accessibilityLabel="Registrar comida a mano, sin foto"
              style={[styles.botonCaptura, styles.botonGaleria, styles.botonManual]}
              onPress={() => setModalManual({ visible: true, comida: null })}
              disabled={modalAnalisisVisible}
              aria-disabled={modalAnalisisVisible || undefined}
              activeOpacity={0.8}
            >
              <Feather
                name="edit-3"
                size={18}
                color={TOKENS.colors.textPrimary}
                style={{ marginRight: 8 }}
              />
              <Text style={styles.textoBotonGaleria}>Manual</Text>
            </TouchableOpacity>
          </View>
        </>
      ) : null}



      {/* Listado de Comidas del Día */}
      <View style={styles.seccionHistorial}>
        <Text style={styles.etiquetaSeccion}>
          {esHoy
            ? `REGISTROS DE HOY (${comidasDelDia.length})`
            : `REGISTROS DEL DÍA (${comidasDelDia.length})`}
        </Text>
      </View>

      <FlatList
        data={comidasDelDia}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listaContenido}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const foto = item.uriFoto || item.fotoUri;
          const tituloComida = item.nombre || item.descripcion || item.tipo;
          const prot = item.proteinas ?? item.macros?.proteinas ?? 0;
          const carb = item.carbohidratos ?? item.macros?.carbohidratos ?? 0;
          const gras = item.grasas ?? item.macros?.grasas ?? 0;
          // Solo el cuerpo es táctil: la cápsula de borrado queda fuera para no anidar botones (Spec 028).
          const CuerpoTarjeta = esHoy ? TouchableOpacity : View;
          const propsCuerpo = esHoy
            ? {
                accessibilityRole: 'button',
                accessibilityLabel: `Editar ${tituloComida}`,
                accessibilityHint: 'Abre el formulario para corregir nombre, tipo, calorías y macros',
                activeOpacity: 0.8,
                onPress: () => setModalManual({ visible: true, comida: item }),
              }
            : {};

          return (
            <View style={styles.tarjetaComida}>
              <View style={styles.cabeceraComida}>
                <View style={styles.badgeTipoComida}>
                  <Text style={styles.textoBadgeTipoComida}>
                    {item.tipo?.toUpperCase()}
                  </Text>
                </View>

                {esHoy ? (
                  <CapsulaBorradoSeguroNutricion
                    onBorrar={() => solicitarConfirmacionBorrado(item)}
                    onAvisoCorto={() => mostrarAvisoToqueCorto(item.id)}
                  />
                ) : (
                  <View style={styles.badgeSoloLecturaItem}>
                    <Feather
                      name="lock"
                      size={10}
                      color={TOKENS.colors.textMuted}
                      style={{ marginRight: 4 }}
                    />
                    <Text style={styles.textoBadgeSoloLecturaItem}>Historial</Text>
                  </View>
                )}
              </View>

              <CuerpoTarjeta
                style={styles.cuerpoTarjetaComida}
                {...propsCuerpo}
              >
                {foto ? (
                  <FotoPersistida
                    uri={foto}
                    style={styles.miniaturaComida}
                    resizeMode="cover"
                  />
                ) : null}

                <View style={styles.infoTarjetaComida}>
                  <Text style={styles.descripcionComida}>{tituloComida}</Text>

                  <View style={styles.filaMetricasComida}>
                    <View style={styles.bloqueKcalComida}>
                      <Text style={styles.valorKcalComida}>{item.calorias} kcal</Text>
                    </View>
                    <Text style={styles.textoMacrosDesglose}>
                      P: {prot}g · C: {carb}g · G: {gras}g
                    </Text>
                  </View>
                </View>
                {esHoy ? (
                  <Feather name="edit-2" size={14} color={TOKENS.colors.textMuted} style={{ marginLeft: 8 }} />
                ) : null}
              </CuerpoTarjeta>

              {item.detalles && String(item.detalles).trim().length > 0 ? (
                <View style={styles.bloqueDetallesIA}>
                  <View style={styles.filaCabeceraDetallesIA}>
                    <Feather
                      name="target"
                      size={11}
                      color={TOKENS.colors.textSecondary}
                      style={{ marginRight: 5 }}
                    />
                    <Text style={styles.etiquetaDetallesIA}>
                      EVALUACIÓN BIOMÉTRICA IA
                    </Text>
                  </View>
                  <Text style={styles.textoDetallesIA}>
                    {String(item.detalles).trim()}
                  </Text>
                </View>
              ) : null}

              {avisoBorradoId === item.id ? (
                <View style={styles.bannerAvisoBorrado}>
                  <Feather
                    name="alert-circle"
                    size={12}
                    color={TOKENS.colors.danger}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.textoAvisoBorrado}>
                    Mantén presionado 1 segundo para eliminar esta comida
                  </Text>
                </View>
              ) : null}
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.estadoVacio}>
            <Feather
              name="pie-chart"
              size={32}
              color={TOKENS.colors.textMuted}
              style={{ marginBottom: 12 }}
            />
            <Text style={styles.textoVacio}>
              {esHoy
                ? 'No hay comidas registradas hoy.'
                : `No registraste comidas en este día (${fechaSeleccionada}).`}
            </Text>
            {esHoy ? (
              <Text style={styles.subtextoVacio}>
                Toma una foto de tu plato para desglosar calorías y macros con IA, o regístrala a mano.
              </Text>
            ) : null}
          </View>
        }
      />

      <ModalComidaManual
        key={`manual-${modalManual.comida?.id ?? 'nueva'}-${modalManual.visible}`}
        visible={modalManual.visible}
        comidaInicial={modalManual.comida}
        tipoInicial={tipoSeleccionado}
        onCerrar={() => setModalManual({ visible: false, comida: null })}
        onGuardar={handleGuardarManual}
      />

      <ModalMetaNutricion
        key={`meta-${modalMetaVisible}`}
        visible={modalMetaVisible}
        metaActiva={metaActiva}
        metaAutomatica={metaAutomatica}
        onCerrar={() => setModalMetaVisible(false)}
        onGuardar={handleGuardarMeta}
      />

      <ModalAnalisisComida
        key={borradorFoto?.uri || 'modal-comida'}
        visible={modalAnalisisVisible}
        fotoUri={borradorFoto?.uri}
        fotoBase64={borradorFoto?.base64}
        tipoComida={tipoSeleccionado}
        perfilUsuario={perfilUsuario}
        onCambiarFoto={tomarFoto}
        onCerrar={handleCerrarModal}
        onGuardar={handleGuardarComidaDesdeModal}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: TOKENS.colors.canvas,
  },
  encabezado: {
    marginBottom: 10,
  },
  titulo: {
    color: TOKENS.colors.textPrimary,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  subtitulo: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  insigniaCalibracionIA: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.sm,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginTop: 8,
  },
  textoInsigniaCalibracionIA: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    flex: 1,
    marginRight: 6,
  },
  bannerModoHistorial: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.sm,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
  },
  textoModoHistorial: {
    flex: 1,
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
  tarjetaTotales: {
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.md,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    elevation: 2,
  },
  bloqueTotalPrincipal: {
    alignItems: 'center',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: TOKENS.colors.borderSubtle,
  },
  etiquetaTotalPrincipal: {
    color: TOKENS.colors.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  valorTotalPrincipal: {
    color: TOKENS.colors.textPrimary,
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginVertical: 2,
  },
  unidadTotalPrincipal: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
  },
  filaMacros: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
  },
  bloqueMacro: {
    flex: 1,
    alignItems: 'center',
  },
  divisorMacro: {
    width: 1,
    height: 24,
    backgroundColor: TOKENS.colors.borderSubtle,
  },
  etiquetaMacro: {
    color: TOKENS.colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  valorMacro: {
    color: TOKENS.colors.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    marginTop: 2,
  },
  seccionTipoComida: {
    marginBottom: 14,
  },
  etiquetaSeccion: {
    color: TOKENS.colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  filaTiposComida: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  botonTipoComida: {
    flex: 1,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.sm,
    paddingVertical: 8,
    marginHorizontal: 2,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
  },
  botonTipoComidaActivo: {
    backgroundColor: TOKENS.colors.accentWhite,
    borderColor: TOKENS.colors.accentWhite,
  },
  textoTipoComida: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  textoTipoComidaActivo: {
    color: TOKENS.colors.textInverse,
    fontWeight: '800',
  },
  seccionAcciones: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  botonCaptura: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: TOKENS.radii.md,
    elevation: 2,
  },
  botonCamara: {
    backgroundColor: TOKENS.colors.accentWhite,
    marginRight: 8,
  },
  textoBotonCamara: {
    color: TOKENS.colors.textInverse,
    fontSize: 13,
    fontWeight: '800',
  },
  botonManual: {
    marginLeft: 8,
  },
  pistaProgreso: {
    alignSelf: 'stretch',
    height: 6,
    borderRadius: 3,
    backgroundColor: TOKENS.colors.surfaceElevated,
    marginTop: 10,
    overflow: 'hidden',
  },
  rellenoProgreso: {
    height: 6,
    borderRadius: 3,
    backgroundColor: TOKENS.colors.accentWhite,
  },
  textoExceso: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 6,
  },
  metaMacro: {
    color: TOKENS.colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  pieTotales: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: TOKENS.colors.borderSubtle,
  },
  textoOrientativo: {
    flex: 1,
    color: TOKENS.colors.textMuted,
    fontSize: 11,
    marginRight: 8,
  },
  botonEditarMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TOKENS.touchTarget.minSize,
    paddingHorizontal: 12,
    borderRadius: TOKENS.radii.md,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
    backgroundColor: TOKENS.colors.surfaceElevated,
  },
  textoEditarMeta: {
    color: TOKENS.colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  botonGaleria: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
  },
  textoBotonGaleria: {
    color: TOKENS.colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  bloqueCarga: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.sm,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
  },
  textoCarga: {
    color: TOKENS.colors.textPrimary,
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 8,
  },
  bloqueError: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.dangerBg,
    borderRadius: TOKENS.radii.sm,
    padding: 12,
    marginBottom: 14,
  },
  textoError: {
    color: TOKENS.colors.danger,
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  seccionHistorial: {
    marginBottom: 8,
  },
  listaContenido: {
    paddingBottom: TOKENS.layout.bottomBarClearance + 30, // Spec 038: hueco para la barra de pestañas anclada
  },
  tarjetaComida: {
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.md,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderDefault,
  },
  cuerpoTarjetaComida: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  miniaturaComida: {
    width: 48,
    height: 48,
    borderRadius: TOKENS.radii.xs,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderSubtle,
    marginRight: 12,
  },
  infoTarjetaComida: {
    flex: 1,
  },
  cabeceraComida: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badgeTipoComida: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.xs,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderStrong,
  },
  textoBadgeTipoComida: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  capsulaBorradoContenedor: {
    width: 58,
    height: 28,
    borderRadius: TOKENS.radii.pill,
    backgroundColor: TOKENS.colors.dangerBg,
    borderWidth: 1,
    borderColor: 'rgba(255, 69, 58, 0.4)',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  capsulaBorradoFill: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    backgroundColor: TOKENS.colors.danger,
    borderRadius: TOKENS.radii.pill,
  },
  capsulaBorradoContenido: {
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 2,
  },
  capsulaBorradoTexto: {
    color: TOKENS.colors.danger,
    fontSize: 11,
    fontWeight: '800',
    marginLeft: 4,
  },
  badgeSoloLecturaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.xs,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderSubtle,
  },
  textoBadgeSoloLecturaItem: {
    color: TOKENS.colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  descripcionComida: {
    color: TOKENS.colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 8,
  },
  filaMetricasComida: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bloqueKcalComida: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.xs,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  valorKcalComida: {
    color: TOKENS.colors.textPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
  textoMacrosDesglose: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  bloqueDetallesIA: {
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderRadius: TOKENS.radii.sm,
    padding: 10,
    marginTop: 10,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderSubtle,
  },
  filaCabeceraDetallesIA: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  etiquetaDetallesIA: {
    color: TOKENS.colors.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  textoDetallesIA: {
    color: TOKENS.colors.textSecondary,
    fontSize: 11,
    lineHeight: 16,
  },
  bannerAvisoBorrado: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: TOKENS.colors.dangerBg,
    borderRadius: TOKENS.radii.xs,
    padding: 6,
    marginTop: 8,
  },
  textoAvisoBorrado: {
    color: TOKENS.colors.danger,
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  estadoVacio: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    backgroundColor: TOKENS.colors.surface,
    borderRadius: TOKENS.radii.md,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderSubtle,
    marginTop: 8,
  },
  textoVacio: {
    color: TOKENS.colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  subtextoVacio: {
    color: TOKENS.colors.textSecondary,
    fontSize: 12,
    marginTop: 4,
  },
});
