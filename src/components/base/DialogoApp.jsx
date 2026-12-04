/**
 * Diálogo de la app en la web (Spec 096, RF-5 a RF-7). Sustituye a `window.confirm`/`window.alert`:
 * `mostrarAlerta` pide el aviso con `pedirDialogo` y este componente, montado una vez en App, lo muestra
 * con todos sus botones en orden. En móvil no pinta nada (allí sigue `Alert.alert`).
 *
 * - Cola: un aviso nuevo espera a que se cierre el actual. Los pedidos antes de montarse entran en el
 *   estado inicial (`tomarPendientes`), así el efecto no hace setState síncrono.
 * - Responder: primero se cierra el diálogo y la acción (`onPress`) se ejecuta en el siguiente frame,
 *   cuando el diálogo ya salió de la pila de modales. Así el foco vuelve bien a quien abrió el
 *   formulario si la acción lo cierra. Si el componente se desmonta antes, la acción se ejecuta igual.
 * - Portal: el Modal se monta solo mientras hay un aviso, para que su portal sea el último de <body>
 *   y quede encima de cualquier formulario abierto (RNW crea el portal al montarse).
 * - Accesible: `role="alertdialog"`, `aria-modal`, título y mensaje enlazados; foco inicial en cancelar
 *   (o en el último botón); Escape ejecuta cancelar, el único botón o nada. Sin región viva.
 */
import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import ModalAccesible from '../ModalAccesible';
import { Text } from './Texto';
import { TOKENS } from '../../theme/tokens';
import { indiceBotonEscape, indiceBotonInicial, suscribirDialogo, tomarPendientes } from '../../utils/dialogoApp';

const C = TOKENS.colors;
const T = TOKENS.typography;

// Mismas variantes que `Boton.jsx` (primario, secundario y peligro).
export const VARIANTES_DIALOGO = {
  primario: {
    fondo: C.accent,
    fondoPulsado: C.accentPressed,
    texto: C.onAccent,
    borde: C.accent,
  },
  // Spec 286: sin borde visible, igual que el secundario de `Boton.jsx`.
  secundario: {
    fondo: C.surfaceInteractive,
    fondoPulsado: C.borderDefault,
    texto: C.textPrimary,
    borde: C.surfaceInteractive,
    bordePulsado: C.borderDefault,
  },
  peligro: {
    fondo: C.dangerBg,
    fondoPulsado: C.surfaceInteractive,
    texto: C.danger,
    borde: C.dangerBg,
  },
};

export const varianteDeBoton = (boton) => {
  if (boton?.style === 'destructive') return 'peligro';
  // Spec 191: `secundario` se ve como secundario sin ser el botón de cancelar (Escape y foco no cambian).
  if (boton?.style === 'cancel' || boton?.secundario === true) return 'secundario';
  return 'primario';
};

const enfocar = (nodo) => {
  if (nodo && typeof nodo.focus === 'function') nodo.focus({ preventScroll: true });
};

function DialogoAppWeb() {
  const [cola, setCola] = useState(() => tomarPendientes());
  const actual = cola[0] ?? null;
  const actualId = actual?.id ?? null;
  const accionPendienteRef = useRef(null);
  const respondidoRef = useRef(null);
  const botonInicialRef = useRef(null);
  const mostradoRef = useRef(false);
  const idTitulo = useId();
  const idMensaje = useId();

  useEffect(() => suscribirDialogo((dialogo) => setCola((p) => [...p, dialogo])), []);

  // La acción del botón pulsado corre cuando el diálogo ya se cerró (B1 de la revisión).
  useEffect(() => {
    const accion = accionPendienteRef.current;
    if (!accion) return undefined;
    accionPendienteRef.current = null;
    let hecha = false;
    const ejecutar = () => {
      if (hecha) return;
      hecha = true;
      try {
        accion();
      } catch {
        // Un fallo en la acción no debe romper el diálogo ni la cola (sin console.warn: LogBox lo mostraría).
      }
    };
    const frame = requestAnimationFrame(ejecutar);
    return () => {
      cancelAnimationFrame(frame);
      ejecutar();
    };
  }, [actualId]);

  // Con el diálogo ya visible, un aviso siguiente de la cola recibe el foco en el siguiente frame.
  useEffect(() => {
    if (actualId == null) {
      mostradoRef.current = false;
      return undefined;
    }
    if (!mostradoRef.current) return undefined;
    const frame = requestAnimationFrame(() => enfocar(botonInicialRef.current));
    return () => cancelAnimationFrame(frame);
  }, [actualId]);

  const responder = useCallback(
    (indice) => {
      if (!actual || respondidoRef.current === actual.id) return;
      respondidoRef.current = actual.id;
      const boton = indice >= 0 ? actual.botones[indice] : null;
      accionPendienteRef.current = typeof boton?.onPress === 'function' ? boton.onPress : null;
      setCola((p) => p.slice(1));
    },
    [actual]
  );

  const alEscape = useCallback(() => {
    if (!actual) return;
    responder(indiceBotonEscape(actual.botones));
  }, [actual, responder]);

  const alMostrar = useCallback(() => {
    mostradoRef.current = true;
    enfocar(botonInicialRef.current);
  }, []);

  const botones = actual?.botones ?? [];
  const inicial = indiceBotonInicial(botones);

  // RNW crea el portal del Modal (un <div> al final de <body>) al MONTARSE, no al hacerse visible.
  // Si el Modal viviera montado desde el arranque, su portal quedaría antes que el de cualquier
  // formulario abierto después y el diálogo se pintaría debajo. Por eso solo se monta con un aviso.
  if (!actual) return null;

  return (
    <ModalAccesible visible transparent animationType="fade" onRequestClose={alEscape} onShow={alMostrar}>
      <View style={styles.fondo}>
        <View
          style={styles.tarjeta}
          role="alertdialog"
          aria-modal
          aria-labelledby={idTitulo}
          aria-describedby={actual.mensaje ? idMensaje : undefined}
        >
          <Text nativeID={idTitulo} accessibilityRole="header" aria-level={2} style={styles.titulo}>
            {actual.titulo}
          </Text>
          {actual.mensaje ? (
            <Text nativeID={idMensaje} style={styles.mensaje}>
              {actual.mensaje}
            </Text>
          ) : null}
          <View style={styles.botones}>
            {botones.map((boton, i) => {
              const v = VARIANTES_DIALOGO[varianteDeBoton(boton)];
              const texto = String(boton?.text ?? 'OK');
              return (
                <Pressable
                  key={`${actual.id}-${i}`}
                  ref={i === inicial ? botonInicialRef : undefined}
                  accessibilityRole="button"
                  accessibilityLabel={texto}
                  onPress={() => responder(i)}
                  style={({ pressed }) => [
                    styles.boton,
                    {
                      backgroundColor: pressed ? v.fondoPulsado : v.fondo,
                      borderColor: pressed ? (v.bordePulsado ?? v.borde) : v.borde,
                    },
                  ]}
                >
                  <Text numberOfLines={2} style={[styles.textoBoton, { color: v.texto }]}>
                    {texto}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </ModalAccesible>
  );
}

export default function DialogoApp() {
  if (Platform.OS !== 'web') return null;
  return <DialogoAppWeb />;
}

const styles = StyleSheet.create({
  fondo: {
    flex: 1,
    backgroundColor: C.scrim,
    alignItems: 'center',
    justifyContent: 'center',
    padding: TOKENS.spacing.md,
  },
  tarjeta: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: C.surfaceElevated,
    borderRadius: TOKENS.radii.md,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderDefault,
    padding: TOKENS.spacing.lg,
    gap: TOKENS.spacing.sm,
  },
  titulo: { ...T.tituloHoja, color: C.textPrimary },
  mensaje: { ...T.body, color: C.textSecondary },
  botones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: TOKENS.spacing.sm,
    marginTop: TOKENS.spacing.md,
  },
  boton: {
    flexGrow: 1,
    minHeight: TOKENS.touchTarget.minSize,
    paddingHorizontal: TOKENS.spacing.md,
    borderRadius: TOKENS.radii.md,
    borderWidth: TOKENS.borders.width,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoBoton: { ...T.callout, fontWeight: '600', textAlign: 'center' },
});
