import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, View, useWindowDimensions } from 'react-native';
import ModalAnotarPeso from './cambioFisico/ModalAnotarPeso';
import ModalPesoObjetivo from './cambioFisico/ModalPesoObjetivo';
import BarraAnotarPeso from './cambioFisico/BarraAnotarPeso';
import HojaObjetivo from './cambioFisico/HojaObjetivo';
import { AvisoError, BarraCompacta, EncabezadoPantalla, EstadoVacio } from './base';
import GuiaEstadoVacio from './base/GuiaEstadoVacio';
import { fechaEncabezado } from '../utils/etiquetasFecha';
import { styles } from './cambioFisico/estilos';
import { useEstadoCambioFisico } from './cambioFisico/useEstadoCambioFisico';
import { useAccionesCambioFisico } from './cambioFisico/useAccionesCambioFisico';
import { crearRenderizarTarjetaCambio } from './cambioFisico/renderizarTarjetaCambio';
import { crearRenderCabeceraLista } from './cambioFisico/renderCabeceraLista';
import { crearRenderModalBascula } from './cambioFisico/renderModalBascula';
import { crearRenderPieLista } from './cambioFisico/renderPieLista';
import { useSafeInsets } from '../utils/useSafeInsets';
import { useCabeceraEncogible } from '../utils/cabeceraEncogible';
import { ALTO_BARRA_ACCION_FIJA, altoBarraPestanas, estiloScrollFocoWeb, useVentanaBaja } from '../utils/barraPestanas';
import { formatearDecimal } from '../utils/formatoNumero';
import { useClaveIA } from '../utils/useClaveIA';
import { RETARDO_TRAS_ALERTA_MS } from '../utils/textosIA';
import { mostrarAlerta } from '../utils/alertUtils';
import { saltoPesoCorporal } from '../utils/saltoPeso';
import { usePesoObjetivo } from '../utils/usePesoObjetivo';
import { PERFIL_USUARIO_BASE } from '../services/storage';
import { TOKENS } from '../theme/tokens';

// Spec 311 (CA-4): la bandeja queda por debajo de la barra compacta de arriba.
const MARGEN_BANDEJA = TOKENS.touchTarget.barHeight + TOKENS.spacing.md;

export default function CambioFisicoView({
  cambiosExternos,
  entrenamientosHoy = [],
  comidasHoy = [],
  perfilExterno = null,
  perfilUsuario = null,
  onCambioFisicoActualizado,
  onPerfilActualizado,
  onAbrirEdicionPerfil,
  // Spec 093: «Completar perfil» abre el alta completa cuando el usuario la saltó.
  onCompletarPerfil,
  // Spec 054: mientras App.js no termina de leer el almacenamiento no se pinta el estado vacío.
  cargado = true,
  errorCargaRegistros = false,
  // Spec 078: el «+» de Inicio llega con «Anotar peso» ya abierto (solo cuenta al montar).
  abrirAlEntrar = false,
  // Spec 115: «Ir a Configuración» desde los botones de IA sin clave.
  onAbrirConfiguracion,
  // Spec 168: el engranaje de la esquina abre Ajustes.
  onAbrirAjustes,
}) {
  // Spec 105c: en la web, el foco por Tab no queda detrás de la barra de pestañas.
  const insets = useSafeInsets();
  const baja = useVentanaBaja();
  const { fechaHoy, fechaSeleccionada, setRegistrosInternos, lecturaRegistrosLocal, setPerfilInterno, fotosSeleccionadas, setFotosSeleccionadas, avisoLimiteFotos, setAvisoLimiteFotos, mensajeError, setMensajeError, analizando, setAnalizando, textoProgreso, setTextoProgreso, comparandoId, setComparandoId, modalVisible, setModalVisible, pesoSeleccionadoKg, setPesoSeleccionadoKg, pesoAjustado, setPesoAjustado, hora12, setHora12, minutos12, setMinutos12, momentoDia, setMomentoDia, fotosBase64PorRegistroRef, listaRegistros, perfilActivo, perfilReal, edadInfo, tiempoEntrenoInfo, pesoBasePerfil, alturaCmPerfil, alturaMetrosPerfil, sexoPerfil, itemsVisibles, totalChequeos, verTodoHistorial, alternarVerTodoHistorial, expandidos, alternarExpandido, ultimoPesoConocido } = useEstadoCambioFisico({ cambiosExternos, perfilExterno, perfilUsuario });
  const { guardarPesoRapido, cambiarObjetivo, abrirCamara, abrirGaleria, quitarFotoSeleccionada, limpiarFotosSeleccionadas, abrirMenuInteractivoPreAnalisis, ajustarPesoBascula, ajustarHora12, ajustarMinutos12, confirmarYAnalizarCambioFisico, manejarComparacionEnUnToque, borrarRegistro } = useAccionesCambioFisico({ alturaCmPerfil, alturaMetrosPerfil, analizando, comidasHoy, comparandoId, entrenamientosHoy, fotosBase64PorRegistroRef, fotosSeleccionadas, hora12, listaRegistros, minutos12, momentoDia, onCambioFisicoActualizado, onPerfilActualizado, perfilActivo, perfilReal, pesoAjustado, pesoBasePerfil, pesoSeleccionadoKg, setAnalizando, setAvisoLimiteFotos, setComparandoId, setFotosSeleccionadas, setHora12, setMensajeError, setMinutos12, setModalVisible, setMomentoDia, setPerfilInterno, setPesoAjustado, setPesoSeleccionadoKg, setRegistrosInternos, setTextoProgreso, sexoPerfil, ultimoPesoConocido });

  // Spec 115: estado único de la clave para el modal de báscula y «Comparar».
  const claveIA = useClaveIA();
  // Desde el modal de báscula: primero se cierra el modal y luego se abre Configuración (sin apilar dos modales).
  const irAConfiguracionIA = () => {
    if (typeof onAbrirConfiguracion !== 'function') return;
    if (modalVisible) {
      setModalVisible(false);
      setTimeout(() => onAbrirConfiguracion(), RETARDO_TRAS_ALERTA_MS);
    } else {
      onAbrirConfiguracion();
    }
  };

  // Spec 290 (CA-8): la meta de peso se lee en un solo sitio (gráfica y fila «Meta de peso»).
  const { pesoObjetivo, setPesoObjetivo } = usePesoObjetivo();
  const [modalMeta, setModalMeta] = useState(false);
  const abrirModalMeta = () => setModalMeta(true);

  // Spec 105 (RF-d4): sin perfil real ningún objetivo aparece elegido (nunca «Mantenimiento» por defecto).
  // Spec 107 (RF-5): sin perfil completo, solo se marca el objetivo que el usuario eligió aquí.
  const objetivoActivo =
    (perfilReal || perfilActivo?.objetivoElegido === true) ? (perfilActivo?.objetivo || PERFIL_USUARIO_BASE.objetivo) : null;
  // Spec 290 (CA-8): la hoja se cierra antes de aplicar el objetivo, para no apilar su aviso a menores encima.
  const [hojaObjetivo, setHojaObjetivo] = useState(false);
  const abrirHojaObjetivo = () => setHojaObjetivo(true);
  const elegirObjetivo = (obj) => {
    setHojaObjetivo(false);
    setTimeout(() => cambiarObjetivo(obj), RETARDO_TRAS_ALERTA_MS);
  };

  // Spec 047: anotar el peso sin fotos.
  const [modalPesoVisible, setModalPesoVisible] = useState(() => Boolean(abrirAlEntrar));
  // Spec 098: la fecha se fija al abrir; cambiar de día con el modal abierto no la mueve.
  const [fechaPeso, setFechaPeso] = useState(fechaHoy);
  const abrirModalPeso = () => {
    setFechaPeso(fechaSeleccionada);
    setModalPesoVisible(true);
  };
  // Spec 168: el modal devuelve el día elegido (Hoy / Ayer / Otro día).
  const guardarPesoDesdeModal = async (kg, momento, fecha = fechaPeso) => {
    const guardar = async () => {
      const ok = await guardarPesoRapido(kg, momento, fecha);
      if (ok) setModalPesoVisible(false);
    };
    // Spec 120 (RF-3): un salto de más de 5 kg frente al registro anterior se confirma antes de guardar.
    const salto = saltoPesoCorporal(kg, listaRegistros, fecha);
    if (!salto) {
      await guardar();
      return;
    }
    mostrarAlerta(salto.titulo, salto.mensaje, [
      { text: 'Revisar', style: 'cancel' },
      { text: 'Guardar igual', onPress: () => guardar() },
    ]);
  };

  // Spec 287: el título va dentro de la lista; al bajar aparece la barra compacta.
  const { compacta, onScroll } = useCabeceraEncogible();
  const accionAjustes =
    typeof onAbrirAjustes === 'function'
      ? { icono: 'settings', etiqueta: 'Abrir configuración', onPress: onAbrirAjustes }
      : undefined;

  // Spec 290 (CA-9): la lista deja abajo el hueco de las pestañas y de la barra «Anotar peso», como Inicio.
  const registrosCargados = cargado && (Array.isArray(cambiosExternos) || lecturaRegistrosLocal !== 'cargando');
  const errorRegistros = errorCargaRegistros || (!Array.isArray(cambiosExternos) && lecturaRegistrosLocal === 'error');
  const mostrarGuia = registrosCargados && !errorRegistros && listaRegistros.length === 0;
  const altoFijoAbajo = altoBarraPestanas(insets.bottom, baja) + (mostrarGuia ? 0 : ALTO_BARRA_ACCION_FIJA);
  const huecoBarra = { paddingBottom: altoFijoAbajo + TOKENS.spacing.md };
  const extraLista = useMemo(() => ({ claveIA, expandidos, verTodoHistorial }), [claveIA, expandidos, verTodoHistorial]);

  // Spec 311 (CA-4): al pasar de 0 a 1 o más fotos, la lista baja hasta la bandeja. Su posición en el contenido
  // es la suma de los `y` medidos con onLayout: cabecera (tras el título), sección «Fotos» y bandeja.
  const listaRef = useRef(null);
  const posBandejaRef = useRef({ cabecera: 0, seccion: 0, bandeja: null });
  const nFotos = fotosSeleccionadas.length;
  useEffect(() => {
    // Sin fotos la bandeja se desmonta: su primera medida al volver a montarse es la que desplaza.
    if (nFotos === 0) posBandejaRef.current = { ...posBandejaRef.current, bandeja: null };
  }, [nFotos]);
  const medirParte = useCallback((parte, e) => {
    const y = e?.nativeEvent?.layout?.y;
    if (typeof y !== 'number' || !Number.isFinite(y)) return;
    const recienMontada = parte === 'bandeja' && posBandejaRef.current.bandeja === null;
    posBandejaRef.current = { ...posBandejaRef.current, [parte]: y };
    if (!recienMontada) return;
    const { cabecera, seccion, bandeja } = posBandejaRef.current;
    const offset = Math.max(0, cabecera + seccion + bandeja - MARGEN_BANDEJA);
    requestAnimationFrame(() => listaRef.current?.scrollToOffset({ offset, animated: true }));
  }, []);
  const alMedirCabeceraFotos = useCallback((e) => medirParte('cabecera', e), [medirParte]);
  const alMedirSeccionFotos = useCallback((e) => medirParte('seccion', e), [medirParte]);
  const alMedirBandeja = useCallback((e) => medirParte('bandeja', e), [medirParte]);

  // Spec 308 (CA-4): a menos de 400 px los botones de la báscula van en columna.
  const { width: anchoVentana } = useWindowDimensions();
  // Las funciones de render leen sus variables de este contexto al ejecutarse (Spec 022).
  const ctxRender = {};
  const renderizarTarjetaCambio = crearRenderizarTarjetaCambio(ctxRender);
  const renderCabeceraLista = crearRenderCabeceraLista(ctxRender);
  const renderModalBascula = crearRenderModalBascula(ctxRender);
  const renderPieLista = crearRenderPieLista(ctxRender);

  // Spec 093: sin perfil real no hay peso base con el que comparar.
  const diferenciaContraBase =
    pesoBasePerfil === null ? null : Math.round((pesoSeleccionadoKg - pesoBasePerfil) * 10) / 10;

  const textoDiferenciaBase =
    diferenciaContraBase === null
      ? ''
      : diferenciaContraBase === 0
      ? `En tu peso base (${formatearDecimal(pesoBasePerfil)} kg)`
      : `${diferenciaContraBase > 0 ? '+' : ''}${formatearDecimal(diferenciaContraBase)} kg vs base (${formatearDecimal(
          pesoBasePerfil
        )} kg)`;

  // eslint-disable-next-line react-hooks/refs -- Spec 311 (CA-4): los alMedir* leen refs solo en onLayout, no al renderizar.
  Object.assign(ctxRender, { anchoVentana, alMedirBandeja, alMedirCabeceraFotos, alMedirSeccionFotos, abrirHojaObjetivo, abrirModalMeta, abrirModalPeso, alternarExpandido, alternarVerTodoHistorial, verTodoHistorial, claveIA, expandidos, objetivoActivo, irAConfiguracionIA, fechaHoy, abrirCamara, abrirGaleria, abrirMenuInteractivoPreAnalisis, ajustarHora12, ajustarMinutos12, ajustarPesoBascula, alturaCmPerfil, alturaMetrosPerfil, analizando, avisoLimiteFotos, comparandoId, confirmarYAnalizarCambioFisico, edadInfo, fechaSeleccionada, fotosSeleccionadas, hora12, limpiarFotosSeleccionadas, listaRegistros, manejarComparacionEnUnToque, mensajeError, minutos12, modalVisible, momentoDia, onAbrirEdicionPerfil, onCompletarPerfil, perfilReal, pesoAjustado, pesoObjetivo, pesoSeleccionadoKg, quitarFotoSeleccionada, setModalVisible, setMomentoDia, borrarRegistro, textoDiferenciaBase, textoProgreso, tiempoEntrenoInfo, totalChequeos });

  return (
    <View style={styles.contenedor}>
      <FlatList
        ref={listaRef}
        testID="lista-fisico"
        data={itemsVisibles}
        keyExtractor={(item) => String(item.id)}
        // Spec 290 (CA-7): cada registro es una fila; la fecha va en su columna izquierda.
        renderItem={renderizarTarjetaCambio}
        // Spec 115: «Comparar» cambia de aspecto cuando se guarda o se borra la clave (instantánea estable).
        // Spec 290 (CA-7): también cuando se abre o se cierra un chequeo.
        extraData={extraLista}
        style={estiloScrollFocoWeb(altoFijoAbajo)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={huecoBarra}
        onScroll={onScroll}
        scrollEventThrottle={16}
        ListHeaderComponent={
          <>
            <EncabezadoPantalla
              sinInsetSuperior
              titulo="Físico"
              subtitulo={fechaEncabezado(fechaSeleccionada, fechaHoy)}
              accion={accionAjustes}
            />
            {renderCabeceraLista()}
          </>
        }
        ListEmptyComponent={
          !registrosCargados ? null : errorRegistros ? (
            <AvisoError mensaje="No se pudieron cargar tus registros de físico." />
          ) : mostrarGuia ? (
            <GuiaEstadoVacio
              area="fisico"
              icono="camera"
              titulo="Aún no hay registros de físico."
              descripcion="Anota tu peso o haz fotos para seguir tu cambio."
              accion={{ icono: 'plus', texto: 'Anotar peso', etiqueta: 'Anotar peso sin fotos', onPress: abrirModalPeso, deshabilitada: analizando }}
            />
          ) : (
            <EstadoVacio
              icono="camera"
              frase="Anota tu peso o haz fotos para seguir tu cambio."
            />
          )
        }
        // Spec 290 (CA-8): «Perfil» al final de la lista.
        ListFooterComponent={renderPieLista()}
      />
      {!mostrarGuia ? <BarraAnotarPeso onPress={abrirModalPeso} deshabilitado={analizando} /> : null}
      <BarraCompacta titulo="Físico" visible={compacta} accion={accionAjustes} />

      {renderModalBascula()}

      {modalPesoVisible ? (
        <ModalAnotarPeso
          visible
          pesoInicial={ultimoPesoConocido}
          fecha={fechaPeso}
          fechaHoy={fechaHoy}
          onCerrar={() => setModalPesoVisible(false)}
          onGuardar={guardarPesoDesdeModal}
        />
      ) : null}

      {hojaObjetivo ? (
        <HojaObjetivo
          visible
          objetivoActivo={objetivoActivo}
          onElegir={elegirObjetivo}
          onCerrar={() => setHojaObjetivo(false)}
        />
      ) : null}

      {modalMeta ? (
        <ModalPesoObjetivo
          visible
          metaActual={pesoObjetivo}
          onCerrar={() => setModalMeta(false)}
          onGuardado={(kg) => {
            setPesoObjetivo(kg);
            setModalMeta(false);
          }}
        />
      ) : null}
    </View>
  );
}
