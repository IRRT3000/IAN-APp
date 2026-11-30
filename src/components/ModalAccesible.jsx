import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Modal, Platform } from 'react-native';
import RegionAnuncios from './base/RegionAnuncios';
import { crearGestorModales } from '../utils/gestorModales';
import { crearTrampaHistorial } from '../utils/trampaHistorial';
import { marcarCierreModal } from '../utils/ultimoCierreModal';
import { usePreferenciaMovimiento } from '../utils/movimiento';
import {
  buscarTituloModalSuperior,
  buscarTituloPantalla,
  enfocarNodo,
  enlazarTitulo,
  focoPerdido,
} from '../utils/focoRespaldo';

// Spec 108: se reexportan para quien ya importa de aquí.
export { enlazarTitulo, enfocarRespaldo } from '../utils/focoRespaldo';

/**
 * <Modal> con aislamiento del fondo para lectores de pantalla en web (Spec 026, RF-4).
 * En iOS/Android (y en Jest) devuelve el <Modal> de react-native sin cambios: el modal nativo ya
 * aísla su ventana y `anunciar` usa la API del sistema.
 * En web: #root queda inert + aria-hidden mientras haya modales; el foco va al título del modal
 * (o al diálogo si no tiene) y vuelve al control que lo abrió; el modal superior monta su propia
 * región de anuncios, porque la de App.js queda dentro del #root inerte.
 *
 * El foco inicial se mueve en `onShow`: react-native-web solo activa la trampa de foco
 * (ModalFocusTrap) del modal nuevo al terminar su animación; si se enfocara antes, la trampa del
 * modal de debajo (p. ej. el catálogo bajo "Nuevo ejercicio") recuperaría el foco.
 */
const esWeb = Platform.OS === 'web';

const gestor = crearGestorModales({
  obtenerRaiz: () => (typeof document !== 'undefined' ? document.getElementById('root') : null),
  obtenerActivo: () => (typeof document !== 'undefined' ? document.activeElement : null),
  // Spec 108 (RF-5, B1): sin control al que volver, el título del modal de arriba o el de la pantalla.
  obtenerRespaldo: (hayModales) => {
    if (typeof document === 'undefined') return null;
    return hayModales ? buscarTituloModalSuperior(document) : buscarTituloPantalla(document.getElementById('root'));
  },
  enfocarRespaldo: enfocarNodo,
});

// Spec 107 (RF-2): el Atrás del navegador cierra el modal de arriba en lugar de salir de la app.
const trampa = crearTrampaHistorial({
  obtenerHistory: () =>
    typeof window !== 'undefined' && window.history && typeof window.history.pushState === 'function'
      ? window.history
      : null,
  escucharPopstate: (fn) => {
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('popstate', fn);
    }
  },
  esSuperior: (id) => gestor.esSuperior(id),
});

/**
 * Spec 132: en la web, la pantalla a la vista (una pestaña que no es Inicio, o «Tu año») ocupa la misma entrada del
 * historial que los modales, pero «de fondo»: un Atrás solo la usa si no hay ningún modal. Devuelve la baja.
 */
export const registrarAtrasDePantalla = (id, obtenerAlVolver) =>
  esWeb ? trampa.registrar(id, obtenerAlVolver, { fondo: true }) : () => {};

/** Spec 107 (RF-3, I5): marca el cierre al pasar de visible a oculto o al desmontarse visible. */
function useMarcarCierre(visible) {
  useEffect(() => {
    if (!visible) return undefined;
    return marcarCierreModal;
  }, [visible]);
}

/**
 * Spec 108 (RF-4): antes de mover el foco, el diálogo de arriba (y el `aria-modal` que lo envuelve, como
 * en `DialogoApp`) recibe su nombre con `aria-labelledby` (o `aria-label` con la prop `etiqueta`).
 */
const enfocarDialogo = (etiqueta) => {
  if (typeof document === 'undefined') return;
  const dialogos = document.querySelectorAll('[aria-modal="true"]');
  const dialogo = dialogos[dialogos.length - 1];
  if (!dialogo) return;
  let actual = dialogo;
  while (actual) {
    enlazarTitulo(actual, { etiqueta });
    actual = actual.parentElement ? actual.parentElement.closest('[aria-modal="true"]') : null;
  }
  const destino = dialogo.querySelector('[role="heading"]') || dialogo;
  if (!destino.hasAttribute('tabindex')) destino.setAttribute('tabindex', '-1');
  destino.focus({ preventScroll: true });
};

function ModalAccesibleWeb({ visible, children, onShow, onDismiss, cerrarConEscape = false, etiqueta, ...props }) {
  const id = useId();
  // Spec 108 (RF-4): aperturas del gestor cuando este modal se cerró (ver `alOcultar`).
  const aperturasAlCerrarRef = useRef(null);
  const [esSuperior, setEsSuperior] = useState(false);
  const { onRequestClose } = props;
  useMarcarCierre(visible);

  // Spec 107 (RF-2, B3): el Atrás del navegador llama al cierre vigente (se lee del ref en el momento).
  const alVolverRef = useRef(onRequestClose);
  useEffect(() => {
    alVolverRef.current = onRequestClose;
  });
  useEffect(() => {
    if (!visible) return undefined;
    return trampa.registrar(id, () => alVolverRef.current);
  }, [visible, id]);

  // Spec 103 (RF-7): Escape cierra el modal si es el de arriba de la pila propia. Es un respaldo de la
  // escucha de react-native-web (que decide el modal activo con su propia pila y en `keyup`): solo lo
  // activa quien tiene un cierre que tolera dos llamadas (Configuración). Con un diálogo encima, este
  // modal no es el superior y Escape cierra primero el diálogo.
  useEffect(() => {
    if (!cerrarConEscape || !visible || !esSuperior || typeof document === 'undefined') return undefined;
    if (typeof onRequestClose !== 'function') return undefined;
    const alPulsar = (evento) => {
      if (evento?.key === 'Escape') onRequestClose();
    };
    document.addEventListener('keydown', alPulsar);
    return () => document.removeEventListener('keydown', alPulsar);
  }, [cerrarConEscape, visible, esSuperior, onRequestClose]);

  // Spec 137 (W2): el elemento con foco antes de abrir se guarda en un efecto de layout, que corre antes que los
  // efectos del <Modal> de react-native-web (su trampa de foco puede mover el foco dentro del modal antes de que
  // corra el efecto de abajo). Es el control al que vuelve el foco al cerrar con Escape o «Cancelar».
  const openerRef = useRef(null);
  useLayoutEffect(() => {
    if (!visible || typeof document === 'undefined') return;
    openerRef.current = document.activeElement;
  }, [visible]);

  useEffect(() => {
    if (!visible) return undefined;
    const actualizar = () => setEsSuperior(gestor.esSuperior(id));
    const cancelar = gestor.suscribir(actualizar);
    gestor.abrir(id, openerRef.current);
    openerRef.current = null;
    return () => {
      cancelar();
      setEsSuperior(false);
      gestor.cerrar(id);
      aperturasAlCerrarRef.current = gestor.aperturas();
    };
  }, [visible, id]);

  const alMostrar = (...args) => {
    enfocarDialogo(etiqueta);
    if (typeof onShow === 'function') onShow(...args);
  };

  // Spec 108 (RF-4, RF-5): al terminar de fundirse, react-native-web devuelve el foco a quien abrió este
  // modal (y lo pisa el del gestor). Si mientras tanto se abrió otro (el catálogo se funde bajo la sesión
  // en vivo), ese opener está bajo la pantalla inerte y la trampa del de arriba acaba en su primer botón:
  // el foco vuelve a su título. Sin modales, si lo devolvió a `body` (el alta abre sin foco), va al título
  // de la pantalla.
  const alOcultar = (...args) => {
    const cerradoCon = aperturasAlCerrarRef.current;
    aperturasAlCerrarRef.current = null;
    if (cerradoCon !== null && typeof document !== 'undefined') {
      if (gestor.tamano() > 0 && gestor.aperturas() > cerradoCon) {
        enfocarNodo(buscarTituloModalSuperior(document));
      } else if (gestor.tamano() === 0 && focoPerdido(document.activeElement)) {
        enfocarNodo(buscarTituloPantalla(document.getElementById('root')));
      }
    }
    if (typeof onDismiss === 'function') onDismiss(...args);
  };

  return (
    <Modal visible={visible} onShow={alMostrar} onDismiss={alOcultar} {...props}>
      {children}
      {visible && esSuperior ? <RegionAnuncios /> : null}
    </Modal>
  );
}

/** Spec 107 (I5): en nativo el `<Modal>` de siempre, marcando su cierre para la barra de pestañas. */
function ModalNativo(props) {
  useMarcarCierre(props.visible);
  return <Modal {...props} />;
}

/**
 * Spec 103: con «reducir movimiento» (del sistema o «Quitar animaciones») el Modal no se desliza ni
 * se funde: su `animationType` no pasa por Reanimated, así que se apaga aquí. Va después de `{...props}`
 * para ganar al que traiga quien lo usa.
 */
export default function ModalAccesible(props) {
  const { reducir } = usePreferenciaMovimiento();
  const animationType = reducir ? 'none' : props.animationType;
  if (!esWeb) {
    const { cerrarConEscape, etiqueta, ...resto } = props;
    return <ModalNativo {...resto} animationType={animationType} />;
  }
  return <ModalAccesibleWeb {...props} animationType={animationType} />;
}
