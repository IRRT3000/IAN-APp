/**
 * Recordatorio diario en Configuración (Spec 087, RF-1 y RF-2). Solo en nativo.
 */
import React, { useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, Switch, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Pulsable, Text } from '../base';
import { TOKENS } from '../../theme/tokens';
import { mostrarAlerta } from '../../utils/alertUtils';
import { anunciar } from '../../utils/accesibilidad';
import {
  activarRecordatorio,
  cambiarHoraRecordatorio,
  cargarRecordatorio,
  desactivarRecordatorio,
  permisoConcedido,
} from '../../services/recordatorios';
import { HORA_MAX, HORA_MIN, horaValida, textoHora } from '../../utils/recordatorios';

export const TEXTO_SIN_PERMISO = 'Sin permiso: actívalo en los ajustes del teléfono.';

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
  const ocupadoRef = useRef(false);
  const horaRef = useRef(null);

  // Se lee al montar, cuando cambia `version` (respaldo restaurado) y al volver de los ajustes del teléfono.
  useEffect(() => {
    let vigente = true;
    const leer = () =>
      Promise.all([cargarRecordatorio(), permisoConcedido()]).then(([p, ok]) => {
        if (!vigente) return;
        horaRef.current = null;
        setPref(p);
        setPermiso(ok);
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
          mostrarAlerta('Sin permiso para avisos', 'Puedes activar las notificaciones de IXN en los ajustes del teléfono.');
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

  const descripcion = pref.activo && !permiso
    ? TEXTO_SIN_PERMISO
    : `Un aviso al día, solo si aún no registraste nada. A las ${textoHora(hora)}${automatica ? ' (tu hora habitual)' : ''}.`;

  return (
    <View style={styles.tarjeta}>
      <View style={styles.fila}>
        <Feather name="bell" size={16} color={C.textSecondary} />
        <View style={styles.textos}>
          <Text style={styles.titulo}>Recordatorio diario</Text>
          <Text style={styles.descripcion}>{descripcion}</Text>
        </View>
        <Switch
          accessibilityRole="switch"
          accessibilityLabel="Recordatorio diario"
          aria-checked={encendido}
          value={encendido}
          onValueChange={alternar}
          trackColor={{ false: C.borderStrong, true: C.textPrimary }}
          thumbColor={encendido ? C.canvas : C.textSecondary}
          ios_backgroundColor={C.borderStrong}
        />
      </View>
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
  titulo: { color: C.textPrimary, fontSize: 14, fontWeight: '600', fontVariant: ['tabular-nums'] },
  descripcion: { color: C.textMuted, fontSize: 12, marginTop: 2 },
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
  textoBoton: { color: C.textSecondary, fontSize: 14, fontWeight: '600' },
});
