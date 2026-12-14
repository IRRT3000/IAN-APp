/**
 * Estado de la vista, perfil activo, valores derivados y sincronización de datos.
 * Extraído sin cambios de CambioFisicoView.jsx (Spec 022). No editar la lógica aquí sin revisar el componente.
 */
import { PERFIL_USUARIO_BASE, calcularEdadExacta, calcularTiempoEntrenando, cargarCambiosFisicos, cargarPerfilUsuario } from '../../services/storage';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { perfilCompleto } from '../../utils/useMetaNutricionActiva';
import { pesoActualConocido } from '../../utils/pesoActual';
import { useFechaHoy, useFechaSeleccionadaDeHoy } from '../../utils/useFechaHoy';

// Spec 298 (CA-1): filas del historial que se ven antes de «Ver todo el historial».
export const FILAS_HISTORIAL_CORTO = 5;

export function useEstadoCambioFisico({ cambiosExternos, perfilExterno, perfilUsuario }) {
  // Spec 135 (D2): «hoy» cambia solo al pasar la medianoche; la fecha elegida lo sigue si estaba en hoy.
  const fechaHoy = useFechaHoy();
  const [fechaSeleccionada] = useFechaSeleccionadaDeHoy(fechaHoy);

  const [registrosInternos, setRegistrosInternos] = useState([]);
  const [lecturaRegistrosLocal, setLecturaRegistrosLocal] = useState('cargando');

  const [perfilInterno, setPerfilInterno] = useState(PERFIL_USUARIO_BASE);

  const [fotosSeleccionadas, setFotosSeleccionadas] = useState([]);

  const [avisoLimiteFotos, setAvisoLimiteFotos] = useState('');

  const [mensajeError, setMensajeError] = useState('');

  const [analizando, setAnalizando] = useState(false);

  const [textoProgreso, setTextoProgreso] = useState('');

  const [comparandoId, setComparandoId] = useState(null);

  const [modalVisible, setModalVisible] = useState(false);

  const [pesoSeleccionadoKg, setPesoSeleccionadoKg] = useState(
    PERFIL_USUARIO_BASE.pesoKgBase
  );

  // Spec 093: sin peso real, la báscula exige un ajuste antes de analizar (no se guarda el 74 por defecto).
  const [pesoAjustado, setPesoAjustado] = useState(true);

  // Spec 106 (D2): `hora12` guarda ya la hora de 0 a 23 (se conserva el nombre para no tocar a quien lo lee).
  const [hora12, setHora12] = useState(8);

  const [minutos12, setMinutos12] = useState(0);

  const [momentoDia, setMomentoDia] = useState('En ayunas');

  const fotosBase64PorRegistroRef = useRef({});


  const listaRegistros = Array.isArray(cambiosExternos)
    ? cambiosExternos
    : registrosInternos;

  const perfilActivo = perfilExterno || perfilUsuario || perfilInterno;

  // Spec 093 (RF-4): sin alta completa no se muestran ni se guardan edad, antigüedad, estatura,
  // sexo ni peso base del perfil por defecto (quedan en null).
  const perfilReal = perfilCompleto(perfilActivo);

  const edadInfo = useMemo(
    () =>
      perfilReal
        ? calcularEdadExacta(
            new Date(),
            perfilActivo?.fechaNacimiento || PERFIL_USUARIO_BASE.fechaNacimiento
          )
        : null,
    [perfilReal, perfilActivo?.fechaNacimiento]
  );

  const tiempoEntrenoInfo = useMemo(
    () =>
      perfilReal
        ? calcularTiempoEntrenando(
            new Date(),
            perfilActivo?.fechaInicioEntreno || PERFIL_USUARIO_BASE.fechaInicioEntreno
          )
        : null,
    [perfilReal, perfilActivo?.fechaInicioEntreno]
  );

  const pesoBasePerfil = useMemo(() => {
    if (!perfilReal) return null;
    if (Number(perfilActivo?.pesoKgBase) > 0) {
      return Math.round(Number(perfilActivo.pesoKgBase) * 10) / 10;
    }
    return PERFIL_USUARIO_BASE.pesoKgBase;
  }, [perfilReal, perfilActivo?.pesoKgBase]);

  // eslint-disable-next-line react-hooks/preserve-manual-memoization -- spec futura
  const alturaCmPerfil = useMemo(() => {
    if (!perfilReal) return null;
    if (Number(perfilActivo?.alturaCm) > 0) {
      return Math.round(Number(perfilActivo.alturaCm));
    }
    return PERFIL_USUARIO_BASE.alturaCm;
  }, [perfilReal, perfilActivo?.alturaCm]);

  const alturaMetrosPerfil = useMemo(
    () => (alturaCmPerfil === null ? null : Math.round(alturaCmPerfil) / 100),
    [alturaCmPerfil]
  );

  const sexoPerfil = perfilReal ? perfilActivo?.sexo || PERFIL_USUARIO_BASE.sexo : null;

  // Spec 168 (CA-3): sin tira de semana, todos los chequeos del más reciente al más antiguo (orden estable dentro
  // del día). Spec 290 (CA-7): sin ítems de fecha; cada ítem dice si es el primero de su día.
  const { itemsLista, totalChequeos } = useMemo(() => {
    const ordenados = listaRegistros
      .filter((item) => item?.fecha)
      .sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0));
    const items = ordenados.map((item, i) => ({ ...item, primeroDelDia: i === 0 || ordenados[i - 1].fecha !== item.fecha }));
    return { itemsLista: items, totalChequeos: ordenados.length };
  }, [listaRegistros]);

  // Spec 298 (CA-1): solo `data` de la lista usa `itemsVisibles`; gráfica, fotos y totales siguen con la lista completa.
  // No se guarda: cada visita empieza corta.
  const [verTodoHistorial, setVerTodoHistorial] = useState(false);
  const alternarVerTodoHistorial = useCallback(() => setVerTodoHistorial((v) => !v), []);
  const itemsVisibles = verTodoHistorial ? itemsLista : itemsLista.slice(0, FILAS_HISTORIAL_CORTO);

  // Spec 290 (CA-7): chequeos abiertos en el historial (Set nuevo en cada cambio).
  const [expandidos, setExpandidos] = useState(() => new Set());
  const alternarExpandido = useCallback((id) => {
    setExpandidos((previos) => {
      const siguientes = new Set(previos);
      if (siguientes.has(id)) siguientes.delete(id);
      else siguientes.add(id);
      return siguientes;
    });
  }, []);

  useEffect(() => {
    if (Array.isArray(cambiosExternos) && perfilExterno) return undefined;
    let activa = true;
    let fallo = false;
    Promise.all([
      Array.isArray(cambiosExternos) ? null : cargarCambiosFisicos({ onErrorLectura: () => { fallo = true; } }),
      perfilExterno ? null : cargarPerfilUsuario(),
    ]).then(([guardados, perfilCargado]) => {
      if (!activa) return;
      if (guardados) {
        setRegistrosInternos(guardados);
        setLecturaRegistrosLocal(fallo ? 'error' : 'lista');
      }
      if (perfilCargado) setPerfilInterno(perfilCargado);
    });
    return () => { activa = false; };
  }, [cambiosExternos, perfilExterno]);

  // Spec 093: sin perfil real solo cuenta un registro de peso real; si no hay, null («—»).
  // Spec 106 (RF-5): la misma regla que Configuración y la gráfica (`pesoActualConocido`).
  const ultimoPesoConocido = useMemo(
    () => pesoActualConocido(listaRegistros, perfilActivo, { hoy: fechaHoy, perfilReal }),
    [listaRegistros, perfilActivo, perfilReal, fechaHoy]
  );

  return { fechaSeleccionada, registrosInternos, setRegistrosInternos, lecturaRegistrosLocal, perfilInterno, setPerfilInterno, fotosSeleccionadas, setFotosSeleccionadas, avisoLimiteFotos, setAvisoLimiteFotos, mensajeError, setMensajeError, analizando, setAnalizando, textoProgreso, setTextoProgreso, comparandoId, setComparandoId, modalVisible, setModalVisible, pesoSeleccionadoKg, setPesoSeleccionadoKg, pesoAjustado, setPesoAjustado, hora12, setHora12, minutos12, setMinutos12, momentoDia, setMomentoDia, fotosBase64PorRegistroRef, fechaHoy, listaRegistros, perfilActivo, perfilReal, edadInfo, tiempoEntrenoInfo, pesoBasePerfil, alturaCmPerfil, alturaMetrosPerfil, sexoPerfil, itemsLista, totalChequeos, itemsVisibles, verTodoHistorial, alternarVerTodoHistorial, expandidos, alternarExpandido, ultimoPesoConocido };
}
