/**
 * Cápsula «Comida borrada · Deshacer» bajo la cabecera de la pantalla (Spec 094; Spec 242: arriba, para no tapar botones).
 * Montada una vez en App (como <ConfirmacionGuardado/>) y oculta en Live Mode.
 *
 * - Dura 5 s; con lector de pantalla, 15 s desde que aparece (`isScreenReaderEnabled` es asíncrono:
 *   si responde `true` después, el plazo se alarga). También escucha `screenReaderChanged`.
 * - Se pausa mientras el foco, el puntero o el dedo están en «Deshacer» (`onFocus`/`onHoverIn`/`onPressIn`)
 *   y se reanuda al salir. El foco de TalkBack no llega como `onFocus`: por eso existen los 15 s.
 * - El foco no se mueve a la cápsula: el mínimo aceptado es el anuncio único con `anunciar` más los 15 s.
 *   Por eso no lleva región viva ni se oculta al lector.
 * - Al expirar (o al desmontarse) confirma el borrado; al deshacer anuncia «Recuperado» (o `textoDeshecho`).
 * - Spec 108 (B4): en la web, al borrar (el botón que borró se desmonta) y al deshacer (la cápsula se va),
 *   el foco va al título de la pantalla con `enfocarRespaldo`, para que nunca caiga en `body`.
 */
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { Text } from './Texto';
import Pulsable from './Pulsable';
import { TOKENS } from '../../theme/tokens';
import { confirmarPendiente, deshacerPendiente, suscribirDeshacer } from '../../utils/deshacer';
import { mostrarConfirmacion } from '../../utils/confirmacionGuardado';
import { anunciar } from '../../utils/accesibilidad';
import { mostrarAlerta } from '../../utils/alertUtils';
import { usePreferenciaMovimiento } from '../../utils/movimiento';
import { enfocarRespaldo } from '../../utils/focoRespaldo';

export const DURACION_DESHACER_MS = 5000;
export const DURACION_DESHACER_LECTOR_MS = 15000;

export default function AvisoDeshacer({ insetsTop = 0 }) {
  const { reducir } = usePreferenciaMovimiento();
  const [aviso, setAviso] = useState(null);
  const avisoRef = useRef(null);
  const timerRef = useRef(null);
  const restanteRef = useRef(0);
  const desdeRef = useRef(0);
  const pausadoRef = useRef(false);
  const lectorRef = useRef(false);
  const extendidoRef = useRef(false);
  // Los manejadores de pausa viven en una ref para que el botón los use sin recrear el efecto.
  const controlRef = useRef({ pausar: () => {}, reanudar: () => {}, soltar: () => {} });

  useEffect(() => {
    let vigente = true;

    const limpiarTimer = () => {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    };

    const expirar = () => {
      const actual = avisoRef.current;
      limpiarTimer();
      avisoRef.current = null;
      if (vigente) setAviso(null);
      if (actual) confirmarPendiente(actual.id);
    };

    const programar = () => {
      limpiarTimer();
      if (pausadoRef.current || !avisoRef.current) return;
      desdeRef.current = Date.now();
      timerRef.current = setTimeout(expirar, Math.max(0, restanteRef.current));
    };

    const aplicarLector = (activo) => {
      lectorRef.current = Boolean(activo);
      if (!activo || !avisoRef.current || extendidoRef.current) return;
      extendidoRef.current = true;
      if (!pausadoRef.current) restanteRef.current -= Date.now() - desdeRef.current;
      restanteRef.current += DURACION_DESHACER_LECTOR_MS - DURACION_DESHACER_MS;
      programar();
    };

    const consultarLector = () => {
      try {
        Promise.resolve(AccessibilityInfo.isScreenReaderEnabled?.())
          .then((activo) => {
            if (vigente) aplicarLector(activo);
          })
          .catch(() => {});
      } catch {
        // sin API de accesibilidad: se queda en 5 s
      }
    };

    let suscripcionLector = null;
    try {
      suscripcionLector = AccessibilityInfo.addEventListener?.('screenReaderChanged', aplicarLector) ?? null;
    } catch {
      suscripcionLector = null;
    }

    const quitar = suscribirDeshacer((nuevo) => {
      if (!nuevo) {
        // El pendiente se confirmó desde fuera (respaldo, expiración): el aviso se oculta.
        limpiarTimer();
        avisoRef.current = null;
        if (vigente) setAviso(null);
        return;
      }
      avisoRef.current = nuevo;
      pausadoRef.current = false;
      extendidoRef.current = lectorRef.current;
      restanteRef.current = lectorRef.current ? DURACION_DESHACER_LECTOR_MS : DURACION_DESHACER_MS;
      setAviso(nuevo);
      programar();
      anunciar(`${nuevo.texto}. Deshacer disponible`);
      consultarLector();
      // Spec 108 (B4): solo si el foco se perdió (el botón «Borrar» ya no existe).
      enfocarRespaldo();
    });

    controlRef.current = {
      pausar: () => {
        if (pausadoRef.current || !avisoRef.current) return;
        restanteRef.current -= Date.now() - desdeRef.current;
        pausadoRef.current = true;
        limpiarTimer();
      },
      reanudar: () => {
        if (!pausadoRef.current) return;
        pausadoRef.current = false;
        programar();
      },
      soltar: () => {
        limpiarTimer();
        avisoRef.current = null;
        setAviso(null);
      },
    };

    return () => {
      vigente = false;
      quitar();
      limpiarTimer();
      suscripcionLector?.remove?.();
      avisoRef.current = null;
      // Sin aviso visible (Live Mode, desmontaje) el borrado pendiente queda definitivo.
      confirmarPendiente();
    };
  }, []);

  if (!aviso) return null;

  const deshacer = async () => {
    const { id } = aviso;
    const textoDeshecho = aviso.textoDeshecho || 'Recuperado';
    controlRef.current.soltar();
    try {
      const hecho = await deshacerPendiente(id);
      if (hecho) {
        anunciar(textoDeshecho);
        mostrarConfirmacion(textoDeshecho);
        // Spec 108 (B4): la cápsula se va (y puede seguir en la página mientras se funde): siempre al título.
        enfocarRespaldo({ siempre: true });
      }
    } catch (error) {
      mostrarAlerta('No se pudo deshacer', error?.message || 'No se pudo recuperar el registro.', [
        { text: 'Entendido', style: 'cancel' },
      ]);
    }
  };

  const entrada = reducir ? FadeIn.duration(150) : ZoomIn.springify().damping(28).stiffness(400); // Spec 157 (CA-1): ~290 ms (antes ~440)
  return (
    <Animated.View
      key={aviso.id}
      entering={entrada}
      exiting={FadeOut.duration(150)}
      pointerEvents="box-none"
      style={[styles.capa, { top: insetsTop + TOKENS.spacing.ms + TOKENS.touchTarget.iconButtonSize + TOKENS.spacing.md }]}
    >
      <View style={styles.capsula}>
        <Feather name="trash-2" size={16} color={TOKENS.colors.textSecondary} />
        <Text style={styles.texto} numberOfLines={2}>
          {aviso.texto}
        </Text>
        <Pulsable
          accessibilityRole="button"
          accessibilityLabel="Deshacer"
          onPress={deshacer}
          onPressIn={() => controlRef.current.pausar()}
          onPressOut={() => controlRef.current.reanudar()}
          onFocus={() => controlRef.current.pausar()}
          onBlur={() => controlRef.current.reanudar()}
          onHoverIn={() => controlRef.current.pausar()}
          onHoverOut={() => controlRef.current.reanudar()}
          hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
          style={styles.boton}
        >
          <Feather name="rotate-ccw" size={16} color={TOKENS.colors.textPrimary} />
          <Text style={styles.textoBoton} maxFontSizeMultiplier={TOKENS.escalaTexto.compacta}>
            Deshacer
          </Text>
        </Pulsable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Por encima de <ConfirmacionGuardado/> (zIndex 1000) si coinciden.
  capa: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: TOKENS.spacing.md,
    zIndex: 1001,
  },
  capsula: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.sm,
    maxWidth: '100%',
    paddingLeft: TOKENS.spacing.md,
    paddingRight: TOKENS.spacing.xs,
    paddingVertical: TOKENS.spacing.xs,
    borderRadius: TOKENS.radii.pill,
    backgroundColor: TOKENS.colors.surfaceElevated,
    borderWidth: TOKENS.borders.width,
    borderColor: TOKENS.colors.borderStrong,
  },
  texto: {
    ...TOKENS.typography.callout,
    fontWeight: '600',
    color: TOKENS.colors.textPrimary,
    flexShrink: 1,
  },
  boton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: TOKENS.spacing.xs,
    minHeight: TOKENS.touchTarget.minSize,
    minWidth: TOKENS.touchTarget.minSize,
    paddingHorizontal: TOKENS.spacing.ms,
    borderRadius: TOKENS.radii.pill,
  },
  textoBoton: { ...TOKENS.typography.callout, fontWeight: '700', color: TOKENS.colors.textPrimary },
});
