import React, { useEffect, useId, useState } from 'react';
import { Modal, Platform } from 'react-native';
import RegionAnuncios from './base/RegionAnuncios';
import { crearGestorModales } from '../utils/gestorModales';
import { usePreferenciaMovimiento } from '../utils/movimiento';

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
});

const enfocarDialogo = () => {
  if (typeof document === 'undefined') return;
  const dialogos = document.querySelectorAll('[aria-modal="true"]');
  const dialogo = dialogos[dialogos.length - 1];
  if (!dialogo) return;
  const destino = dialogo.querySelector('[role="heading"]') || dialogo;
  if (!destino.hasAttribute('tabindex')) destino.setAttribute('tabindex', '-1');
  destino.focus({ preventScroll: true });
};

function ModalAccesibleWeb({ visible, children, onShow, cerrarConEscape = false, ...props }) {
  const id = useId();
  const [esSuperior, setEsSuperior] = useState(false);
  const { onRequestClose } = props;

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

  useEffect(() => {
    if (!visible) return undefined;
    const actualizar = () => setEsSuperior(gestor.esSuperior(id));
    const cancelar = gestor.suscribir(actualizar);
    gestor.abrir(id);
    return () => {
      cancelar();
      setEsSuperior(false);
      gestor.cerrar(id);
    };
  }, [visible, id]);

  const alMostrar = (...args) => {
    enfocarDialogo();
    if (typeof onShow === 'function') onShow(...args);
  };

  return (
    <Modal visible={visible} onShow={alMostrar} {...props}>
      {children}
      {visible && esSuperior ? <RegionAnuncios /> : null}
    </Modal>
  );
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
    const { cerrarConEscape, ...resto } = props;
    return <Modal {...resto} animationType={animationType} />;
  }
  return <ModalAccesibleWeb {...props} animationType={animationType} />;
}
