/**
 * Recordatorio diario en Configuración (Spec 087, RF-1 y RF-2). Solo en nativo.
 * Spec 120 (RF-4): debajo, «Avisar al terminar el descanso» (encendido por defecto) y, sin permiso,
 * «Permitir notificaciones» (`pedirPermisoNotificaciones` de la 118, sin tocar ninguna preferencia).
 * Spec 143: también en la web cuando el navegador tiene avisos (solo con la pestaña abierta).
 */
import React, { useEffect, useRef, useState } from 'react';
import { AppState, Platform, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Boton, InterruptorFila, Pulsable, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { mostrarAlerta } from '../../utils/alertUtils';
import { anunciar } from '../../utils/accesibilidad';
import {
  activarRecordatorio,
  cambiarHoraRecordatorio,
  cargarRecordatorio,
  desactivarRecordatorio,
  pedirPermisoNotificaciones,
  permisoConcedido,
} from '../../services/recordatorios';
import { cargarAvisoDescansoFondo, guardarAvisoDescansoFondo } from '../../services/avisoDescanso';
import { HORA_MAX, HORA_MIN, horaValida, textoHora } from '../../utils/recordatorios';
import { NOTA_AVISOS_WEB, avisosWebDisponibles } from '../../services/notificacionesWeb';

export const TEXTO_SIN_PERMISO = 'Sin permiso: actívalo en los ajustes del teléfono.';
export const TITULO_AVISO_DESCANSO_UI = 'Avisar al terminar el descanso';
export const NOTA_AVISO_DESCANSO = 'Sirve con la pantalla bloqueada. Necesita permiso de notificaciones.';
// Spec 143: en la web.
export const NOTA_AVISO_DESCANSO_WEB = 'Avisa si la pestaña está oculta al terminar. Necesita permiso de notificaciones.';
const SIN_PERMISO_WEB = 'Puedes permitir los avisos de IXN en los ajustes del navegador.';
const SIN_PERMISO_TELEFONO = 'Puedes activar las notificaciones de IXN en los ajustes del teléfono.';

function BotonHora({ icono, etiqueta, deshabilitado, onPress }) {
  return (
    <Pulsable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      aria-disabled={deshabilitado || undefined}
      disabled={deshabilitado}
      haptico="ligero"
      onPress={onPress}
      style={[styles.botonHora, deshabilitado && styles.botonHoraApagado]}
    >
      <Feather name={icono} size={16} color={deshabilitado ? C.textMuted : C.textPrimary} />
    </Pulsable>
  );
}

export default function SeccionRecordatorios({ horaAutomatica, onCambio, version = 0 }) {
  const [pref, setPref] = useState(null);
  const [permiso, setPermiso] = useState(false);
  const [avisoDescanso, setAvisoDescanso] = useState(true);
  const ocupadoRef = useRef(false);
  const pidiendoRef = useRef(false);
  const horaRef = useRef(null);
  // Spec 143: se lee al pintar (las pruebas cambian Platform.OS entre montajes).
  const esWeb = Platform.OS === 'web';
  const sinPermisoAlerta = esWeb ? SIN_PERMISO_WEB : SIN_PERMISO_TELEFONO;

  // Se lee al montar, cuando cambia `version` (respaldo restaurado) y al volver de los ajustes del teléfono.
  useEffect(() => {
    let vigente = true;
    const leer = () =>
      Promise.all([cargarRecordatorio(), permisoConcedido(), cargarAvisoDescansoFondo()]).then(([p, ok, aviso]) => {
        if (!vigente) return;
        horaRef.current = null;
        setPref(p);
        setPermiso(ok);
        setAvisoDescanso(aviso);
      });
    leer();
    const sub = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') leer();
    });
    return () => {
      vigente = false;
      sub?.remove?.();
    };
  }, [version]);

  if (!pref) return null;
  const encendido = pref.activo && permiso;
  const automatica = horaValida(pref.hora) === null;
  const hora = automatica ? horaValida(horaAutomatica) ?? 20 : pref.hora;

  const alternar = async (valor) => {
    if (ocupadoRef.current) return;
    ocupadoRef.current = true;
    try {
      if (valor) {
        const ok = await activarRecordatorio();
        if (!ok) {
          mostrarAlerta('Sin permiso para avisos', sinPermisoAlerta);
          return;
        }
        setPref((p) => ({ ...p, activo: true }));
        setPermiso(true);
        anunciar(`Recordatorio activado a las ${textoHora(hora)}`);
      } else {
        await desactivarRecordatorio();
        setPref((p) => ({ ...p, activo: false }));
        anunciar('Recordatorio desactivado');
      }
      onCambio?.();
    } finally {
      ocupadoRef.current = false;
    }
  };

  // `delta` se aplica a la hora guardada más reciente, así dos toques rápidos cuentan dos.
  const fijarHora = async (nueva, delta = 0) => {
    const objetivo =
      delta === 0 ? nueva : Math.min(HORA_MAX, Math.max(HORA_MIN, (horaRef.current ?? hora) + delta));
    horaRef.current = objetivo;
    const guardada = await cambiarHoraRecordatorio(objetivo);
    setPref(guardada);
    const efectiva = horaValida(guardada.hora) ?? horaValida(horaAutomatica) ?? 20;
    anunciar(guardada.hora === null ? `Hora automática, ${textoHora(efectiva)}` : `Recordatorio a las ${textoHora(efectiva)}`);
    onCambio?.();
  };

  const alternarAvisoDescanso = async (valor) => {
    // Spec 143: en la web, encenderlo pide el permiso del navegador si aún no lo hay.
    if (esWeb && valor && !permiso) {
      const ok = await pedirPermisoNotificaciones();
      setPermiso(ok);
      if (!ok) {
        mostrarAlerta('Sin permiso para avisos', sinPermisoAlerta);
        return;
      }
    }
    setAvisoDescanso(valor);
    try {
      await guardarAvisoDescansoFondo(valor);
      anunciar(valor ? 'Aviso de descanso activado' : 'Aviso de descanso desactivado');
    } catch {
      setAvisoDescanso(!valor);
      mostrarAlerta('Error', 'No se pudo guardar el cambio. Inténtalo de nuevo.');
    }
  };

  const permitirNotificaciones = async () => {
    if (pidiendoRef.current) return;
    pidiendoRef.current = true;
    try {
      const ok = await pedirPermisoNotificaciones();
      setPermiso(ok);
      if (ok) {
        anunciar('Notificaciones permitidas');
        onCambio?.();
      } else {
        mostrarAlerta('Sin permiso para avisos', sinPermisoAlerta);
      }
    } finally {
      pidiendoRef.current = false;
    }
  };

  const descripcion = pref.activo && !permiso
    ? TEXTO_SIN_PERMISO
    : `Un aviso al día, solo si aún no registraste nada. A las ${textoHora(hora)}${automatica ? ' (tu hora habitual)' : ''}.`;

  return (
    <View style={styles.tarjeta}>
      {esWeb ? <Text style={styles.nota}>{NOTA_AVISOS_WEB}</Text> : null}
      {/* Spec 105c: toda la fila es el interruptor. */}
      <InterruptorFila
        icono="bell"
        titulo="Recordatorio diario"
        descripcion={descripcion}
        valor={encendido}
        onCambiar={alternar}
      />
      {encendido ? (
        <View style={[styles.fila, styles.filaHora]}>
          <Text style={styles.titulo} accessibilityLabel={`Hora del recordatorio: ${textoHora(hora)}`}>
            {textoHora(hora)}
          </Text>
          <View style={styles.textos} />
          {!automatica ? (
            <Pulsable
              accessibilityRole="button"
              accessibilityLabel="Usar la hora automática"
              onPress={() => fijarHora(null)}
              style={styles.botonTexto}
            >
              <Text style={styles.textoBoton}>Automática</Text>
            </Pulsable>
          ) : null}
          <BotonHora
            icono="minus"
            etiqueta="Adelantar una hora"
            deshabilitado={hora <= HORA_MIN}
            onPress={() => fijarHora(null, -1)}
          />
          <BotonHora
            icono="plus"
            etiqueta="Atrasar una hora"
            deshabilitado={hora >= HORA_MAX}
            onPress={() => fijarHora(null, 1)}
          />
        </View>
      ) : null}
      {/* Spec 120 (RF-4). Spec 143: en la web, solo si el navegador tiene avisos. */}
      {!esWeb || avisosWebDisponibles() ? (
        <View style={styles.bloqueDescanso}>
          <InterruptorFila
            icono="clock"
            titulo={TITULO_AVISO_DESCANSO_UI}
            descripcion={esWeb ? NOTA_AVISO_DESCANSO_WEB : NOTA_AVISO_DESCANSO}
            valor={esWeb ? avisoDescanso && permiso : avisoDescanso}
            onCambiar={alternarAvisoDescanso}
          />
          {!permiso ? (
            <Boton
              variante="secundario"
              icono="bell"
              texto="Permitir notificaciones"
              onPress={permitirNotificaciones}
              style={styles.botonPermiso}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const C = TOKENS.colors;

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: C.surfaceElevated,
    borderWidth: 1,
    borderColor: C.borderDefault,
    borderRadius: TOKENS.radii.md,
    padding: TOKENS.spacing.md,
    marginBottom: 20,
  },
  fila: { flexDirection: 'row', alignItems: 'center', gap: TOKENS.spacing.ms, minHeight: 44 },
  filaHora: {
    marginTop: TOKENS.spacing.md,
    paddingTop: TOKENS.spacing.md,
    borderTopWidth: TOKENS.borders.width,
    borderTopColor: C.borderSubtle,
    gap: TOKENS.spacing.sm,
  },
  textos: { flex: 1 },
  nota: { color: C.textSecondary, fontSize: TOKENS.fontSize.sm, marginBottom: TOKENS.spacing.sm },
  bloqueDescanso: {
    marginTop: TOKENS.spacing.md,
    paddingTop: TOKENS.spacing.md,
    borderTopWidth: TOKENS.borders.width,
    borderTopColor: C.borderSubtle,
  },
  botonPermiso: { alignSelf: 'flex-start', marginTop: TOKENS.spacing.sm },
  titulo: { color: C.textPrimary, fontSize: TOKENS.fontSize.md, fontWeight: '600', fontVariant: ['tabular-nums'] },
  botonHora: {
    width: TOKENS.touchTarget.minSize,
    height: TOKENS.touchTarget.minSize,
    borderRadius: TOKENS.radii.md,
    borderWidth: TOKENS.borders.width,
    borderColor: C.borderStrong,
    backgroundColor: C.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonHoraApagado: { opacity: 0.5 },
  botonTexto: { minHeight: TOKENS.touchTarget.minSize, justifyContent: 'center', paddingHorizontal: TOKENS.spacing.sm },
  textoBoton: { color: C.textSecondary, fontSize: TOKENS.fontSize.md, fontWeight: '600' },
});
