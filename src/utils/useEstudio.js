import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { mostrarAlerta } from './alertUtils';
import { obtenerFechaLocal } from './dateUtilsLocal';
import { useFechaHoy, useFechaSeleccionadaDeHoy } from './useFechaHoy';
import {
  guardarSesionEstudio,
  actualizarSesionEstudio,
  eliminarSesionEstudio,
  restaurarSesionEstudio,
  cargarSesionesEstudio,
  guardarMateria,
  actualizarMateria,
  eliminarMateria,
  archivarMateria,
  obtenerResumenEstudio,
  existeClaveResumenEstudio,
  guardarResumenEstudio,
} from '../services/estudioStorage';
import { construirContextoResumenEstudio, hayApuntesHoy } from './resumenEstudio';
import { analizarEstudioDelDiaConGemini } from '../services/gemini';
import { vibrarEjercicioCompletado, vibrarError } from '../services/haptics';
import { anunciar } from './accesibilidad';
import { reproducirSonido } from '../services/sonidos';
import { ofrecerDeshacer } from './deshacer';
import { esGeneracionActual, obtenerGeneracionDatos } from './generacionDatos';
import { cargarApiKeyGemini } from '../services/apiKeyStorage';
import { avisarSinClaveIA } from './textosIA';

/**
 * Candado de módulo para evitar llamadas concurrentes a Gemini
 * y sobrevivir al desmontaje / remonte de vistas (Defensa 2).
 */
let analisisEnCurso = null;

/** Spec 103: tras «Borrar todos los datos» el análisis en curso se olvida (y no guardará nada). */
export const olvidarAnalisisEstudioEnCurso = () => {
  analisisEnCurso = null;
};

/**
 * Hook que encapsula la lógica de negocio, filtros y persistencia para la pestaña de Estudio.
 */
export function useEstudio({
  sesionesExternas = [],
  materiasExternas = [],
  onSesionesActualizadas,
  onMateriasActualizadas,
  // Spec 115: sin clave, el aviso ofrece «Ir a Configuración».
  onAbrirConfiguracion,
}) {
  // Spec 135 (D2): «hoy» cambia solo al pasar la medianoche; la fecha elegida lo sigue si estaba en hoy.
  const fechaHoy = useFechaHoy();
  const [fechaSeleccionada, setFechaSeleccionada] = useFechaSeleccionadaDeHoy(fechaHoy);
  const [materiaFiltro, setMateriaFiltro] = useState(null);

  // Estados de Resumen IA (Spec 016)
  const [entradaResumen, setEntradaResumen] = useState(null);
  const [analizando, setAnalizando] = useState(() => Boolean(analisisEnCurso));
  const [progreso, setProgreso] = useState(null);

  const montadoRef = useRef(true);
  const fechaSeleccionadaRef = useRef(fechaSeleccionada);
  useEffect(() => {
    fechaSeleccionadaRef.current = fechaSeleccionada;
  }, [fechaSeleccionada]);

  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
    };
  }, []);

  // Carga del resumen correspondiente a fechaSeleccionada
  useEffect(() => {
    let cancelado = false;
    obtenerResumenEstudio(fechaSeleccionada)
      .then((resumen) => {
        if (!cancelado && montadoRef.current) {
          setEntradaResumen(resumen);
        }
      })
      .catch(() => {
        if (!cancelado && montadoRef.current) {
          setEntradaResumen(null);
        }
      });

    return () => {
      cancelado = true;
    };
  }, [fechaSeleccionada]);

  // Si se monta una instancia mientras hay un análisis en curso a nivel de módulo
  useEffect(() => {
    if (analisisEnCurso) {
      analisisEnCurso.promesa
        .catch(() => {})
        .finally(() => {
          if (montadoRef.current) {
            setAnalizando(false);
            setProgreso(null);
            obtenerResumenEstudio(fechaSeleccionada).then((res) => {
              if (montadoRef.current) {
                setEntradaResumen(res);
              }
            });
          }
        });
    }
  }, [fechaSeleccionada]);

  // Fechas únicas con sesiones para el punto indicador de SelectorSemanal
  const diasConSesiones = useMemo(() => {
    return Array.from(new Set(sesionesExternas.map((s) => s.fecha)));
  }, [sesionesExternas]);

  // Sesiones del día seleccionado ordenadas por creadaEn descendente
  const sesionesDelDia = useMemo(() => {
    return sesionesExternas
      .filter((s) => s.fecha === fechaSeleccionada)
      .sort((a, b) => (b.creadaEn || 0) - (a.creadaEn || 0));
  }, [sesionesExternas, fechaSeleccionada]);

  // Sesiones de la materia filtrada ordenadas por fecha desc y luego creadaEn desc (CA-8)
  const sesionesDeMateria = useMemo(() => {
    if (!materiaFiltro) return [];
    return sesionesExternas
      .filter((s) => s.materiaId === materiaFiltro)
      .sort((a, b) => {
        if (b.fecha !== a.fecha) {
          return b.fecha.localeCompare(a.fecha);
        }
        return (b.creadaEn || 0) - (a.creadaEn || 0);
      });
  }, [sesionesExternas, materiaFiltro]);

  // Diccionario de materias por ID para resolución O(1) y fallback tolerante (Defensa 3)
  const mapaMaterias = useMemo(() => {
    const mapa = new Map();
    materiasExternas.forEach((m) => mapa.set(m.id, m));
    return mapa;
  }, [materiasExternas]);

  const obtenerMateriaPorId = useCallback(
    (materiaId) => {
      const encontrada = mapaMaterias.get(materiaId);
      if (encontrada) return encontrada;
      return { id: materiaId, nombre: 'Sin materia', categoria: 'Personal' };
    },
    [mapaMaterias]
  );

  // Conteo de sesiones por materia para validar antes de borrado y badges
  const conteoPorMateria = useMemo(() => {
    const conteos = {};
    sesionesExternas.forEach((s) => {
      conteos[s.materiaId] = (conteos[s.materiaId] || 0) + 1;
    });
    return conteos;
  }, [sesionesExternas]);

  // Mutaciones de sesiones
  const crearSesion = useCallback(
    async (datos) => {
      // Spec 135: la materia se valida con la lista guardada (la de aquí puede ser vieja).
      const nuevaSesion = await guardarSesionEstudio(datos, { fechaHoy });
      if (typeof onSesionesActualizadas === 'function') {
        onSesionesActualizadas((prev) => [nuevaSesion, ...prev]);
      }
      return nuevaSesion;
    },
    [fechaHoy, onSesionesActualizadas]
  );

  const actualizarSesion = useCallback(
    async (id, fecha, cambios) => {
      const sesionActualizada = await actualizarSesionEstudio(id, fecha, cambios);
      if (typeof onSesionesActualizadas === 'function') {
        onSesionesActualizadas((prev) =>
          prev.map((s) => (s.id === id ? sesionActualizada : s))
        );
      }
      return sesionActualizada;
    },
    [onSesionesActualizadas]
  );

  // Spec 094: un toque borra y se ofrece «Deshacer»; al deshacer se relee la lista para conservar su orden.
  const borrarSesion = useCallback(
    async (id, fecha) => {
      let borrado;
      try {
        borrado = await eliminarSesionEstudio(id, fecha);
      } catch (error) {
        mostrarAlerta(
          'Error al eliminar',
          error?.message || 'No se pudo eliminar la sesión de estudio.',
          [{ text: 'Entendido', style: 'cancel' }]
        );
        return null;
      }
      if (typeof onSesionesActualizadas === 'function') {
        onSesionesActualizadas((prev) => prev.filter((s) => s.id !== id));
      }
      if (borrado?.sesion) {
        const { sesion, indice } = borrado;
        ofrecerDeshacer({
          texto: 'Sesión borrada',
          onDeshacer: async () => {
            await restaurarSesionEstudio(sesion, indice);
            // Solo un fallo de restaurar llega al aviso; el refresco falla aparte (la sesión ya volvió).
            try {
              const lista = await cargarSesionesEstudio();
              if (typeof onSesionesActualizadas === 'function') {
                onSesionesActualizadas(lista);
              }
            } catch (error) {
              console.error('Error al refrescar tras deshacer el borrado de una sesión:', error);
            }
          },
        });
      }
      return id;
    },
    [onSesionesActualizadas]
  );

  // Mutaciones de materias
  const crearNuevaMateria = useCallback(
    async (datos) => {
      const listaActualizada = await guardarMateria(datos);
      if (typeof onMateriasActualizadas === 'function') {
        onMateriasActualizadas(listaActualizada);
      }
      return listaActualizada;
    },
    [onMateriasActualizadas]
  );

  const editarMateria = useCallback(
    async (id, datos) => {
      const listaActualizada = await actualizarMateria(id, datos);
      if (typeof onMateriasActualizadas === 'function') {
        onMateriasActualizadas(listaActualizada);
      }
      return listaActualizada;
    },
    [onMateriasActualizadas]
  );

  // Spec 114 (RF-2): archivar o recuperar. Si la materia del filtro activo se archiva, vuelve a «Todas».
  const cambiarArchivadaMateria = useCallback(
    async (id, archivada) => {
      const listaActualizada = await archivarMateria(id, archivada);
      if (archivada) setMateriaFiltro((actual) => (actual === id ? null : actual));
      if (typeof onMateriasActualizadas === 'function') {
        onMateriasActualizadas(listaActualizada);
      }
      return listaActualizada;
    },
    [onMateriasActualizadas]
  );

  const borrarMateria = useCallback(
    async (id) => {
      const listaActualizada = await eliminarMateria(id);
      if (typeof onMateriasActualizadas === 'function') {
        onMateriasActualizadas(listaActualizada);
      }
      return listaActualizada;
    },
    [onMateriasActualizadas]
  );

  // Ejecutor del Análisis IA del Día de Estudio (Spec 016)
  const manejarAnalizar = useCallback(async () => {
    if (analisisEnCurso) {
      return;
    }

    const fechaHoyActual = obtenerFechaLocal();
    if (fechaHoyActual !== fechaSeleccionada) {
      mostrarAlerta(
        'Día no disponible',
        'Cambió el día; vuelve a abrir el día de hoy.'
      );
      return;
    }

    // Spec 100: sin apuntes hoy no hay nada que analizar; no se llama a Gemini.
    if (!hayApuntesHoy(sesionesExternas.filter((s) => s.fecha === fechaHoyActual))) {
      return;
    }

    // Spec 115: sin clave no se llama a Gemini; se explica qué falta (el botón ya lo hace, esto es la defensa).
    let hayClave = false;
    try {
      hayClave = Boolean(await cargarApiKeyGemini());
    } catch {
      hayClave = false;
    }
    if (!hayClave) {
      avisarSinClaveIA({ onIrAConfiguracion: onAbrirConfiguracion });
      return;
    }
    if (analisisEnCurso) return;

    setAnalizando(true);
    setProgreso(null);

    // Spec 103: si se borran los datos durante el análisis, no se escribe ni se avisa nada.
    const generacion = obtenerGeneracionDatos();
    let promesaAnalisis = null;
    promesaAnalisis = (async () => {
      try {
        const yaExiste = await existeClaveResumenEstudio(fechaHoyActual);
        if (yaExiste) {
          const resumenGuardado = await obtenerResumenEstudio(fechaHoyActual);
          if (montadoRef.current) {
            setEntradaResumen(resumenGuardado);
          }
          if (!resumenGuardado) {
            mostrarAlerta(
              'Análisis de estudio',
              'Hay un resumen de hoy que no se pudo leer; no se volverá a analizar.'
            );
          }
          return;
        }

        const contexto = construirContextoResumenEstudio({
          sesiones: sesionesExternas,
          materias: materiasExternas,
          fechaHoy: fechaHoyActual,
        });

        const { resultado, modeloUsado, hora12h } =
          await analizarEstudioDelDiaConGemini(contexto, {
            onProgreso: (p) => {
              if (montadoRef.current) {
                setProgreso(p);
              }
            },
          });

        const entrada = {
          resultado,
          generadoEn: Date.now(),
          hora12h,
          firmas: contexto.firmas,
          modeloUsado,
        };

        if (!esGeneracionActual(generacion)) return;
        await guardarResumenEstudio(fechaHoyActual, entrada);

        if (montadoRef.current && fechaSeleccionadaRef.current === fechaHoyActual) {
          setEntradaResumen(entrada);
        }
        vibrarEjercicioCompletado();
        anunciar('Resumen del día de estudio listo');
        reproducirSonido('exito');
      } catch (error) {
        if (!esGeneracionActual(generacion)) return;
        if (error?.message && error.message.includes('Ya existe')) {
          const resumenGuardado = await obtenerResumenEstudio(fechaHoyActual);
          if (montadoRef.current && fechaSeleccionadaRef.current === fechaHoyActual) {
            setEntradaResumen(resumenGuardado);
          }
          if (!resumenGuardado) {
            mostrarAlerta(
              'Análisis de estudio',
              'Hay un resumen de hoy que no se pudo leer; no se volverá a analizar.'
            );
          }
        } else {
          vibrarError();
          reproducirSonido('error');
          mostrarAlerta(
            'Análisis de estudio',
            error?.message || 'Error al analizar el día de estudio.'
          );
        }
      } finally {
        if (analisisEnCurso?.promesa === promesaAnalisis) analisisEnCurso = null;
        if (montadoRef.current) {
          setAnalizando(false);
          setProgreso(null);
        }
      }
    })();

    analisisEnCurso = {
      fecha: fechaHoyActual,
      promesa: promesaAnalisis,
    };

    await promesaAnalisis;
  }, [fechaSeleccionada, sesionesExternas, materiasExternas, onAbrirConfiguracion]);

  return {
    fechaHoy,
    fechaSeleccionada,
    setFechaSeleccionada,
    materiaFiltro,
    setMateriaFiltro,
    diasConSesiones,
    sesionesDelDia,
    sesionesDeMateria,
    conteoPorMateria,
    obtenerMateriaPorId,
    crearSesion,
    actualizarSesion,
    borrarSesion,
    crearNuevaMateria,
    editarMateria,
    borrarMateria,
    cambiarArchivadaMateria,
    entradaResumen,
    analizando,
    progreso,
    manejarAnalizar,
  };
}
