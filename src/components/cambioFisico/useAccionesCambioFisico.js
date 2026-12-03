/**
 * Fotos, báscula y hora, análisis con Gemini, comparación y borrado de registros.
 * Extraído sin cambios de CambioFisicoView.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 */
import * as ImagePicker from 'expo-image-picker';
import { MAX_FOTOS_POR_ANALISIS, obtenerEstadoHoraInicial } from './base';
import { formatearHora24DeValores, horaParaMostrar } from '../../utils/formatoHora';
import { formatearDecimal } from '../../utils/formatoNumero';
import { PERFIL_USUARIO_BASE, actualizarComparacionCambioFisico, actualizarObjetivoPerfil, calcularEdadExacta, calcularTiempoEntrenando, cargarComidas, cargarEntrenamientos, cargarMetaNutricion, cargarPerfilUsuario, eliminarCambioFisico, guardarCambioFisico, obtenerFechaLocal, restaurarCambioFisico } from '../../services/storage';
import { ofrecerDeshacer } from '../../utils/deshacer';
import { Platform } from 'react-native';
import { useRef } from 'react';
import { analizarCambioFisicoConGemini, compararCambioFisicoConGemini } from '../../services/gemini';
import { eliminarFotos, persistirFoto } from '../../services/fotosStorage';
import { mostrarAlerta } from '../../utils/alertUtils';
import { textoProgresoGemini } from '../../utils/progresoGemini';
import {
  vibrarSeleccionBascula,
  vibrarToqueComparacion,
  vibrarExito,
  vibrarError,
  vibrarAviso,
} from '../../services/haptics';
import { anunciar } from '../../utils/accesibilidad';
import { avisoMetaPorPeso } from '../../utils/useMetaNutricionActiva';
import { AJUSTE_POR_OBJETIVO, esMenorConPerfilReal } from '../../utils/metaNutricional';
import { PESO_MAX_KG, PESO_MIN_KG } from '../../utils/entradaNumerica';
import { mostrarConfirmacion } from '../../utils/confirmacionGuardado';
import { reproducirSonido } from '../../services/sonidos';
import { etiquetaObjetivo } from '../../utils/textosObjetivo';
import { resumenSemanaParaIA } from '../../utils/resumenSemanaIA';

/**
 * Spec 093 (RF-4): edad y antigüedad que se copian al registro. Sin perfil real quedan en null
 * para no guardar los valores por defecto (16 años, desde 2025-11-01).
 */
const datosPerfilParaRegistro = (perfilReal, perfilActivo) => {
  if (!perfilReal) {
    return { edadActual: null, antiguedadActual: null };
  }
  return {
    edadActual: calcularEdadExacta(
      new Date(),
      perfilActivo?.fechaNacimiento || PERFIL_USUARIO_BASE.fechaNacimiento
    ),
    antiguedadActual: calcularTiempoEntrenando(
      new Date(),
      perfilActivo?.fechaInicioEntreno || PERFIL_USUARIO_BASE.fechaInicioEntreno
    ),
  };
};

export function useAccionesCambioFisico({ alturaCmPerfil, alturaMetrosPerfil, analizando, comidasHoy, comparandoId, entrenamientosHoy, fotosBase64PorRegistroRef, fotosSeleccionadas, hora12, listaRegistros, minutos12, momentoDia, onCambioFisicoActualizado, onPerfilActualizado, perfilActivo, perfilReal, pesoBasePerfil, pesoAjustado, pesoSeleccionadoKg, setAnalizando, setAvisoLimiteFotos, setComparandoId, setFotosSeleccionadas, setHora12, setMensajeError, setMinutos12, setModalVisible, setMomentoDia, setPerfilInterno, setPesoAjustado, setPesoSeleccionadoKg, setRegistrosInternos, setTextoProgreso, sexoPerfil, ultimoPesoConocido }) {
  // Spec 115 (CA-4): candado síncrono de «Comparar»; `comparandoId` (estado) llega tarde a un doble toque.
  const comparandoRef = useRef(false);
  const cambiarObjetivo = async (nuevoObjetivo) => {
    if (analizando) return;
    // Spec 105 (RF-d3): tocar el objetivo que ya está elegido no hace nada. Sin perfil real ningún chip
    // está elegido (RF-d4), salvo el que el usuario ya eligió aquí (Spec 107, RF-5: `objetivoElegido`).
    const anterior = (perfilReal || perfilActivo?.objetivoElegido === true) ? (perfilActivo?.objetivo ?? null) : null;
    if (anterior && nuevoObjetivo === anterior) return;
    // Spec 274 (CA-5) y Spec 283 (CA-1): siendo menor, se pregunta antes de cualquier objetivo con déficit.
    if ((AJUSTE_POR_OBJETIVO[nuevoObjetivo] ?? 0) < 0 && esMenorConPerfilReal(perfilActivo)) {
      mostrarAlerta(
        `${etiquetaObjetivo(nuevoObjetivo)} con menos de 18 años`,
        'Usaremos un ajuste suave. Antes de hacer dieta, consúltalo con un profesional de la salud.',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Cambiar objetivo', onPress: () => aplicarObjetivo(nuevoObjetivo, anterior) },
        ]
      );
      return;
    }
    await aplicarObjetivo(nuevoObjetivo, anterior);
  };

  const aplicarObjetivo = async (nuevoObjetivo, anterior) => {
    vibrarSeleccionBascula();
    const actualizado = await actualizarObjetivoPerfil(nuevoObjetivo);
    // Ante un fallo, `actualizarObjetivoPerfil` devuelve el perfil por defecto (sin `actualizadoEn`): ni se
    // pone en pantalla ni se ofrece deshacer.
    if (actualizado?.objetivo !== nuevoObjetivo || !actualizado?.actualizadoEn) {
      vibrarError();
      mostrarAlerta('No se pudo cambiar el objetivo', 'Tu objetivo sigue como estaba. Inténtalo de nuevo.');
      return;
    }
    setPerfilInterno(actualizado);
    if (typeof onPerfilActualizado === 'function') {
      onPerfilActualizado(actualizado);
    }
    // Sin perfil real el chip no se marca (RF-d4): se anuncia para que el toque tenga respuesta.
    if (!anterior) {
      anunciar(`Objetivo ${etiquetaObjetivo(nuevoObjetivo)} guardado`);
      return;
    }
    // Un toque cambia las metas automáticas: se ofrece «Deshacer» con el mecanismo único de la Spec 094.
    // Con una meta propia las calorías no cambian, así que el aviso no dice que se recalculan.
    // Spec 107 (RF-5): sin perfil completo las metas no usan el objetivo, así que tampoco se recalculan.
    let metaPropia = false;
    if (perfilReal) {
      try {
        metaPropia = (await cargarMetaNutricion())?.modo === 'manual';
      } catch {
        metaPropia = true;
      }
    }
    const recalcula = perfilReal && !metaPropia;
    ofrecerDeshacer({
      texto: recalcula
        ? `Objetivo: ${etiquetaObjetivo(nuevoObjetivo)}. Tus metas se recalculan`
        : `Objetivo: ${etiquetaObjetivo(nuevoObjetivo)}`,
      textoDeshecho: `Objetivo: ${etiquetaObjetivo(anterior)}`,
      onDeshacer: async () => {
        const restaurado = await actualizarObjetivoPerfil(anterior);
        if (restaurado?.objetivo !== anterior || !restaurado?.actualizadoEn) {
          throw new Error('No se pudo volver al objetivo anterior.');
        }
        setPerfilInterno(restaurado);
        if (typeof onPerfilActualizado === 'function') {
          onPerfilActualizado(restaurado);
        }
      },
    });
  };

  const agregarActivosSeleccionados = (assets = []) => {
    const validos = assets
      .filter((a) => Boolean(a?.base64))
      .map((a, idx) => ({
        idTemp: `${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 7)}`,
        uri: a.uri || '',
        base64: a.base64,
      }));

    if (validos.length === 0) {
      setMensajeError('No se pudo obtener la imagen en formato Base64.');
      return;
    }

    if (fotosSeleccionadas.length + validos.length > MAX_FOTOS_POR_ANALISIS) {
      vibrarAviso();
    }
    setFotosSeleccionadas((prev) => {
      const combinadas = [...prev, ...validos];
      if (combinadas.length > MAX_FOTOS_POR_ANALISIS) {
        setAvisoLimiteFotos(
          `Se alcanzó el máximo permitido de ${MAX_FOTOS_POR_ANALISIS} fotografías por sesión. Se conservaron las primeras ${MAX_FOTOS_POR_ANALISIS}.`
        );
        return combinadas.slice(0, MAX_FOTOS_POR_ANALISIS);
      }
      setAvisoLimiteFotos('');
      return combinadas;
    });
  };

  const abrirCamara = async () => {
    if (analizando) return;
    if (fotosSeleccionadas.length >= MAX_FOTOS_POR_ANALISIS) {
      vibrarAviso();
      setAvisoLimiteFotos(
        `Ya tienes ${MAX_FOTOS_POR_ANALISIS} fotos seleccionadas (máximo permitido).`
      );
      return;
    }

    try {
      setMensajeError('');
      if (Platform.OS !== 'web') {
        const permiso = await ImagePicker.requestCameraPermissionsAsync();
        if (!permiso.granted) {
          setMensajeError('Se requiere permiso para acceder a la cámara.');
          return;
        }
      }

      const resultado = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.7,
        base64: true,
      });

      if (!resultado.canceled && resultado.assets?.length) {
        agregarActivosSeleccionados(resultado.assets);
      }
    } catch (error) {
      console.error('Error al abrir cámara en cambio físico:', error);
      setMensajeError('No fue posible abrir la cámara del dispositivo.');
    }
  };

  const abrirGaleria = async () => {
    if (analizando) return;
    const cupoRestante = MAX_FOTOS_POR_ANALISIS - fotosSeleccionadas.length;
    if (cupoRestante <= 0) {
      vibrarAviso();
      setAvisoLimiteFotos(
        `Ya alcanzaste el límite máximo de ${MAX_FOTOS_POR_ANALISIS} fotos por análisis.`
      );
      return;
    }

    try {
      setMensajeError('');
      const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permiso.granted) {
        setMensajeError('Se requiere permiso para acceder a la galería.');
        return;
      }

      const resultado = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: Math.max(1, cupoRestante),
        quality: 0.7,
        base64: true,
      });

      if (!resultado.canceled && resultado.assets?.length) {
        agregarActivosSeleccionados(resultado.assets);
      }
    } catch (error) {
      console.error('Error al abrir galería en cambio físico:', error);
      setMensajeError('No fue posible abrir la galería de imágenes.');
    }
  };

  const quitarFotoSeleccionada = (idTemp) => {
    setFotosSeleccionadas((prev) =>
      prev.filter((foto) => foto.idTemp !== idTemp)
    );
    setAvisoLimiteFotos('');
  };

  const limpiarFotosSeleccionadas = () => {
    setFotosSeleccionadas([]);
    setAvisoLimiteFotos('');
  };

  const abrirMenuInteractivoPreAnalisis = () => {
    if (fotosSeleccionadas.length === 0 || analizando) return;
    const estadoHora = obtenerEstadoHoraInicial(new Date());
    // La báscula necesita un número de partida; sin peso real empieza en el valor base.
    setPesoSeleccionadoKg(ultimoPesoConocido ?? PERFIL_USUARIO_BASE.pesoKgBase);
    setPesoAjustado(ultimoPesoConocido !== null);
    setHora12(estadoHora.hora);
    setMinutos12(estadoHora.minutos);
    setMomentoDia(estadoHora.momentoDia);
    setMensajeError('');
    vibrarSeleccionBascula();
    setModalVisible(true);
  };

  const ajustarPesoBascula = (delta) => {
    vibrarSeleccionBascula();
    setPesoAjustado(true);
    setPesoSeleccionadoKg((prev) => {
      const nuevo = Math.round((prev + delta) * 10) / 10;
      return Math.min(PESO_MAX_KG, Math.max(PESO_MIN_KG, nuevo));
    });
  };

  // Spec 106 (D2): de 0 a 23, cíclico.
  const ajustarHora12 = (delta) => {
    vibrarSeleccionBascula();
    setHora12((prev) => (prev + delta + 24) % 24);
  };

  const ajustarMinutos12 = (delta) => {
    vibrarSeleccionBascula();
    setMinutos12((prev) => (prev + delta + 60) % 60);
  };

  /** Spec 047: guarda un peso sin fotos ni IA. Devuelve true si se guardó. */
  // Spec 098: `fecha` permite anotar un peso olvidado en un día pasado (sin hora: solo el momento).
  const guardarPesoRapido = async (pesoKg, momentoElegido, fecha) => {
    let listaGuardada;
    try {
      const estadoHora = obtenerEstadoHoraInicial();
      const { edadActual, antiguedadActual } = datosPerfilParaRegistro(perfilReal, perfilActivo);
      const hoy = obtenerFechaLocal();
      const fechaPeso = fecha || hoy;
      listaGuardada = await guardarCambioFisico({
        soloPeso: true,
        fecha: fechaPeso,
        hora12h:
          fechaPeso === hoy
            ? formatearHora24DeValores(estadoHora.hora, estadoHora.minutos)
            : '',
        momentoDia: momentoElegido,
        pesoKg,
        alturaCm: alturaCmPerfil,
        edadExacta: edadActual?.anios ?? null,
        fechaNacimiento: edadActual?.fechaNacimientoISO ?? null,
        fechaInicioEntreno: antiguedadActual?.fechaInicioISO ?? null,
        tiempoEntrenandoTexto: antiguedadActual?.texto ?? null,
        objetivo: perfilActivo?.objetivo || PERFIL_USUARIO_BASE.objetivo,
        urisFotos: [],
        cantidadFotos: 0,
      });
    } catch (error) {
      mostrarAlerta('Error al guardar', error?.message || 'No se pudo guardar el peso.', [
        { text: 'Entendido', style: 'cancel' },
      ]);
      return false;
    }
    // Ya está guardado: lo que falle a partir de aquí no debe invitar a guardarlo otra vez.
    anunciar(`Peso guardado: ${formatearDecimal(pesoKg)} kg`);
    mostrarConfirmacion('Peso guardado');
    vibrarExito();
    reproducirSonido('exito');
    const listaActualizada = listaGuardada;
    try {
      const perfilActualizado = await cargarPerfilUsuario();
      // Spec 267 (CA-5): si el pesaje cambió la meta automática, se dice una vez (reemplaza «Peso guardado»).
      const aviso = avisoMetaPorPeso(perfilActivo, perfilActualizado, await cargarMetaNutricion());
      if (aviso) {
        anunciar(aviso);
        mostrarConfirmacion(aviso);
      }
      setRegistrosInternos(listaActualizada);
      setPerfilInterno(perfilActualizado);
      if (typeof onCambioFisicoActualizado === 'function') {
        await onCambioFisicoActualizado(listaActualizada);
      }
      if (typeof onPerfilActualizado === 'function') {
        onPerfilActualizado(perfilActualizado);
      }
    } catch (error) {
      console.error('Peso guardado, pero no se pudo refrescar la vista:', error);
      setRegistrosInternos(listaActualizada);
    }
    return true;
  };

  const confirmarYAnalizarCambioFisico = async () => {
    if (analizando || fotosSeleccionadas.length === 0 || !pesoAjustado) return;

    const horaFormateada = formatearHora24DeValores(hora12, minutos12);
    const imagenesBase64 = fotosSeleccionadas
      .slice(0, MAX_FOTOS_POR_ANALISIS)
      .map((f) => f.base64);
    const urisTemporales = fotosSeleccionadas
      .slice(0, MAX_FOTOS_POR_ANALISIS)
      .map((f) => f.uri);
    let urisFotos = [];
    let registroGuardado = false;

    setModalVisible(false);
    setAnalizando(true);
    setMensajeError('');

    try {
      const { edadActual, antiguedadActual } = datosPerfilParaRegistro(perfilReal, perfilActivo);

      // Spec 093: sin perfil real el prompt no lleva sexo, edad, antigüedad, estatura ni peso base.
      const contextoUsuario = {
        sinPerfil: !perfilReal,
        edadTexto: edadActual?.texto,
        fechaNacimiento: edadActual?.fechaNacimiento,
        tiempoEntrenandoTexto: antiguedadActual?.texto,
        fechaInicioEntreno: antiguedadActual?.fechaInicio,
        alturaCm: alturaCmPerfil ?? undefined,
        alturaMetros: alturaMetrosPerfil ?? undefined,
        pesoKg: pesoSeleccionadoKg,
        pesoKgBase: pesoBasePerfil ?? undefined,
        sexo: sexoPerfil ?? undefined,
        objetivo: perfilActivo?.objetivo || PERFIL_USUARIO_BASE.objetivo,
        hora12h: horaFormateada,
        momentoDia,
        fechaHoy: obtenerFechaLocal(),
        entrenamientosHoy,
        comidasHoy,
        historialPesosPrevios: listaRegistros.slice(0, 5),
        // Spec 255 (CA-5): la semana, para no regañar por lo que aún no se registró hoy.
        semana: resumenSemanaParaIA({
          comidas: await cargarComidas(),
          entrenamientos: await cargarEntrenamientos(),
          fechaHoy: obtenerFechaLocal(),
        }),
      };

      const resultadoAnalisis = await analizarCambioFisicoConGemini(
        imagenesBase64,
        contextoUsuario,
        {
          onProgreso: (info) => {
            setTextoProgreso(
              textoProgresoGemini(
                info,
                `Evaluando ${imagenesBase64.length === 1 ? '1 foto' : `${imagenesBase64.length} fotos`} con Gemini (intento ${info.indice} de ${info.total})…`
              )
            );
          },
        }
      );

      // Solo tras un análisis exitoso se copian las fotos a almacenamiento permanente (Spec 020, plan §6).
      urisFotos = await Promise.all(
        urisTemporales.map((uri) => persistirFoto(uri, 'fisico'))
      );

      const idNuevoRegistro = `${Date.now()}-${Math.random()
        .toString(36)
        .substring(2, 8)}`;

      fotosBase64PorRegistroRef.current = {
        ...fotosBase64PorRegistroRef.current,
        [idNuevoRegistro]: imagenesBase64,
      };

      const nuevoRegistro = {
        id: idNuevoRegistro,
        fecha: obtenerFechaLocal(),
        hora12h: horaFormateada,
        momentoDia,
        pesoKg: pesoSeleccionadoKg,
        alturaCm: alturaCmPerfil,
        edadExacta: edadActual?.anios ?? null,
        fechaNacimiento: edadActual?.fechaNacimientoISO ?? null,
        fechaInicioEntreno: antiguedadActual?.fechaInicioISO ?? null,
        tiempoEntrenandoTexto: antiguedadActual?.texto ?? null,
        objetivo: perfilActivo?.objetivo || PERFIL_USUARIO_BASE.objetivo,
        urisFotos,
        cantidadFotos: imagenesBase64.length,
        resumenSimple: resultadoAnalisis.resumenSimple,
        resumenDetallado: resultadoAnalisis.resumenDetallado,
        balanceDelDia: resultadoAnalisis.balanceDelDia,
        veredicto: resultadoAnalisis.veredicto,
        puntosClave: resultadoAnalisis.puntosClave,
        modeloUsado: resultadoAnalisis.modeloUsado,
        comparacionAnterior: null,
      };

      const listaActualizada = await guardarCambioFisico(nuevoRegistro);
      registroGuardado = true;
      anunciar('Análisis de cambio físico guardado');
      vibrarExito();
      reproducirSonido('exito');
      const perfilActualizado = await cargarPerfilUsuario();

      setRegistrosInternos(listaActualizada);
      setPerfilInterno(perfilActualizado);
      setFotosSeleccionadas([]);
      setAvisoLimiteFotos('');

      if (typeof onCambioFisicoActualizado === 'function') {
        await onCambioFisicoActualizado(listaActualizada);
      }
      if (typeof onPerfilActualizado === 'function') {
        onPerfilActualizado(perfilActualizado);
      }
    } catch (error) {
      // Solo si el registro NO se guardó, las copias permanentes quedan sin dueño y se borran.
      if (!registroGuardado) {
        eliminarFotos(urisFotos.filter((uri) => !urisTemporales.includes(uri)));
      }
      const mensaje =
        error?.message ||
        'No se pudo completar el análisis físico con Gemini. Revisa tu conexión o tu clave.';
      setMensajeError(mensaje);
      vibrarError();
      reproducirSonido('error');
      mostrarAlerta('No se pudo analizar el cambio físico', mensaje, [
        { text: 'Entendido', style: 'cancel' },
      ]);
    } finally {
      setAnalizando(false);
      setTextoProgreso('');
    }
  };

  const manejarComparacionEnUnToque = async (registroActual, registroAnterior) => {
    if (!registroActual || !registroAnterior || Boolean(comparandoId) || comparandoRef.current) return;
    comparandoRef.current = true;

    vibrarToqueComparacion();
    setComparandoId(registroActual.id);
    setMensajeError('');

    try {
      const imagenesEnMemoria =
        fotosBase64PorRegistroRef.current[registroActual.id] || [];

      const resultadoComparacion = await compararCambioFisicoConGemini({
        registroActual,
        registroAnterior,
        imagenesActualesBase64: imagenesEnMemoria,
        perfilUsuario: perfilActivo,
        // Spec 255 (CA-5)
        semana: resumenSemanaParaIA({
          comidas: await cargarComidas(),
          entrenamientos: await cargarEntrenamientos(),
          fechaHoy: obtenerFechaLocal(),
        }),
      });

      const datosComparacion = {
        idRegistroAnterior: registroAnterior.id,
        fechaAnterior: registroAnterior.hora12h
          ? `${registroAnterior.fecha} (${horaParaMostrar(registroAnterior.hora12h)})`
          : registroAnterior.fecha,
        pesoAnteriorKg: registroAnterior.pesoKg,
        evolucion: resultadoComparacion.evolucion,
        recomendacionesOptimizacion:
          resultadoComparacion.recomendacionesOptimizacion,
        modeloUsado: resultadoComparacion.modeloUsado,
      };

      const listaActualizada = await actualizarComparacionCambioFisico(
        registroActual.id,
        datosComparacion
      );
      setRegistrosInternos(listaActualizada);
      anunciar('Comparación con el registro anterior lista');
      vibrarExito();
      reproducirSonido('exito');

      if (typeof onCambioFisicoActualizado === 'function') {
        await onCambioFisicoActualizado(listaActualizada);
      }
    } catch (error) {
      const mensaje =
        error?.message ||
        'No se pudo comparar con el registro anterior en este momento.';
      setMensajeError(mensaje);
      vibrarError();
      reproducirSonido('error');
      mostrarAlerta('Error al comparar registros', mensaje, [
        { text: 'Entendido', style: 'cancel' },
      ]);
    } finally {
      comparandoRef.current = false;
      setComparandoId(null);
    }
  };

  // Spec 094: un toque borra; las fotos solo se borran del disco si el aviso expira sin «Deshacer».
  const aplicarLista = async (lista) => {
    setRegistrosInternos(lista);
    if (typeof onCambioFisicoActualizado === 'function') {
      await onCambioFisicoActualizado(lista);
    }
  };

  // Spec 098: se puede borrar en cualquier día.
  const borrarRegistro = async (item) => {
    let borrado = null;
    let listaActualizada;
    try {
      listaActualizada = await eliminarCambioFisico(item.id, {
        conservarFotos: true,
        alBorrar: (datos) => {
          borrado = datos;
        },
      });
    } catch (error) {
      const mensaje =
        error?.message || 'No se pudo eliminar el chequeo físico.';
      mostrarAlerta('Error al eliminar', mensaje, [
        { text: 'Entendido', style: 'cancel' },
      ]);
      return;
    }
    if (borrado) {
      const { item: registro, indice } = borrado;
      ofrecerDeshacer({
        texto: registro.soloPeso ? 'Peso borrado' : 'Chequeo borrado',
        onDeshacer: async () => {
          // Solo un fallo de restaurar llega al aviso; el refresco falla aparte (el registro ya volvió).
          const lista = await restaurarCambioFisico(registro, indice);
          try {
            await aplicarLista(lista);
          } catch (error) {
            console.error('Error al refrescar tras deshacer un borrado físico:', error);
          }
        },
        onConfirmar: () => eliminarFotos(registro.urisFotos || []),
      });
    }
    try {
      await aplicarLista(listaActualizada);
    } catch (error) {
      console.error('Error al refrescar tras borrar un registro físico:', error);
    }
  };

  return { guardarPesoRapido, cambiarObjetivo, agregarActivosSeleccionados, abrirCamara, abrirGaleria, quitarFotoSeleccionada, limpiarFotosSeleccionadas, abrirMenuInteractivoPreAnalisis, ajustarPesoBascula, ajustarHora12, ajustarMinutos12, confirmarYAnalizarCambioFisico, manejarComparacionEnUnToque, borrarRegistro };
}
