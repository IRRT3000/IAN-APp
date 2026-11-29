import { useState } from 'react';
import { FlatList, View } from 'react-native';
import ModalAnotarPeso from './cambioFisico/ModalAnotarPeso';
import { EncabezadoPantalla, EstadoVacio } from './base';
import { fechaEncabezado } from '../utils/etiquetasFecha';
import { styles } from './cambioFisico/estilos';
import { useEstadoCambioFisico } from './cambioFisico/useEstadoCambioFisico';
import { useAccionesCambioFisico } from './cambioFisico/useAccionesCambioFisico';
import { crearRenderizarTarjetaCambio } from './cambioFisico/renderizarTarjetaCambio';
import { crearRenderCabeceraLista } from './cambioFisico/renderCabeceraLista';
import { crearRenderModalBascula } from './cambioFisico/renderModalBascula';
import { useSafeInsets } from '../utils/useSafeInsets';
import { altoBarraPestanas, estiloScrollFocoWeb } from '../utils/barraPestanas';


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
  // Spec 078: el «+» de Inicio llega con «Anotar peso» ya abierto (solo cuenta al montar).
  abrirAlEntrar = false,
}) {
  // Spec 105c: en la web, el foco por Tab no queda detrás de la barra de pestañas.
  const insets = useSafeInsets();
  const { fechaHoy, fechaSeleccionada, setFechaSeleccionada, setRegistrosInternos, setPerfilInterno, fotosSeleccionadas, setFotosSeleccionadas, avisoLimiteFotos, setAvisoLimiteFotos, mensajeError, setMensajeError, analizando, setAnalizando, textoProgreso, setTextoProgreso, comparandoId, setComparandoId, modalVisible, setModalVisible, pesoSeleccionadoKg, setPesoSeleccionadoKg, pesoAjustado, setPesoAjustado, hora12, setHora12, minutos12, setMinutos12, periodo12, setPeriodo12, momentoDia, setMomentoDia, fotosBase64PorRegistroRef, esHoy, listaRegistros, perfilActivo, perfilReal, edadInfo, tiempoEntrenoInfo, pesoBasePerfil, alturaCmPerfil, alturaMetrosPerfil, sexoPerfil, diasConFoto, registrosDelDia, ultimoPesoConocido } = useEstadoCambioFisico({ cambiosExternos, perfilExterno, perfilUsuario });
  const { guardarPesoRapido, cambiarObjetivo, abrirCamara, abrirGaleria, quitarFotoSeleccionada, limpiarFotosSeleccionadas, abrirMenuInteractivoPreAnalisis, ajustarPesoBascula, ajustarHora12, ajustarMinutos12, alternarPeriodo12, confirmarYAnalizarCambioFisico, manejarComparacionEnUnToque, borrarRegistro } = useAccionesCambioFisico({ alturaCmPerfil, alturaMetrosPerfil, analizando, comidasHoy, comparandoId, entrenamientosHoy, fotosBase64PorRegistroRef, fotosSeleccionadas, hora12, listaRegistros, minutos12, momentoDia, onCambioFisicoActualizado, onPerfilActualizado, perfilActivo, perfilReal, periodo12, pesoAjustado, pesoBasePerfil, pesoSeleccionadoKg, setAnalizando, setAvisoLimiteFotos, setComparandoId, setFotosSeleccionadas, setHora12, setMensajeError, setMinutos12, setModalVisible, setMomentoDia, setPerfilInterno, setPeriodo12, setPesoAjustado, setPesoSeleccionadoKg, setRegistrosInternos, setTextoProgreso, sexoPerfil, ultimoPesoConocido });

  // Spec 047: anotar el peso sin fotos.
  const [modalPesoVisible, setModalPesoVisible] = useState(() => Boolean(abrirAlEntrar));
  // Spec 098: la fecha se fija al abrir; cambiar de día con el modal abierto no la mueve.
  const [fechaPeso, setFechaPeso] = useState(fechaHoy);
  const abrirModalPeso = () => {
    setFechaPeso(fechaSeleccionada);
    setModalPesoVisible(true);
  };
  const guardarPesoDesdeModal = async (kg, momento) => {
    const ok = await guardarPesoRapido(kg, momento, fechaPeso);
    if (ok) setModalPesoVisible(false);
  };

  // Las funciones de render leen sus variables de este contexto al ejecutarse (Spec 022).
  const ctxRender = {};
  const renderizarTarjetaCambio = crearRenderizarTarjetaCambio(ctxRender);
  const renderCabeceraLista = crearRenderCabeceraLista(ctxRender);
  const renderModalBascula = crearRenderModalBascula(ctxRender);

  // Spec 093: sin perfil real no hay peso base con el que comparar.
  const diferenciaContraBase =
    pesoBasePerfil === null ? null : Math.round((pesoSeleccionadoKg - pesoBasePerfil) * 10) / 10;

  const textoDiferenciaBase =
    diferenciaContraBase === null
      ? ''
      : diferenciaContraBase === 0
      ? `En tu peso base (${pesoBasePerfil.toFixed(1)} kg)`
      : `${diferenciaContraBase > 0 ? '+' : ''}${diferenciaContraBase.toFixed(
          1
        )} kg vs base (${pesoBasePerfil.toFixed(1)} kg)`;

  Object.assign(ctxRender, { abrirModalPeso, fechaHoy, abrirCamara, abrirGaleria, abrirMenuInteractivoPreAnalisis, ajustarHora12, ajustarMinutos12, ajustarPesoBascula, alternarPeriodo12, alturaCmPerfil, alturaMetrosPerfil, analizando, avisoLimiteFotos, cambiarObjetivo, comparandoId, confirmarYAnalizarCambioFisico, diasConFoto, edadInfo, esHoy, fechaSeleccionada, fotosSeleccionadas, hora12, limpiarFotosSeleccionadas, listaRegistros, manejarComparacionEnUnToque, mensajeError, minutos12, modalVisible, momentoDia, onAbrirEdicionPerfil, onCompletarPerfil, perfilActivo, perfilReal, periodo12, pesoAjustado, pesoSeleccionadoKg, quitarFotoSeleccionada, registrosDelDia, setFechaSeleccionada, setModalVisible, setMomentoDia, sexoPerfil, borrarRegistro, textoDiferenciaBase, textoProgreso, tiempoEntrenoInfo, ultimoPesoConocido });

  return (
    <View style={styles.contenedor}>
      <EncabezadoPantalla
        sinInsetSuperior
        titulo="Físico"
        subtitulo={fechaEncabezado(fechaSeleccionada)}
        accion={
          // Spec 093: sin perfil real, el icono abre el alta completa en lugar de la edición.
          !perfilReal && typeof onCompletarPerfil === 'function'
            ? { icono: 'user', etiqueta: 'Completar perfil', onPress: onCompletarPerfil }
            : typeof onAbrirEdicionPerfil === 'function'
              ? { icono: 'user', etiqueta: 'Editar perfil', onPress: onAbrirEdicionPerfil }
              : undefined
        }
      />

      <FlatList
        testID="lista-fisico"
        data={registrosDelDia}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderizarTarjetaCambio}
        style={estiloScrollFocoWeb(altoBarraPestanas(insets.bottom))}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contenidoLista}
        ListHeaderComponent={renderCabeceraLista()}
        ListEmptyComponent={
          !cargado ? null : esHoy ? (
            <EstadoVacio
              icono="camera"
              frase="Sin chequeos hoy. Anota tu peso o haz fotos para seguir tu cambio."
              boton={{ icono: 'edit-3', texto: 'Anotar peso', onPress: abrirModalPeso }}
            />
          ) : (
            <EstadoVacio icono="camera" frase="Sin chequeos este día." />
          )
        }
      />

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
    </View>
  );
}
